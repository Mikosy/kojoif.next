import Link from "next/link";
import { Building2, FileText, Wallet, Wrench } from "lucide-react";
import { Logo } from "@/app/components/brand/logo";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Run your rental properties after the listing",
  description:
    "kojoif helps landlords manage houses, rooms, leases, rent, repairs and documents in one place, and gives tenants a portal to see what they owe, upload receipts and report faults.",
  path: "/",
});

const features = [
  { icon: Building2, title: "Houses and rooms", text: "Properties, units and photos, with who lives where and what is vacant." },
  { icon: Wallet, title: "Rent you can trust", text: "Leases, rent schedules, receipts and confirmations, with every payment on record." },
  { icon: Wrench, title: "Repairs that don't get lost", text: "Tenants report faults with photos. You update them and they see the progress." },
  { icon: FileText, title: "Agreements in one place", text: "Share tenancy agreements and notices privately with the right tenant." },
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen bg-[var(--k-bg)] text-[var(--k-ink)]">
      <div className="k-pattern" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-5xl px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between">
          <Logo />
          <Link
            href="/sign-in"
            className="rounded-full border border-[var(--k-ink)]/20 px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--k-brand-soft)]"
          >
            Sign in
          </Link>
        </header>

        <section className="py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Rent, repairs and agreements in one calm place.
          </h1>
          <p className="mt-5 max-w-2xl text-base text-[var(--k-ink)]/70 sm:text-lg">
            kojoif helps landlords run their rental properties after the listing, and gives every tenant their own portal
            to see what they owe, send proof of payment, report faults and read their agreement. No more notebooks, WhatsApp
            scrolling and lost receipts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/sign-in"
              className="rounded-full bg-[var(--k-primary)] px-7 py-3.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)]"
            >
              I&rsquo;m a landlord
            </Link>
            <Link
              href="/sign-in?role=tenant"
              className="rounded-full border border-[var(--k-ink)]/20 bg-white/70 px-7 py-3.5 text-sm font-semibold transition hover:bg-white"
            >
              I&rsquo;m a tenant
            </Link>
          </div>
        </section>

        <section aria-label="What you can do" className="grid gap-4 pb-16 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-3xl border border-[var(--k-ink)]/10 bg-white/80 p-6 shadow-sm backdrop-blur">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
                <Icon size={20} />
              </span>
              <h2 className="mt-4 text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-[var(--k-ink)]/65">{text}</p>
            </div>
          ))}
        </section>

        <footer className="border-t border-[var(--k-ink)]/10 py-6 text-xs text-[var(--k-ink)]/55">
          © kojoif. Each landlord only ever sees their own properties and records.
        </footer>
      </div>
    </main>
  );
}