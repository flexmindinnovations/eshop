const RUPEES_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;

/** Reads "1499" or "1499.50" as paise. Null when the text is not a valid amount. */
export function rupeesToPaise(text: string): number | null {
  const trimmed = text.trim();
  if (!RUPEES_PATTERN.test(trimmed)) {
    return null;
  }
  // Work on the digits, because 19.99 * 100 is not exact.
  const [rupees, decimals = ''] = trimmed.split('.');
  return Number(rupees) * 100 + Number(decimals.padEnd(2, '0'));
}

/** Writes paise for an input field: 149900 -> "1499", 149950 -> "1499.50". */
export function paiseToRupees(paise: number): string {
  if (paise % 100 === 0) {
    return String(paise / 100);
  }
  return (paise / 100).toFixed(2);
}
