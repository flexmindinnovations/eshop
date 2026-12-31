import {
  LucideGalleryHorizontalEnd,
  LucideIndianRupee,
  LucideLayoutGrid,
  LucideMegaphone,
  LucidePanelsTopLeft,
  LucideRows3,
  LucideEye,
  type LucideIconInput,
} from '@lucide/angular';
import type {
  AdminCategory,
  PageProduct,
  PageSection,
  ProductSource,
  StageColour,
} from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';

export type SectionType = PageSection['type'];

interface SectionTypeInfo {
  type: SectionType;
  name: string;
  description: string;
  icon: LucideIconInput;
  /** False for sections that fill themselves. */
  hasSettings: boolean;
  /** A second one would only repeat the first. The API refuses it too. */
  isSingle: boolean;
}

/** The section types that staff can choose from. The storefront has a component for each. */
export const SECTION_TYPES: SectionTypeInfo[] = [
  {
    type: 'hero',
    name: 'Banner',
    description: 'Large slides that change by themselves with the festivals',
    icon: LucideGalleryHorizontalEnd,
    hasSettings: false,
    isSingle: true,
  },
  {
    type: 'category_tiles',
    name: 'Category tiles',
    description: 'A picture link to every category',
    icon: LucideLayoutGrid,
    hasSettings: true,
    isSingle: true,
  },
  {
    type: 'product_row',
    name: 'Product row',
    description: 'Offers, new products, a category or your own choice',
    icon: LucideRows3,
    hasSettings: true,
    isSingle: false,
  },
  {
    type: 'promo_band',
    name: 'Promotion',
    description: 'A coloured band with text, a button and a product',
    icon: LucideMegaphone,
    hasSettings: true,
    isSingle: false,
  },
  {
    type: 'department_tabs',
    name: 'New in each department',
    description: 'The newest products, one tab for each department',
    icon: LucidePanelsTopLeft,
    hasSettings: false,
    isSingle: true,
  },
  {
    type: 'recently_viewed',
    name: 'Recently viewed',
    description:
      'What this shopper opened before. Hidden when there is nothing',
    icon: LucideEye,
    hasSettings: false,
    isSingle: true,
  },
  {
    type: 'budget_links',
    name: 'Shop by budget',
    description: 'Links to everything under a price',
    icon: LucideIndianRupee,
    hasSettings: true,
    isSingle: true,
  },
];

export function getSectionType(type: SectionType): SectionTypeInfo {
  const info = SECTION_TYPES.find((item) => item.type === type);
  if (info === undefined) {
    throw new Error(`Unknown section type ${type}`);
  }
  return info;
}

export const PRODUCT_SOURCES: { value: ProductSource; label: string }[] = [
  { value: 'on_sale', label: 'Products on offer' },
  { value: 'newest', label: 'Newest products' },
  { value: 'category', label: 'One category' },
  { value: 'picked', label: 'Products I choose' },
];

export const STAGE_COLOURS: {
  value: StageColour;
  label: string;
  swatchClass: string;
}[] = [
  { value: 'yellow', label: 'Yellow', swatchClass: 'bg-stage-yellow' },
  { value: 'orange', label: 'Orange', swatchClass: 'bg-stage-orange' },
  { value: 'pink', label: 'Pink', swatchClass: 'bg-stage-pink' },
  { value: 'blue', label: 'Blue', swatchClass: 'bg-stage-blue' },
];

/** What staff call this section: its own title, or the name of its type. */
export function getSectionName(section: PageSection): string {
  return 'title' in section ? section.title : getSectionType(section.type).name;
}

/** The line under the name in the list. */
export function describeSection(
  section: PageSection,
  categories: AdminCategory[],
): string {
  const typeName = getSectionType(section.type).name;
  switch (section.type) {
    case 'product_row':
      return `${typeName}: ${describeProductSource(section, categories)}`;
    case 'promo_band':
      return `${typeName}: ${section.button_label}`;
    case 'budget_links':
      return section.amounts_paise.map(formatPrice).join(', ');
    case 'category_tiles':
      return typeName;
    default:
      return getSectionType(section.type).description;
  }
}

function describeProductSource(
  section: Extract<PageSection, { type: 'product_row' }>,
  categories: AdminCategory[],
): string {
  switch (section.source) {
    case 'on_sale':
      return 'products on offer';
    case 'newest':
      return 'newest products';
    case 'category':
      return (
        categories.find((category) => category.slug === section.category_slug)
          ?.path ?? 'one category'
      );
    case 'picked':
      return section.product_slugs.length === 1
        ? '1 chosen product'
        : `${section.product_slugs.length} chosen products`;
  }
}

/** Why shoppers will miss something in this section, or null when all is well. */
export function findSectionProblem(
  section: PageSection,
  products: PageProduct[],
  categories: AdminCategory[],
): string | null {
  const categorySlug =
    'category_slug' in section ? section.category_slug : null;
  // The categories may still be loading.
  if (categorySlug !== null && categories.length > 0) {
    const category = categories.find((item) => item.slug === categorySlug);
    if (category === undefined || !category.is_active) {
      return 'Its category is hidden or no longer exists.';
    }
  }

  const slugsOnSale = products
    .filter((product) => product.is_on_sale)
    .map((product) => product.slug);
  if (
    section.type === 'promo_band' &&
    section.product_slug !== null &&
    !slugsOnSale.includes(section.product_slug)
  ) {
    return 'Its product is not on sale, so there is no picture.';
  }
  if (section.type === 'product_row' && section.source === 'picked') {
    const missing = section.product_slugs.filter(
      (slug) => !slugsOnSale.includes(slug),
    );
    if (missing.length === section.product_slugs.length) {
      return 'None of its products are on sale, so shoppers do not see it.';
    }
    if (missing.length > 0) {
      return `${missing.length} of its products ${missing.length === 1 ? 'is' : 'are'} not on sale and left out.`;
    }
  }
  return null;
}
