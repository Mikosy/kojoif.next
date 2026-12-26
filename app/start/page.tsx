import { Suspense } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { findWorkspace, requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { linkTenancies } from "@/lib/tenancy";

export const metadata = buildMetadata({
  title: "Signing you in",
  description: "Taking you to your kojoif account.",
  path: "/start",
  noIndex: true,
});

async function Router(): Promise<never> {
  const user = await requireUser();
  await linkTenancies(user);

  // 1. A landlord workspace wins.
  if (await findWorkspace(user.id)) redirect("/dashboard");

  // 2. Already a tenant, or a landlord has added this email (the portal explains what to do next).
  const tenancy = await db.tenant.findFirst({
    where: { OR: [{ userId: user.id }, { email: user.email.trim().toLowerCase() }] },
    select: { id: true },
  });
  if (tenancy) redirect("/portal");

  // 3. Neither: a brand-new landlord sets up a workspace.
  redirect("/onboarding");
}

export default function StartPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-[#dcebe8] text-sm text-[var(--k-ink)]/60">
          Signing you in…
        </div>
      }
    >
      <Router />
    </Suspense>
  );
}