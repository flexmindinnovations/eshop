import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('converts paise to rupees with Indian digit grouping', () => {
    expect(formatPrice(149900)).toBe('₹1,499');
    expect(formatPrice(149950)).toBe('₹1,499.50');
    expect(formatPrice(12345678)).toBe('₹1,23,456.78');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('₹0');
  });
});
