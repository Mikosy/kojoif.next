import "server-only";
import type { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";

const ZERO = BigInt(0);
type Frequency = "MONTHLY" | "QUARTERLY" | "YEARLY";
const STEP_MONTHS: Record<Frequency, number> = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 };
const MAX_CHARGES = 120;

// Adds months in UTC. A 31st clamps to the end of shorter months (31 Jan -> 28 Feb).
function addMonths(date: Date, months: number, anchorDay: number) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(anchorDay, lastDay)));
}

/** One charge per period, starting on the lease start date, while the period begins before the end date. */
export function buildSchedule(start: Date, end: Date, frequency: Frequency, rentKobo: bigint) {
  const rows: { description: string; amountKobo: bigint; dueDate: Date }[] = [];
  const anchor = start.getUTCDate();
  for (let i = 0; i < MAX_CHARGES; i++) {
    const dueDate = addMonths(start, i * STEP_MONTHS[frequency], anchor);
    if (dueDate >= end) break;
    rows.push({ description: `Rent from ${formatDate(dueDate)}`, amountKobo: rentKobo, dueDate });
  }
  return rows;
}

export function todayUtc() {
  const t = new Date();
  t.setUTCHours(0, 0, 0, 0);
  return t;
}

export const isOverdue = (status: string, dueDate: Date) =>
  (status === "DUE" || status === "PARTIAL") && dueDate < todayUtc();

type Tx = Pick<typeof db, "charge" | "payment" | "lease" | "unit">;

/** When the FIRST charge of a lease that is awaiting payment gets paid in full, the lease starts. */
async function startLeaseIfFirstChargePaid(tx: Tx, leaseId: string, chargeId: string) {
  const lease = await tx.lease.findUnique({ where: { id: leaseId } });
  if (!lease || lease.status !== "AWAITING_PAYMENT") return;

  const first = await tx.charge.findFirst({
    where: { leaseId, status: { not: "VOID" } },
    orderBy: { dueDate: "asc" },
    select: { id: true },
  });
  if (first?.id !== chargeId) return;

  await tx.lease.update({ where: { id: leaseId }, data: { status: "ACTIVE" } });
  await tx.unit.update({ where: { id: lease.unitId }, data: { status: "OCCUPIED" } });
}

/** Adds up CONFIRMED payments and sets the charge to Due, Partial or Paid. Returns the paid total. */
export async function recomputeCharge(tx: Tx, chargeId: string) {
  const charge = await tx.charge.findUnique({ where: { id: chargeId } });
  if (!charge || charge.status === "VOID") return ZERO;

  const { _sum } = await tx.payment.aggregate({
    where: { chargeId, status: "CONFIRMED" },
    _sum: { amountKobo: true },
  });
  const paid = _sum.amountKobo ?? ZERO;
  const status = paid >= charge.amountKobo ? "PAID" : paid > ZERO ? "PARTIAL" : "DUE";
  if (status !== charge.status) await tx.charge.update({ where: { id: chargeId }, data: { status } });
  if (status === "PAID") await startLeaseIfFirstChargePaid(tx, charge.leaseId, chargeId);
  return paid;
}