const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

/** Formats an amount in paise (the unit Razorpay uses) as rupees: 149900 -> "₹1,499.00". */
export function formatPrice(amountInPaise: number): string {
  return rupeeFormatter.format(amountInPaise / 100);
}
