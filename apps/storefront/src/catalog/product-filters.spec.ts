import {
  buildProductsHref,
  EMPTY_FILTERS,
  parseFilters,
  toApiQuery,
  toggleValue,
  type ProductFilters,
} from './product-filters';

const ALL_FILTERS: ProductFilters = {
  search: 'cotton & linen',
  category: 'clothing',
  brands: ['Ruhaan & Co', 'Tarini Weaves'],
  options: ['Colour:Navy', 'Size:M'],
  minRupees: 500,
  maxRupees: 2000,
  inStock: true,
  onSale: true,
  sort: 'price_asc',
  page: 2,
};

function parseHref(href: string): ProductFilters {
  const query = new URL(href, 'http://localhost').searchParams;
  const params: Record<string, string[]> = {};
  for (const key of query.keys()) {
    params[key] = query.getAll(key);
  }
  return parseFilters(params);
}

describe('product filters', () => {
  it('survive a round trip through the page address', () => {
    expect(parseHref(buildProductsHref(ALL_FILTERS))).toEqual(ALL_FILTERS);
  });

  it('leave defaults out of the address', () => {
    expect(buildProductsHref(EMPTY_FILTERS)).toBe('/products');
  });

  it('fall back to defaults for values that make no sense', () => {
    const filters = parseFilters({
      q: '   ',
      option: ['Navy', 'Colour:Navy', 'Colour:Navy'],
      min_price: '-5',
      max_price: '1e3',
      sort: 'toString',
      page: '0',
    });

    expect(filters).toEqual({ ...EMPTY_FILTERS, options: ['Colour:Navy'] });
  });

  it('send prices to the API in paise', () => {
    const query = toApiQuery(ALL_FILTERS);

    expect(query.get('min_price_paise')).toBe('50000');
    expect(query.get('max_price_paise')).toBe('200000');
    expect(query.getAll('brand')).toEqual(['Ruhaan & Co', 'Tarini Weaves']);
    expect(query.get('in_stock')).toBe('true');
  });

  it('toggle a value on and off', () => {
    expect(toggleValue(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleValue(['a', 'b'], 'a')).toEqual(['b']);
  });
});
