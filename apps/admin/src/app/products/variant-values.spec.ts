import {
  findOptionProblem,
  toFormValues,
  toVariantInput,
} from './variant-values';

describe('variant values', () => {
  it('keeps a variant unchanged when nothing is edited', () => {
    const input = toVariantInput(
      toFormValues({
        id: '1',
        sku: 'SHIRT-M',
        name: 'Navy / M',
        options: { Colour: 'Navy', Size: 'M' },
        price_paise: 149950,
        compare_at_price_paise: 199900,
        is_active: false,
        quantity_on_hand: 5,
        quantity_reserved: 0,
      }),
    );

    expect(input).toEqual({
      sku: 'SHIRT-M',
      options: { Colour: 'Navy', Size: 'M' },
      price_paise: 149950,
      compare_at_price_paise: 199900,
      is_active: false,
    });
  });

  it('leaves out empty options', () => {
    const input = toVariantInput({ ...toFormValues(null), price: '10' });
    expect(input.options).toEqual({});
    expect(input.compare_at_price_paise).toBeNull();
  });

  it('finds half-filled and repeated options', () => {
    const size = { name: 'Size', value: 'M' };
    expect(findOptionProblem([size])).toBeNull();
    expect(findOptionProblem([{ name: 'Size', value: ' ' }])).toContain('both');
    expect(findOptionProblem([size, { name: 'Size ', value: 'L' }])).toContain(
      'twice',
    );
  });
});
