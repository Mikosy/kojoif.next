"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { nairaToKobo } from "@/lib/money";
import { requireWorkspace } from "@/lib/session";

export type UnitValues = { label: string; rent: string; frequency: string; status: string };
export type UnitState = { error?: string; values?: UnitValues };

const FREQUENCIES = ["MONTHLY", "QUARTERLY", "YEARLY"] as const;
const SETTABLE_STATUSES = ["VACANT", "UNAVAILABLE"] as const;
type Frequency = (typeof FREQUENCIES)[number];
type SettableStatus = (typeof SETTABLE_STATUSES)[number];

function read(formData: FormData): UnitValues {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  return {
    label: get("label"),
    rent: get("rent"),
    frequency: get("frequency"),
    status: get("status"),
  };
}

function check(v: UnitValues, statusLocked: boolean) {
  if (!v.label || v.label.length > 60) return { error: "Enter a unit name (up to 60 characters)." };
  const rentKobo = nairaToKobo(v.rent);
  if (rentKobo === null || rentKobo <= BigInt(0)) {
    return { error: "Enter the rent as a number, e.g. 350000." };
  }
  if (!(FREQUENCIES as readonly string[]).includes(v.frequency)) {
    return { error: "Choose how often rent is paid." };
  }
  if (!statusLocked && !(SETTABLE_STATUSES as readonly string[]).includes(v.status)) {
    return { error: "Choose Vacant or Unavailable." };
  }
  return { rentKobo, frequency: v.frequency as Frequency, status: v.status as SettableStatus };
}

export async function createUnit(
  propertyId: string,
  _prev: UnitState,
  formData: FormData,
): Promise<UnitState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);

  const property = await db.property.findFirst({ where: { id: propertyId, landlordId: landlord.id } });
  if (!property) return { error: "Property not found.", values };

  const parsed = check(values, false);
  if ("error" in parsed) return { error: parsed.error, values };

  const taken = await db.unit.findFirst({ where: { propertyId, label: values.label } });
  if (taken) return { error: "This property already has a unit with that name.", values };

  const unit = await db.unit.create({
    data: {
      landlordId: landlord.id,
      propertyId,
      label: values.label,
      rentKobo: parsed.rentKobo,
      frequency: parsed.frequency,
      status: parsed.status,
    },
  });
  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}/units/${unit.id}`);
}

export async function updateUnit(
  propertyId: string,
  unitId: string,
  _prev: UnitState,
  formData: FormData,
): Promise<UnitState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);

  const unit = await db.unit.findFirst({ where: { id: unitId, propertyId, landlordId: landlord.id } });
  if (!unit) return { error: "Unit not found.", values };

  // Reserved and occupied are controlled by leases, so their status can't be edited by hand.
  const locked = unit.status === "OCCUPIED" || unit.status === "RESERVED";
  const parsed = check(values, locked);
  if ("error" in parsed) return { error: parsed.error, values };

  const clash = await db.unit.findFirst({
    where: { propertyId, label: values.label, NOT: { id: unitId } },
  });
  if (clash) return { error: "This property already has a unit with that name.", values };

  await db.unit.update({
    where: { id: unit.id },
    data: {
      label: values.label,
      rentKobo: parsed.rentKobo,
      frequency: parsed.frequency,
      ...(locked ? {} : { status: parsed.status }),
    },
  });
  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}/units/${unitId}`);
}

export async function deleteUnit(
  propertyId: string,
  unitId: string,
  _prev: { error?: string },
  _formData: FormData,
): Promise<{ error?: string }> {
  const { landlord } = await requireWorkspace();

  const unit = await db.unit.findFirst({
    where: { id: unitId, propertyId, landlordId: landlord.id },
    include: { _count: { select: { leases: true, applications: true, repairs: true } } },
  });
  if (!unit) return { error: "Unit not found." };

  const { leases, applications, repairs } = unit._count;
  if (leases + applications + repairs > 0) {
    return { error: "This unit has leases, applications or repairs, so it can't be deleted." };
  }

  await db.unit.delete({ where: { id: unit.id } });
  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}`);
}