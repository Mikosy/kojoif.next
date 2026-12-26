import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/app/components/brand/logo";
import { WorkspaceForm } from "@/app/components/onboarding/workspace-form";
import { findWorkspace, requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Set up your workspace",
  description: "Name your kojoif workspace to start managing properties, tenants and rent.",
  path: "/onboarding",
  noIndex: true,
});

async function OnboardingContent() {
  const user = await requireUser();
  if (await findWorkspace(user.id)) redirect("/dashboard");

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-center text-3xl font-bold tracking-tight">Welcome, {user.name.split(" ")[0]}</h1>
      <p className="mt-2 text-center text-sm text-[var(--k-ink)]/60">
        What should we call your workspace? Your name or your business name works.
      </p>
      <WorkspaceForm />
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-[var(--k-surface)] p-6 sm:p-10">
      <Logo />
      <div className="flex min-h-[70vh] items-center justify-center">
        <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
          <OnboardingContent />
        </Suspense>
      </div>
    </main>
  );
}