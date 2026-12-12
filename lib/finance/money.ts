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
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const whole = absolute / SCALE;
  const fractionRaw = (absolute % SCALE).toString().padStart(4, "0");
  const fractionTrimmed = fractionRaw.replace(/0+$/, "");
  const defaults = new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions().minimumFractionDigits ?? 2;
  const digits = Math.max(defaults, fractionTrimmed.length);
  const currencyFormatter = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const integerFormatter = new Intl.NumberFormat(undefined, { useGrouping: true, maximumFractionDigits: 0 });
  const integerParts = integerFormatter.formatToParts(whole);
  const pattern = currencyFormatter.formatToParts(negative ? -1n : 1n);
  let insertedInteger = false;
  return pattern.map((part) => {
    if (part.type === "integer") {
      if (insertedInteger) return "";
      insertedInteger = true;
      return integerParts.map((integerPart) => integerPart.value).join("");
    }
    if (part.type === "group") return "";
    if (part.type === "fraction") return fractionRaw.slice(0, digits).padEnd(digits, "0");
    return part.value;
  }).join("");
}

export function percentageOf(value: bigint, total: bigint): number {
  if (total <= 0n) return 0;
  return Number((value * 10000n) / total) / 100;
}
