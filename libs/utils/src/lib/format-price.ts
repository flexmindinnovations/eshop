const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

const wholeRupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats an amount in paise (the unit Razorpay uses) as rupees. Whole amounts leave out
 * the paise: 149900 -> "₹1,499" and 149950 -> "₹1,499.50".
 */
export function formatPrice(amountInPaise: number): string {
  if (amountInPaise % 100 === 0) {
    return wholeRupeeFormatter.format(amountInPaise / 100);
  }
  return rupeeFormatter.format(amountInPaise / 100);
}
