import type {
  PageProduct,
  PageSection,
  ProductSource,
  StageColour,
} from '@eshop/shared-types';
import { paiseToRupees } from '../core/money';
import type { SectionType } from './section-types';

export const MAX_AMOUNTS = 8;

/** What the settings form holds, for every type of section. Each type uses some of it. */
export interface SectionValues {
  title: string;
  text: string;
  buttonLabel: string;
  source: ProductSource;
  /** Empty for all products. */
  categorySlug: string;
  products: PageProduct[];
  colour: StageColour;
  /** Whole rupees with commas between them, such as "999, 1999". */
  amounts: string;
}

const EMPTY_VALUES: SectionValues = {
  title: '',
  text: '',
  buttonLabel: 'Shop now',
  source: 'newest',
  categorySlug: '',
  products: [],
  colour: 'yellow',
  amounts: '999, 1999, 2999, 4999',
};

const FIRST_TITLES: Partial<Record<SectionType, string>> = {
  category_tiles: 'Shop by category',
  budget_links: 'Shop by budget',
};

export function newSectionValues(type: SectionType): SectionValues {
  return { ...EMPTY_VALUES, title: FIRST_TITLES[type] ?? '' };
}

/** Fills the form from a section. A product that was deleted keeps its web address as its name. */
export function toSectionValues(
  section: PageSection,
  products: PageProduct[],
): SectionValues {
  const values = { ...EMPTY_VALUES };
  const findProduct = (slug: string): PageProduct =>
    products.find((product) => product.slug === slug) ?? {
      slug,
      name: slug,
      image_url: null,
      is_on_sale: false,
    };

  if ('title' in section) {
    values.title = section.title;
  }
  if (section.type === 'product_row') {
    values.source = section.source;
    values.categorySlug = section.category_slug ?? '';
    values.products = section.product_slugs.map(findProduct);
  }
  if (section.type === 'promo_band') {
    values.text = section.text;
    values.buttonLabel = section.button_label;
    values.categorySlug = section.category_slug ?? '';
    values.colour = section.colour;
    values.products =
      section.product_slug === null ? [] : [findProduct(section.product_slug)];
  }
  if (section.type === 'budget_links') {
    values.amounts = section.amounts_paise.map(paiseToRupees).join(', ');
  }
  return values;
}

/** Reads "999, 1999" as paise. Null when one of the amounts is not valid. */
export function readAmounts(text: string): number[] | null {
  const amounts = text
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');
  const areValid = amounts.every((amount) => /^[1-9]\d{0,5}$/.test(amount));
  const areDifferent = new Set(amounts).size === amounts.length;
  if (
    !areValid ||
    !areDifferent ||
    amounts.length === 0 ||
    amounts.length > MAX_AMOUNTS
  ) {
    return null;
  }
  return amounts.map((amount) => Number(amount) * 100);
}

/** Builds the section that the API expects. Settings that the type does not use are dropped. */
export function toSection(
  type: SectionType,
  values: SectionValues,
  id: string,
  isVisible: boolean,
): PageSection {
  const base = { id, is_visible: isVisible };
  const title = values.title.trim();
  switch (type) {
    case 'category_tiles':
      return { ...base, type, title };
    case 'product_row':
      return {
        ...base,
        type,
        title,
        source: values.source,
        category_slug:
          values.source === 'category' ? values.categorySlug : null,
        product_slugs:
          values.source === 'picked'
            ? values.products.map((product) => product.slug)
            : [],
      };
    case 'promo_band':
      return {
        ...base,
        type,
        title,
        text: values.text.trim(),
        button_label: values.buttonLabel.trim(),
        category_slug: values.categorySlug || null,
        product_slug: values.products[0]?.slug ?? null,
        colour: values.colour,
      };
    case 'budget_links':
      return {
        ...base,
        type,
        title,
        amounts_paise: readAmounts(values.amounts) ?? [],
      };
    case 'hero':
    case 'department_tabs':
    case 'recently_viewed':
      return { ...base, type };
  }
}
