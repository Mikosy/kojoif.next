"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/session";

export type PropertyValues = { name: string; address: string; city: string; state: string };
export type PropertyState = { error?: string; values?: PropertyValues };

function read(formData: FormData): PropertyValues {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  return { name: get("name"), address: get("address"), city: get("city"), state: get("state") };
}

function check(v: PropertyValues): string | null {
  if (v.name.length < 2) return "Enter a property name (at least 2 characters).";
  if (v.address.length < 5) return "Enter the street address.";
  if (!v.city) return "Enter the city or town.";
  if (!v.state) return "Enter the state.";
  if (v.name.length > 120 || v.city.length > 80 || v.state.length > 60) return "One of the fields is too long.";
  return null;
}

export async function createProperty(
  _prev: PropertyState,
  formData: FormData,
): Promise<PropertyState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);
  const error = check(values);
  if (error) return { error, values };

  const property = await db.property.create({ data: { landlordId: landlord.id, ...values } });
  revalidatePath("/dashboard/properties");
  redirect(`/dashboard/properties/${property.id}`);
}

export async function updateProperty(
  id: string,
  _prev: PropertyState,
  formData: FormData,
): Promise<PropertyState> {
  const { landlord } = await requireWorkspace();
  const values = read(formData);
  const error = check(values);
  if (error) return { error, values };

  // landlordId in the filter means another landlord's property can never match.
  const result = await db.property.updateMany({
    where: { id, landlordId: landlord.id },
    data: values,
  });
  if (result.count === 0) return { error: "Property not found.", values };

  revalidatePath("/dashboard/properties");
  redirect(`/dashboard/properties/${id}`);
}

export async function deleteProperty(
  id: string,
  _prev: PropertyState,
  _formData: FormData,
): Promise<PropertyState> {
  const { landlord } = await requireWorkspace();

  const property = await db.property.findFirst({
    where: { id, landlordId: landlord.id },
    include: { _count: { select: { units: true } } },
  });
  if (!property) return { error: "Property not found." };
  if (property._count.units > 0) {
    return { error: "This property still has units. Remove them first." };
  }

  await db.property.delete({ where: { id: property.id } });
  revalidatePath("/dashboard/properties");
  redirect("/dashboard/properties");
}