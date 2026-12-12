const SCALE = 10000n;

export function toMoneyUnits(value: number | string | null | undefined): bigint {
  const raw = String(value ?? "0").trim();
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  if (!/^\d{1,16}(\.\d{1,4})?$/.test(unsigned)) return 0n;
  const [whole, fraction = ""] = unsigned.split(".");
  const units = BigInt(whole) * SCALE + BigInt((fraction + "0000").slice(0, 4));
  return negative ? -units : units;
}

export function formatMoneyUnits(value: bigint, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 4,
  }).format(Number(value) / Number(SCALE));
}

export function percentageOf(value: bigint, total: bigint): number {
  if (total <= 0n) return 0;
  return Number((value * 10000n) / total) / 100;
}
