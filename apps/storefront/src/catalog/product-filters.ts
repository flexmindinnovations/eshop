import type { ProductSort } from '@eshop/shared-types';

/**
 * The state of the product list. It lives in the page URL, so a filtered list can be
 * shared, bookmarked and reached with the Back button.
 */
export interface ProductFilters {
  search: string | null;
  category: string | null;
  brands: string[];
  /** Option name and value joined by a colon, for example "Colour:Navy". */
  options: string[];
  minRupees: number | null;
  maxRupees: number | null;
  inStock: boolean;
  onSale: boolean;
  sort: ProductSort;
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

export const SORT_LABELS: Record<ProductSort, string> = {
  newest: 'Newest first',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name: 'Name: A to Z',
};

export const EMPTY_FILTERS: ProductFilters = {
  search: null,
  category: null,
  brands: [],
  options: [],
  minRupees: null,
  maxRupees: null,
  inStock: false,
  onSale: false,
  sort: 'newest',
  page: 1,
};

// The API's limits. Values outside them are dropped, so an odd link still shows products.
const MAX_TEXT_LENGTH = 200;
const MAX_VALUES = 50;
const MAX_RUPEES = 100_000_000;
const MAX_PAGE = 10_000;

function readTexts(value: string | string[] | undefined): string[] {
  const values = Array.isArray(value) ? value : [value ?? ''];
  const texts: string[] = [];
  for (const item of values) {
    const text = item.replaceAll('\0', '').trim();
    if (
      text !== '' &&
      text.length <= MAX_TEXT_LENGTH &&
      !texts.includes(text)
    ) {
      texts.push(text);
    }
  }
  return texts.slice(0, MAX_VALUES);
}

function readText(value: string | string[] | undefined): string | null {
  return readTexts(value)[0] ?? null;
}

function readWholeNumber(
  value: string | string[] | undefined,
  max: number,
): number | null {
  const text = readText(value);
  if (text === null || !/^\d+$/.test(text)) {
    return null;
  }
  const number = Number(text);
  return number <= max ? number : null;
}

function isSort(value: string | null): value is ProductSort {
  return value !== null && Object.hasOwn(SORT_LABELS, value);
}

/** Reads the filters from the page's query string. */
export function parseFilters(params: SearchParams): ProductFilters {
  const sort = readText(params.sort);
  return {
    search: readText(params.q),
    category: readText(params.category),
    brands: readTexts(params.brand),
    options: readTexts(params.option).filter((option) =>
      /^[^:]+:.+$/.test(option),
    ),
    minRupees: readWholeNumber(params.min_price, MAX_RUPEES),
    maxRupees: readWholeNumber(params.max_price, MAX_RUPEES),
    inStock: readText(params.in_stock) === '1',
    onSale: readText(params.on_sale) === '1',
    sort: isSort(sort) ? sort : EMPTY_FILTERS.sort,
    page: readWholeNumber(params.page, MAX_PAGE) || 1,
  };
}

/** The page address for these filters. Defaults are left out to keep it short. */
export function buildProductsHref(filters: Partial<ProductFilters>): string {
  const complete: ProductFilters = { ...EMPTY_FILTERS, ...filters };
  const query = new URLSearchParams();

  if (complete.search !== null) {
    query.set('q', complete.search);
  }
  if (complete.category !== null) {
    query.set('category', complete.category);
  }
  for (const brand of complete.brands) {
    query.append('brand', brand);
  }
  for (const option of complete.options) {
    query.append('option', option);
  }
  if (complete.minRupees !== null) {
    query.set('min_price', String(complete.minRupees));
  }
  if (complete.maxRupees !== null) {
    query.set('max_price', String(complete.maxRupees));
  }
  if (complete.inStock) {
    query.set('in_stock', '1');
  }
  if (complete.onSale) {
    query.set('on_sale', '1');
  }
  if (complete.sort !== EMPTY_FILTERS.sort) {
    query.set('sort', complete.sort);
  }
  if (complete.page > 1) {
    query.set('page', String(complete.page));
  }

  const queryString = query.toString();
  return queryString === '' ? '/products' : `/products?${queryString}`;
}

/** The API's query string for these filters. The API works in paise. */
export function toApiQuery(filters: ProductFilters): URLSearchParams {
  const query = new URLSearchParams();

  if (filters.search !== null) {
    query.set('q', filters.search);
  }
  if (filters.category !== null) {
    query.set('category', filters.category);
  }
  for (const brand of filters.brands) {
    query.append('brand', brand);
  }
  for (const option of filters.options) {
    query.append('option', option);
  }
  if (filters.minRupees !== null) {
    query.set('min_price_paise', String(filters.minRupees * 100));
  }
  if (filters.maxRupees !== null) {
    query.set('max_price_paise', String(filters.maxRupees * 100));
  }
  if (filters.inStock) {
    query.set('in_stock', 'true');
  }
  if (filters.onSale) {
    query.set('on_sale', 'true');
  }
  query.set('sort', filters.sort);
  query.set('page', String(filters.page));

  return query;
}

/** Adds the value if it is missing, or removes it if it is there. */
export function toggleValue(values: string[], value: string): string[] {
  if (values.includes(value)) {
    return values.filter((item) => item !== value);
  }
  return [...values, value];
}
