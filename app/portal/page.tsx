import Link from "next/link";
import { Suspense } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Home,
  Landmark,
  MailWarning,
  Receipt,
  Wallet,
} from "lucide-react";
import { glass, glassTitle } from "@/app/components/portal/glass";
import { ResendVerification } from "@/app/components/auth/resend-verification";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { FREQUENCY_LABEL, formatNaira } from "@/lib/money";
import { isOverdue } from "@/lib/rent";
import { requireUser } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { signView, storageReady } from "@/lib/storage";
import { linkTenancies } from "@/lib/tenancy";

export const metadata = buildMetadata({
  title: "Tenant dashboard",
  description: "Your rent, your home and your payments in one place.",
  path: "/portal",
  noIndex: true,
});

const ZERO = BigInt(0);
const label = "text-[11px] font-semibold uppercase tracking-wider text-[var(--k-ink)]/50";

function Header({ first }: { first: string }) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[var(--k-primary)]">Welcome back, {first}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Dashboard</h1>
      </div>
    </header>
  );
}

// The number scales with the card's own width (container query), so big amounts never spill out.
function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  tint,
}: {
  title: string;
  value: string;
  hint?: string;
  icon: typeof Wallet;
  tint: string;
}) {
  return (
    <div className={`${glass} @container min-w-0 p-4 sm:p-5`}>
      <div className="flex items-center gap-2.5">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white ${tint}`}>
          <Icon size={17} />
        </span>
        <p className={`${label} min-w-0`}>{title}</p>
      </div>
      <p className="mt-3 whitespace-nowrap text-[length:clamp(1.05rem,9cqw,1.6rem)] font-bold leading-tight tracking-tight">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-[var(--k-ink)]/55">{hint}</p>}
    </div>
  );
}

async function PortalHome() {
  const user = await requireUser();
  await linkTenancies(user);
  const first = user.name.split(" ")[0];

  const tenancies = await db.tenant.findMany({
    where: { userId: user.id },
    include: {
      landlord: { select: { name: true } },
      leases: {
        where: { status: "ACTIVE" },
        include: {
          unit: {
            include: {
              images: { where: { isCover: true }, take: 1 },
              property: { include: { images: { where: { isCover: true, unitId: null }, take: 1 } } },
            },
          },
        },
      },
    },
  });

  if (tenancies.length === 0) {
    return (
      <>
        <Header first={first} />
        <section className={`${glass} mx-auto mt-8 max-w-lg p-8 text-center`}>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
            <MailWarning size={24} />
          </span>
          <div className="mx-auto mt-4 max-w-sm text-sm text-[var(--k-ink)]/70">
            {user.emailVerified ? (
              "No tenancy is linked to this email yet. Ask your landlord to add you using the email you signed in with."
            ) : (
              <>
                <p>
                  Please verify <span className="font-medium">{user.email}</span> to see your home and rent. We sent
                  you a link.
                </p>
                <ResendVerification email={user.email} />
              </>
            )}
          </div>
        </section>
      </>
    );
  }

  const charges = await db.charge.findMany({
    where: { lease: { tenant: { userId: user.id } }, status: { not: "VOID" } },
    orderBy: { dueDate: "asc" },
    take: 150,
    include: {
      lease: { include: { unit: { select: { label: true } }, tenant: { include: { landlord: { select: { name: true } } } } } },
      payments: { where: { status: "CONFIRMED" }, select: { amountKobo: true } },
    },
  });

  const rows = charges.map((charge) => {
    const paid = charge.payments.reduce((sum, p) => sum + p.amountKobo, ZERO);
    return { charge, paid, balance: charge.amountKobo - paid, late: isOverdue(charge.status, charge.dueDate) };
  });
  const open = rows.filter((r) => r.charge.status === "DUE" || r.charge.status === "PARTIAL");
  const settled = rows.filter((r) => r.charge.status === "PAID").reverse();
  const schedule = [...open, ...settled].slice(0, 7);
  const next = open[0];

  const totalAmount = rows.reduce((sum, r) => sum + r.charge.amountKobo, ZERO);
  const totalPaid = rows.reduce((sum, r) => sum + r.paid, ZERO);
  const owing = open.reduce((sum, r) => sum + r.balance, ZERO);
  const lateAmount = open.filter((r) => r.late).reduce((sum, r) => sum + r.balance, ZERO);
  const lateCount = open.filter((r) => r.late).length;
  const pct = (part: bigint) => (totalAmount > ZERO ? Math.min(100, Math.round((Number(part) / Number(totalAmount)) * 100)) : 0);

  const homes = tenancies.flatMap((t) => t.leases.map((lease) => ({ lease, landlord: t.landlord.name })));
  const firstLease = homes[0]?.lease;
  const soonest = homes.map((h) => h.lease.endDate).sort((a, b) => a.getTime() - b.getTime())[0];
  const daysLeft = soonest ? Math.max(0, Math.ceil((soonest.getTime() - Date.now()) / 86_400_000)) : null;

  const covers = new Map<string, string>();
  if (storageReady()) {
    await Promise.all(
      homes.map(async ({ lease }) => {
        const key = lease.unit.images[0]?.storageKey ?? lease.unit.property.images[0]?.storageKey;
        if (key) covers.set(lease.id, await signView(key, 900));
      }),
    );
  }

  return (
    <>
      <Header first={first} />

      <div className="mt-6 grid gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="space-y-4 lg:col-span-3 lg:space-y-5">
          <section className={`${glass} p-5 sm:p-6`}>
            <div className="flex items-center justify-between">
              <h2 className={glassTitle}>Next payment</h2>
              {next && (
                <Link href={`/portal/charges/${next.charge.id}`} className="text-xs font-semibold text-[var(--k-primary)] hover:underline">
                  View charge
                </Link>
              )}
            </div>
            {next ? (
              <>
                <p className="mt-3 flex items-center gap-2 text-sm text-[var(--k-ink)]/70">
                  <CalendarClock size={15} />
                  Due {formatDate(next.charge.dueDate)}
                  {next.late && <span className="rounded-full bg-[var(--k-warm)]/25 px-2 py-0.5 text-[11px] font-semibold">Overdue</span>}
                </p>
                <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
                  <div className="min-w-0 text-center">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/80 text-[var(--k-primary)] shadow-sm">
                      <Home size={26} />
                    </span>
                    <p className="mt-2 truncate text-sm font-semibold">{next.charge.lease.unit.label}</p>
                    <p className="text-xs text-[var(--k-ink)]/55">Your home</p>
                  </div>
                  <div className="grid h-16 min-w-[7.5rem] place-items-center rounded-2xl bg-gradient-to-br from-[#1c6f73] to-[#0f4a4e] px-3 text-center text-white shadow-md">
                    <span>
                      <span className="block text-[10px] uppercase tracking-wide text-white/70">To pay</span>
                      <span className="block whitespace-nowrap text-base font-bold sm:text-lg">{formatNaira(next.balance)}</span>
                    </span>
                  </div>
                  <div className="min-w-0 text-center">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/80 text-[var(--k-primary)] shadow-sm">
                      <Landmark size={26} />
                    </span>
                    <p className="mt-2 truncate text-sm font-semibold">{next.charge.lease.tenant.landlord.name}</p>
                    <p className="text-xs text-[var(--k-ink)]/55">Landlord</p>
                  </div>
                </div>
                <Link
                  href={`/portal/charges/${next.charge.id}`}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-3 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] sm:inline-flex sm:w-auto"
                >
                  Pay now
                  <ChevronRight size={16} />
                </Link>
              </>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <CheckCircle2 size={34} className="text-[var(--k-primary)]" />
                <div>
                  <p className="text-xl font-bold">You&rsquo;re all paid up</p>
                  <p className="text-sm text-[var(--k-ink)]/60">Nothing is due right now.</p>
                </div>
              </div>
            )}
          </section>

          <section className={`${glass} p-5 sm:p-6`}>
            <h2 className={glassTitle}>Rent schedule</h2>
            {schedule.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--k-ink)]/60">No rent charges yet.</p>
            ) : (
              <>
                <div className={`${label} mt-4 grid grid-cols-[2.5rem_1fr_auto_5.5rem] gap-3 px-1 sm:grid-cols-[2.5rem_1fr_1fr_auto_6rem]`}>
                  <span>#</span>
                  <span>Due</span>
                  <span className="hidden sm:block">Unit</span>
                  <span className="text-right">Amount</span>
                  <span className="text-right">Status</span>
                </div>
                <ul className="mt-2 divide-y divide-white/70">
                  {schedule.map(({ charge, balance, late }, i) => (
                    <li key={charge.id}>
                      <Link
                        href={`/portal/charges/${charge.id}`}
                        className="grid grid-cols-[2.5rem_1fr_auto_5.5rem] items-center gap-3 rounded-xl px-1 py-3 text-sm transition hover:bg-white/50 sm:grid-cols-[2.5rem_1fr_1fr_auto_6rem]"
                      >
                        <span className="text-[var(--k-ink)]/50">{i + 1}</span>
                        <span className="font-medium">{formatDate(charge.dueDate)}</span>
                        <span className="hidden truncate text-[var(--k-ink)]/65 sm:block">{charge.lease.unit.label}</span>
                        <span className="whitespace-nowrap text-right font-semibold">
                          {formatNaira(charge.status === "PAID" ? charge.amountKobo : balance)}
                        </span>
                        <span className="text-right">
                          <StatusBadge status={late ? "OVERDUE" : charge.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <div className="space-y-4 lg:col-span-2 lg:space-y-5">
          <section className={`${glass} p-5 sm:p-6`}>
            <h2 className={glassTitle}>Payment summary</h2>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/80">
              <div className="h-2 bg-[var(--k-primary)]" style={{ width: `${pct(totalPaid)}%` }} />
              <div className="h-2 bg-[var(--k-warm)]" style={{ width: `${pct(lateAmount)}%` }} />
            </div>
            <dl className="mt-4 grid grid-cols-4 gap-2 rounded-2xl border border-white/70 bg-white/40 p-3 text-center">
              {[
                ["Charges", rows.length],
                ["Paid", settled.length],
                ["Due", open.length],
                ["Overdue", lateCount],
              ].map(([name, count]) => (
                <div key={name}>
                  <dt className={label}>{name}</dt>
                  <dd className="mt-1 text-lg font-bold">{count}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
            <StatCard
              title="Rent"
              value={firstLease ? formatNaira(firstLease.rentKobo) : "—"}
              hint={firstLease ? `per ${FREQUENCY_LABEL[firstLease.frequency]}` : undefined}
              icon={Wallet}
              tint="bg-gradient-to-br from-[#a9a4f0] to-[#7e78dc]"
            />
            <StatCard
              title="Total paid"
              value={formatNaira(totalPaid)}
              hint={`of ${formatNaira(totalAmount)}`}
              icon={CheckCircle2}
              tint="bg-gradient-to-br from-[#f3a6d4] to-[#e46fb2]"
            />
            <StatCard
              title="Balance"
              value={formatNaira(owing)}
              hint={lateAmount > ZERO ? `${formatNaira(lateAmount)} overdue` : "none overdue"}
              icon={Receipt}
              tint="bg-gradient-to-br from-[#f8c27a] to-[#ee9a3c]"
            />
            <StatCard
              title="Lease ends"
              value={soonest ? formatDate(soonest) : "—"}
              hint={daysLeft !== null ? `${daysLeft} days left` : undefined}
              icon={CalendarClock}
              tint="bg-gradient-to-br from-[#6cc5c5] to-[#2c8f94]"
            />
          </div>

          {homes.map(({ lease, landlord }) => {
            const cover = covers.get(lease.id);
            return (
              <article
                key={lease.id}
                className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-[#1c6f73] to-[#0f4a4e] p-5 text-white shadow-[0_10px_40px_-12px_rgba(23,87,92,0.45)] sm:p-6"
              >
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
                ) : (
                  <Home size={64} className="absolute right-5 top-5 -z-10 text-white/15" />
                )}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a3033]/90 via-[#0a3033]/45 to-transparent" />
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">Your home</p>
                <h3 className="mt-1 text-xl font-bold tracking-tight">{lease.unit.label}</h3>
                <p className="text-sm text-white/80">
                  {lease.unit.property.name}, {lease.unit.property.city}
                </p>
                <p className="mt-2 text-xs text-white/65">
                  {formatDate(lease.startDate)} to {formatDate(lease.endDate)} · Landlord: {landlord}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function PortalPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--k-ink)]/60">Loading…</p>}>
      <PortalHome />
    </Suspense>
  );
}