import type {
  PageSection,
  ProductCard,
  ProductRowSection,
  PromoBandSection,
} from '@eshop/shared-types';
import { Suspense, type ReactNode } from 'react';
import {
  fetchCategories,
  fetchProductCards,
  fetchProductsBySlug,
} from '../catalog/api';
import { ProductShelfSkeleton } from '../catalog/catalog-skeletons';
import { buildProductsHref, EMPTY_FILTERS } from '../catalog/product-filters';
import { ProductShelf } from '../catalog/product-shelf';
import { cn } from '../core/cn';
import { getActiveFestival } from '../festivals/festivals';
import { groupByDepartment, type Department } from '../layout/department';
import { RecentlyViewed } from '../saved/recently-viewed';
import { BudgetLinks } from './budget-links';
import { CategoryTiles } from './category-tiles';
import { DepartmentTabs, type DepartmentProducts } from './department-tabs';
import { HeroCarousel } from './hero-carousel';
import { getHeroSlides, type HeroSlide } from './hero-slides';
import { DEPARTMENT_PRODUCT_COUNT } from './home-layout';
import {
  CategoryTilesSkeleton,
  DepartmentTabsSkeleton,
} from './home-skeletons';
import { loadPromoPicture, PromoBand, type PromoPicture } from './promo-band';
import { groupSections } from './section-groups';

const ROW_PRODUCT_COUNT = 12;

interface HomeSectionsProps {
  sections: PageSection[];
  /** Called with the data of the whole page, which is still loading. */
  onLoading?: (data: Promise<unknown>) => void;
}

/** The parts of the home page, in the order that staff chose in the admin portal. */
export function HomeSections({ sections, onLoading }: HomeSectionsProps) {
  const loading: Promise<unknown>[] = [];
  // Every request starts here, before the first part is drawn.
  const contents = new Map<string, ReactNode>();
  for (const [index, section] of sections.entries()) {
    const { content, data } = prepareSection(section, index === 0);
    contents.set(section.id, content);
    loading.push(data);
  }
  // Each part waits for its own data and handles its errors.
  onLoading?.(Promise.allSettled(loading));

  return groupSections(sections).map((group, index) => {
    const parts = group.sections.map((section) => (
      // The id lets the preview in the admin portal scroll to the section. A part with nothing
      // to show must not leave a gap.
      <div
        key={section.id}
        id={`section-${section.id}`}
        className="scroll-mt-32 empty:hidden"
      >
        {contents.get(section.id)}
      </div>
    ));
    if (group.isFullWidth) {
      return parts;
    }
    const isAtTop = index === 0 || group.sections[0] === sections[1];
    return (
      <div
        key={group.sections[0].id}
        className={cn(
          'page-width space-y-section pb-section not-has-[>:not(:empty)]:hidden',
          isAtTop ? 'pt-5' : 'pt-section',
        )}
      >
        {parts}
      </div>
    );
  });
}

interface PreparedSection {
  content: ReactNode;
  data: Promise<unknown>;
}

/** Starts the requests of a section, and returns what to show. */
function prepareSection(
  section: PageSection,
  isFirst: boolean,
): PreparedSection {
  switch (section.type) {
    case 'hero': {
      const slides = getHeroSlides(getActiveFestival());
      const products = loadHeroProducts(slides);
      return {
        content: (
          <HeroCarousel
            slides={slides}
            products={products}
            coloursHeader={isFirst}
          />
        ),
        data: products,
      };
    }
    case 'category_tiles': {
      const departments = loadDepartments();
      return {
        content: (
          <Suspense fallback={<CategoryTilesSkeleton title={section.title} />}>
            <Categories title={section.title} departments={departments} />
          </Suspense>
        ),
        data: departments,
      };
    }
    case 'product_row': {
      const products = loadRowProducts(section);
      return {
        content: (
          <Suspense fallback={<ProductShelfSkeleton title={section.title} />}>
            <ProductRow section={section} products={products} />
          </Suspense>
        ),
        data: products,
      };
    }
    case 'promo_band': {
      const picture = loadPromoPicture(section);
      return {
        content: (
          <Suspense fallback={<PromoBand section={section} picture={null} />}>
            <Promo section={section} picture={picture} />
          </Suspense>
        ),
        data: picture,
      };
    }
    case 'department_tabs': {
      const departments = loadDepartmentProducts();
      return {
        content: (
          <Suspense fallback={<DepartmentTabsSkeleton />}>
            <NewInDepartments departments={departments} />
          </Suspense>
        ),
        data: departments,
      };
    }
    case 'recently_viewed':
      return { content: <RecentlyViewed />, data: Promise.resolve() };
    case 'budget_links':
      return {
        content: (
          <BudgetLinks
            title={section.title}
            amountsPaise={section.amounts_paise}
          />
        ),
        data: Promise.resolve(),
      };
    default:
      // A type that the API already knows and this version of the shop does not.
      return { content: null, data: Promise.resolve() };
  }
}

async function loadHeroProducts(slides: HeroSlide[]): Promise<ProductCard[]> {
  try {
    return await fetchProductsBySlug(slides.map((slide) => slide.productSlug));
  } catch (error) {
    // The banner also works without its products.
    console.error('Could not load the products of the banner', error);
    return [];
  }
}

async function loadDepartments(): Promise<Department[]> {
  return groupByDepartment(await fetchCategories());
}

function loadRowProducts(section: ProductRowSection): Promise<ProductCard[]> {
  switch (section.source) {
    case 'on_sale':
      return fetchProductCards(
        { ...EMPTY_FILTERS, onSale: true },
        ROW_PRODUCT_COUNT,
      );
    case 'newest':
      return fetchProductCards(EMPTY_FILTERS, ROW_PRODUCT_COUNT);
    case 'category':
      return fetchProductCards(
        { ...EMPTY_FILTERS, category: section.category_slug },
        ROW_PRODUCT_COUNT,
      );
    case 'picked':
      return fetchProductsBySlug(section.product_slugs);
  }
}

/** Where "View all" goes. Products picked by hand have no page of their own. */
function getRowHref(section: ProductRowSection): string | undefined {
  switch (section.source) {
    case 'on_sale':
      return buildProductsHref({ onSale: true });
    case 'newest':
      return buildProductsHref({});
    case 'category':
      return buildProductsHref({ category: section.category_slug });
    case 'picked':
      return undefined;
  }
}

async function loadDepartmentProducts(): Promise<DepartmentProducts[]> {
  const departments = await loadDepartments();
  return Promise.all(
    departments.map(async ({ category }) => ({
      slug: category.slug,
      name: category.name,
      products: await fetchProductCards(
        { ...EMPTY_FILTERS, category: category.slug },
        DEPARTMENT_PRODUCT_COUNT,
      ),
    })),
  );
}

async function Categories({
  title,
  departments,
}: {
  title: string;
  departments: Promise<Department[]>;
}) {
  return <CategoryTiles title={title} departments={await departments} />;
}

async function ProductRow({
  section,
  products,
}: {
  section: ProductRowSection;
  products: Promise<ProductCard[]>;
}) {
  return (
    <ProductShelf
      title={section.title}
      products={await products}
      href={getRowHref(section)}
    />
  );
}

async function Promo({
  section,
  picture,
}: {
  section: PromoBandSection;
  picture: Promise<PromoPicture | null>;
}) {
  return <PromoBand section={section} picture={await picture} />;
}

async function NewInDepartments({
  departments,
}: {
  departments: Promise<DepartmentProducts[]>;
}) {
  return <DepartmentTabs departments={await departments} />;
}
