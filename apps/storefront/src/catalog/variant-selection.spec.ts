import type { VariantDetail } from '@eshop/shared-types';
import {
  getInitialVariant,
  getOptionGroups,
  getValueAvailability,
  selectValue,
} from './variant-selection';

function makeVariant(
  colour: string,
  size: string,
  availableQuantity: number,
): VariantDetail {
  return {
    id: `${colour}-${size}`,
    sku: `${colour}-${size}`,
    options: { Size: size, Colour: colour },
    price_paise: 100000,
    compare_at_price_paise: null,
    available_quantity: availableQuantity,
  };
}

const whiteM = makeVariant('White', 'M', 0);
const whiteL = makeVariant('White', 'L', 5);
const blueM = makeVariant('Blue', 'M', 0);
const blueXL = makeVariant('Blue', 'XL', 3);
const variants = [whiteM, whiteL, blueM, blueXL];

describe('variant selection', () => {
  it('lists colour first and keeps the order of the values', () => {
    expect(getOptionGroups(variants)).toEqual([
      { name: 'Colour', values: ['White', 'Blue'] },
      { name: 'Size', values: ['M', 'L', 'XL'] },
    ]);
  });

  it('starts with a variant that is in stock', () => {
    expect(getInitialVariant(variants)).toBe(whiteL);
    expect(getInitialVariant([whiteM, blueM])).toBe(whiteM);
  });

  it('keeps the other choices when that combination exists, even if sold out', () => {
    expect(selectValue(variants, whiteM, 'Colour', 'Blue')).toBe(blueM);
  });

  it('moves the other choices when the combination is not made', () => {
    expect(selectValue(variants, whiteL, 'Colour', 'Blue')).toBe(blueXL);
  });

  it('reports why a value cannot be bought', () => {
    expect(getValueAvailability(variants, whiteL, 'Size', 'M')).toBe(
      'sold_out',
    );
    expect(getValueAvailability(variants, whiteL, 'Size', 'XL')).toBe(
      'not_made',
    );
    expect(getValueAvailability(variants, whiteL, 'Size', 'L')).toBe(
      'available',
    );
  });
});
