import { paiseToRupees, rupeesToPaise } from './money';

describe('rupeesToPaise', () => {
  it.each([
    ['1499', 149900],
    ['1499.5', 149950],
    [' 19.99 ', 1999],
    ['0.07', 7],
  ])('reads %s', (text, paise) => {
    expect(rupeesToPaise(text)).toBe(paise);
  });

  it.each(['', '1,499', '12.345', '-5', 'abc', '1e3'])('refuses %s', (text) => {
    expect(rupeesToPaise(text)).toBeNull();
  });
});

describe('paiseToRupees', () => {
  it('gives back what rupeesToPaise reads', () => {
    for (const paise of [7, 1999, 149900, 149950]) {
      expect(rupeesToPaise(paiseToRupees(paise))).toBe(paise);
    }
  });
});
