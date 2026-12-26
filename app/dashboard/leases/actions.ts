"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { parseDateInput } from "@/lib/dates";
import { nairaToKobo } from "@/lib/money";
import { buildSchedule } from "@/lib/rent";
import { requireWorkspace } from "@/lib/session";

export type LeaseValues = {
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  rent: string;
  frequency: string;
};
export type LeaseState = { error?: string; values?: LeaseValues };
type Result = { error?: string };

const FREQUENCIES = ["MONTHLY", "QUARTERLY", "YEARLY"] as const;

function read(formData: FormData): LeaseValues {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  return {
    unitId: get("unitId"),
    tenantId: get("tenantId"),
    startDate: get("startDate"),
    endDate: get("endDate"),
    rent: get("rent"),
    frequency: get("frequency"),
  };
}

// Validates a form and confirms the unit and tenant belong to this landlord.
async function validate(v: LeaseValues, landlordId: string) {
  const startDate = parseDateInput(v.startDate);
  const endDate = parseDateInput(v.endDate);
  if (!startDate || !endDate) return { error: "Choose a start date and an end date." };
  if (endDate <= startDate) return { error: "The end date must be after the start date." };

  const rentKobo = nairaToKobo(v.rent);
  if (rentKobo === null || rentKobo <= BigInt(0)) return { error: "Enter the rent as a number, e.g. 350000." };

  const frequency = FREQUENCIES.find((f) => f === v.frequency);
  if (!frequency) return { error: "Choose how often rent is paid." };

  const [unit, tenant] = await Promise.all([
    db.unit.findFirst({ where: { id: v.unitId, landlordId } }),
    db.tenant.findFirst({ where: { id: v.tenantId, landlordId } }),
  ]);
  if (!unit) return { error: "Choose a unit." };
  if (!tenant) return { error: "Choose a tenant." };
  return { startDate, endDate, rentKobo, frequency, unit };
}

function refresh(propertyId: string, unitId: string, leaseId?: string) {
  revalidatePath("/dashboard/leases");
  revalidatePath("/dashboard/rent");
  revalidatePath("/portal");
  if (leaseId) revalidatePath(`/dashboard/leases/${leaseId}`);
  revalidatePath(`/dashboard/properties/${propertyId}`);
  revalidatePath(`/dashboard/properties/${propertyId}/units/${unitId}`);
}

export async function createLease(_prev: LeaseState, formData: FormData): Promise<LeaseState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);
  const parsed = await validate(values, landlord.id);
  if ("error" in parsed) return { error: parsed.error, values };
  if (parsed.unit.status !== "VACANT") return { error: "That unit is not vacant.", values };

  const lease = await db.lease.create({
    data: {
      landlordId: landlord.id,
      unitId: values.unitId,
      tenantId: values.tenantId,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      rentKobo: parsed.rentKobo,
      frequency: parsed.frequency,
    },
  });
  refresh(parsed.unit.propertyId, values.unitId);
  redirect(`/dashboard/leases/${lease.id}`);
}

export async function updateLease(id: string, _prev: LeaseState, formData: FormData): Promise<LeaseState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);

  const lease = await db.lease.findFirst({ where: { id, landlordId: landlord.id } });
  if (!lease) return { error: "Lease not found.", values };
  if (lease.status !== "DRAFT") return { error: "Only draft leases can be edited.", values };

  const parsed = await validate(values, landlord.id);
  if ("error" in parsed) return { error: parsed.error, values };
  if (parsed.unit.status !== "VACANT") return { error: "That unit is not vacant.", values };

  await db.lease.update({
    where: { id },
    data: {
      unitId: values.unitId,
      tenantId: values.tenantId,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      rentKobo: parsed.rentKobo,
      frequency: parsed.frequency,
    },
  });
  refresh(parsed.unit.propertyId, values.unitId, id);
  redirect(`/dashboard/leases/${id}`);
}

export async function deleteLease(id: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: { _count: { select: { charges: true, documents: true } } },
  });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "DRAFT") return { error: "Only draft leases can be deleted." };
  if (lease._count.charges + lease._count.documents > 0) {
    return { error: "This lease has charges or documents, so it can't be deleted." };
  }

  await db.lease.delete({ where: { id } });
  revalidatePath("/dashboard/leases");
  redirect("/dashboard/leases");
}

/** Draft -> Awaiting payment. Creates the rent charges and reserves the unit. All succeed or none do. */
export async function requestPayment(id: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: { unit: true },
  });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "DRAFT") return { error: "Only a draft lease can be sent for payment." };
  if (lease.unit.status !== "VACANT") return { error: "This unit is not vacant." };

  const schedule = buildSchedule(lease.startDate, lease.endDate, lease.frequency, lease.rentKobo);

  try {
    await db.$transaction([
      // activeUnitId is unique: the unit can be held by only one lease at a time.
      db.lease.update({ where: { id }, data: { status: "AWAITING_PAYMENT", activeUnitId: lease.unitId } }),
      db.unit.update({ where: { id: lease.unitId }, data: { status: "RESERVED" } }),
      db.charge.createMany({
        data: schedule.map((row) => ({ landlordId: landlord.id, leaseId: id, ...row })),
      }),
    ]);
  } catch {
    return { error: "This unit is already reserved or leased." };
  }
  refresh(lease.unit.propertyId, lease.unitId, id);
  return {};
}

/** Awaiting payment -> Active without waiting for the first payment (cash deals, agreed instalments). */
export async function activateAnyway(id: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: { unit: true },
  });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "AWAITING_PAYMENT") return { error: "This lease is not waiting for payment." };

  await db.$transaction([
    db.lease.update({ where: { id }, data: { status: "ACTIVE" } }),
    db.unit.update({ where: { id: lease.unitId }, data: { status: "OCCUPIED" } }),
  ]);
  refresh(lease.unit.propertyId, lease.unitId, id);
  return {};
}

/** Awaiting payment -> Draft. Voids the charges and frees the unit, unless money is involved. */
export async function cancelRequest(id: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: { unit: true },
  });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "AWAITING_PAYMENT") return { error: "This lease is not waiting for payment." };

  const involved = await db.payment.count({
    where: { charge: { leaseId: id }, status: { in: ["CONFIRMED", "PENDING"] } },
  });
  if (involved > 0) {
    return { error: "A payment has been made or is waiting for your review. Review it, or activate the lease." };
  }

  await db.$transaction([
    db.charge.updateMany({ where: { leaseId: id }, data: { status: "VOID" } }),
    db.lease.update({ where: { id }, data: { status: "DRAFT", activeUnitId: null } }),
    db.unit.update({ where: { id: lease.unitId }, data: { status: "VACANT" } }),
  ]);
  refresh(lease.unit.propertyId, lease.unitId, id);
  return {};
}

/** Active -> Ended (on or after the end date) or Terminated (early). The unit becomes Vacant. */
export async function endLease(id: string, _prev: Result, _formData: FormData): Promise<Result> {
  const { landlord } = await requireWorkspace();

  const lease = await db.lease.findFirst({
    where: { id, landlordId: landlord.id },
    include: { unit: true },
  });
  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "ACTIVE") return { error: "Only an active lease can be ended." };

  const status = lease.endDate <= new Date() ? "ENDED" : "TERMINATED";
  await db.$transaction([
    db.lease.update({ where: { id }, data: { status, activeUnitId: null } }),
    db.unit.update({ where: { id: lease.unitId }, data: { status: "VACANT" } }),
  ]);
  refresh(lease.unit.propertyId, lease.unitId, id);
  return {};
}