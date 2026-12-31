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
import { PageSkeleton } from '../ui/page-skeleton';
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

/** The parts of the home page, in the order that staff chose in the admin portal. */
export function HomeSections({ sections }: { sections: PageSection[] }) {
  // Every request starts here, before the first part is drawn.
  const contents = new Map<string, ReactNode>();
  for (const [index, section] of sections.entries()) {
    contents.set(section.id, prepareSection(section, index === 0));
  }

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

/** Starts the requests of a section, and returns what to show. */
function prepareSection(section: PageSection, isFirst: boolean): ReactNode {
  switch (section.type) {
    case 'hero': {
      const slides = getHeroSlides(getActiveFestival());
      const products = loadHeroProducts(slides);
      return (
        <HeroCarousel
          slides={slides}
          products={products}
          coloursHeader={isFirst}
        />
      );
    }
    case 'category_tiles': {
      const departments = loadDepartments();
      return (
        <Suspense
          fallback={
            <PageSkeleton>
              <CategoryTilesSkeleton title={section.title} />
            </PageSkeleton>
          }
        >
          <Categories title={section.title} departments={departments} />
        </Suspense>
      );
    }
    case 'product_row': {
      const products = loadRowProducts(section);
      return (
        <Suspense
          fallback={
            <PageSkeleton>
              <ProductShelfSkeleton title={section.title} />
            </PageSkeleton>
          }
        >
          <ProductRow section={section} products={products} />
        </Suspense>
      );
    }
    case 'promo_band': {
      const picture = loadPromoPicture(section);
      return (
        <Suspense fallback={<PromoBand section={section} picture={null} />}>
          <Promo section={section} picture={picture} />
        </Suspense>
      );
    }
    case 'department_tabs': {
      const departments = loadDepartmentProducts();
      return (
        <Suspense
          fallback={
            <PageSkeleton>
              <DepartmentTabsSkeleton />
            </PageSkeleton>
          }
        >
          <NewInDepartments departments={departments} />
        </Suspense>
      );
    }
    case 'recently_viewed':
      return <RecentlyViewed />;
    case 'budget_links':
      return (
        <BudgetLinks
          title={section.title}
          amountsPaise={section.amounts_paise}
        />
      );
    default:
      // A type that the API already knows and this version of the shop does not.
      return null;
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
