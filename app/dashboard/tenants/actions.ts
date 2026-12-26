"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";

export type TenantValues = { fullName: string; email: string; phone: string };
export type TenantState = { error?: string; values?: TenantValues };

function read(formData: FormData): TenantValues {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  return { fullName: get("fullName"), email: get("email").toLowerCase(), phone: get("phone") };
}

function check(v: TenantValues): string | null {
  if (v.fullName.length < 2 || v.fullName.length > 100) return "Enter the tenant's full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) || v.email.length > 150) return "Enter a valid email address.";
  if (!/^\+?[0-9 ()-]{7,20}$/.test(v.phone)) return "Enter a valid phone number, e.g. 08012345678.";
  return null;
}

export async function createTenant(_prev: TenantState, formData: FormData): Promise<TenantState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);
  const error = check(values);
  if (error) return { error, values };

  const taken = await db.tenant.findFirst({ where: { landlordId: landlord.id, email: values.email } });
  if (taken) return { error: "You already have a tenant with that email.", values };

  const tenant = await db.tenant.create({ data: { landlordId: landlord.id, ...values } });
  revalidatePath("/dashboard/tenants");
  redirect(`/dashboard/tenants/${tenant.id}`);
}

export async function updateTenant(
  id: string,
  _prev: TenantState,
  formData: FormData,
): Promise<TenantState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);
  const error = check(values);
  if (error) return { error, values };

  const clash = await db.tenant.findFirst({
    where: { landlordId: landlord.id, email: values.email, NOT: { id } },
  });
  if (clash) return { error: "You already have a tenant with that email.", values };

  const result = await db.tenant.updateMany({ where: { id, landlordId: landlord.id }, data: values });
  if (result.count === 0) return { error: "Tenant not found.", values };

  revalidatePath("/dashboard/tenants");
  redirect(`/dashboard/tenants/${id}`);
}

export async function deleteTenant(
  id: string,
  _prev: { error?: string },
  _formData: FormData,
): Promise<{ error?: string }> {
  const { landlord } = await requireWorkspace();

  const tenant = await db.tenant.findFirst({
    where: { id, landlordId: landlord.id },
    include: { _count: { select: { leases: true, applications: true, payments: true, repairs: true } } },
  });
  if (!tenant) return { error: "Tenant not found." };

  const c = tenant._count;
  if (c.leases + c.applications + c.payments + c.repairs > 0) {
    return { error: "This tenant has leases, applications, payments or repairs, so they can't be deleted." };
  }

  await db.tenant.delete({ where: { id: tenant.id } });
  revalidatePath("/dashboard/tenants");
  redirect("/dashboard/tenants");
}