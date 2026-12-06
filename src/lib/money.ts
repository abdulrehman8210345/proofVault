const NON_AMOUNT_CHARACTERS = /[^\d.,]/g;

function normalizeDecimalSeparator(amount: string): string | null {
  const lastDot = amount.lastIndexOf(".");
  const lastComma = amount.lastIndexOf(",");
  const lastSeparator = Math.max(lastDot, lastComma);

  if (lastSeparator === -1) return amount;

  const digitsAfter = amount.length - lastSeparator - 1;
  const separatorIsDecimal = lastDot !== -1 && lastComma !== -1 ? true : digitsAfter <= 2;

  if (!separatorIsDecimal) return amount.replace(/[.,]/g, "");

  const whole = amount.slice(0, lastSeparator).replace(/[.,]/g, "");
  const fraction = amount.slice(lastSeparator + 1);
  return `${whole}.${fraction}`;
}

export function parseAmountToMinorUnits(printedAmount: string | null | undefined): number | null {
  if (!printedAmount) return null;

  const cleaned = printedAmount.replace(NON_AMOUNT_CHARACTERS, "");
  if (!/\d/.test(cleaned)) return null;

  const normalized = normalizeDecimalSeparator(cleaned);
  if (normalized === null || !/^\d+(\.\d+)?$/.test(normalized)) return null;

  const [whole, fraction = ""] = normalized.split(".");
  const minorUnits = Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));

  return Number.isSafeInteger(minorUnits) ? minorUnits : null;
}

export function formatMinorUnits(amountMinor: number, currency: string): string {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}
