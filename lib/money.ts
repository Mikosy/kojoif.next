// Money is stored as whole kobo (BigInt). 1 naira = 100 kobo.
const HUNDRED = BigInt(100);
const ZERO = BigInt(0);

/** "150,000" or "150000.50" -> kobo. Returns null if it isn't a valid amount. */
export function nairaToKobo(input: string): bigint | null {
  const clean = input.replace(/[,\s₦]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  return BigInt(whole) * HUNDRED + BigInt(fraction.padEnd(2, "0"));
}

/** kobo -> text for an input box, e.g. "150000" or "150000.50". */
export function koboToNairaInput(kobo: bigint): string {
  const whole = kobo / HUNDRED;
  const fraction = kobo % HUNDRED;
  return fraction === ZERO ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}

/** kobo -> "₦150,000" for display. */
export function formatNaira(kobo: bigint): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: kobo % HUNDRED === ZERO ? 0 : 2,
  }).format(Number(kobo) / 100);
}

export const FREQUENCY_LABEL = {
  MONTHLY: "month",
  QUARTERLY: "quarter",
  YEARLY: "year",
} as const;