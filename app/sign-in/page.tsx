import { Suspense } from "react";
import { Logo } from "@/app/components/brand/logo";
import { SignInForm, type Role } from "@/app/components/auth/sign-in-form";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Sign in",
  description:
    "Sign in to kojoif as a landlord to manage houses, rooms, leases, rent and repairs, or as a tenant to check what you owe, pay rent, report faults and read your agreement.",
  path: "/sign-in",
});

const getRole = (value?: string): Role => (value === "tenant" ? "tenant" : "landlord");

// Reads ?role=tenant. Runs inside <Suspense> so the rest of the page stays static.
async function RoleForm({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  return <SignInForm initialRole={getRole(role)} />;
}

function Skyline() {
  const line = { stroke: "#2f5560", strokeWidth: 3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 560 300" className="absolute inset-x-0 bottom-0 h-auto w-full" fill="none" aria-hidden="true">
      <defs>
        <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(55)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#2f5560" strokeWidth="2.5" />
        </pattern>
      </defs>
      <rect x="20" y="170" width="90" height="130" fill="var(--k-sky)" {...line} />
      <rect x="20" y="170" width="90" height="130" fill="url(#hatch)" opacity="0.5" />
      <rect x="120" y="90" width="110" height="210" fill="var(--k-cream)" {...line} />
      <rect x="120" y="90" width="110" height="210" fill="url(#hatch)" opacity="0.7" />
      <rect x="240" y="30" width="80" height="270" fill="var(--k-sand)" {...line} />
      {[60, 95, 130, 165, 200, 235].map((y) => (
        <line key={y} x1="258" y1={y} x2="302" y2={y} stroke="#2f5560" strokeWidth="3" strokeDasharray="6 8" />
      ))}
      <rect x="330" y="120" width="100" height="180" fill="var(--k-peach)" {...line} />
      <rect x="330" y="120" width="100" height="180" fill="url(#hatch)" opacity="0.45" />
      <rect x="440" y="150" width="100" height="150" fill="var(--k-mint)" {...line} />
      <circle cx="75" cy="270" r="26" fill="var(--k-cream)" {...line} />
      <circle cx="505" cy="272" r="24" fill="var(--k-cream)" {...line} />
      <line x1="0" y1="300" x2="560" y2="300" {...line} />
    </svg>
  );
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  return (
    <main className="min-h-screen bg-[var(--k-frame)] p-3 sm:p-6 lg:p-10">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-[2rem] bg-[var(--k-cream)] shadow-2xl sm:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-5rem)] lg:grid-cols-2">
        <section className="flex flex-col bg-[var(--k-surface)] p-6 sm:p-10">
          <Logo />
          <div className="flex flex-1 items-center justify-center py-10">
            <Suspense fallback={<SignInForm initialRole="landlord" />}>
              <RoleForm searchParams={searchParams} />
            </Suspense>
          </div>
          <p className="text-center text-xs text-[var(--k-ink)]/50">
            Each landlord only sees their own properties and records.
          </p>
        </section>

        <aside className="relative hidden overflow-hidden p-12 lg:block">
          <span className="block text-6xl font-black leading-none text-[var(--k-warm)]" aria-hidden="true">
            “
          </span>
          <blockquote className="mt-3 max-w-md text-3xl font-bold leading-tight tracking-tight text-[var(--k-ink)]">
            Every room, lease, rent receipt and repair request in one calm place. No more
            bank-alert scrolling.
          </blockquote>
          <div className="mt-8 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--k-brand)] text-sm font-bold text-[var(--k-ink)]">
              IM
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--k-ink)]">Ibewuba Marita</p>
              <p className="text-xs text-[var(--k-ink)]/60">Dutse - Baupma, Abuja</p>
            </div>
          </div>
          <Skyline />
        </aside>
      </div>
    </main>
  );
}