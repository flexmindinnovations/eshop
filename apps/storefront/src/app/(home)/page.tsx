import type { ProductCard } from '@eshop/shared-types';
import { connection } from 'next/server';
import { Suspense } from 'react';
import {
  fetchCategories,
  fetchProductCards,
  fetchProductsBySlug,
} from '../../catalog/api';
import { ProductShelfSkeleton } from '../../catalog/catalog-skeletons';
import {
  buildProductsHref,
  EMPTY_FILTERS,
} from '../../catalog/product-filters';
import { ProductShelf } from '../../catalog/product-shelf';
import { loadPageData } from '../../core/page-data';
import { getActiveFestival } from '../../festivals/festivals';
import { BudgetLinks } from '../../home/budget-links';
import { CategoryTiles } from '../../home/category-tiles';
import { CookwareStage } from '../../home/cookware-stage';
import {
  DepartmentTabs,
  type DepartmentProducts,
} from '../../home/department-tabs';
import { HeroCarousel } from '../../home/hero-carousel';
import { getHeroSlides, type HeroSlide } from '../../home/hero-slides';
import { DEPARTMENT_PRODUCT_COUNT } from '../../home/home-layout';
import {
  CategoryTilesSkeleton,
  DepartmentTabsSkeleton,
} from '../../home/home-skeletons';
import { groupByDepartment } from '../../layout/department';
import { RecentlyViewed } from '../../saved/recently-viewed';
import { PageTransition } from '../../ui/page-transition';

const OFFER_COUNT = 12;
const OFFERS_TITLE = 'On offer now';

/** Waits for no data itself. Each part below arrives when its own data is ready. */
export default async function HomePage() {
  // Render on each request. `next build` runs without the API.
  await connection();
  const heroSlides = getHeroSlides(getActiveFestival());
  const heroProducts = loadHeroProducts(heroSlides);
  const offers = fetchProductCards(
    { ...EMPTY_FILTERS, onSale: true },
    OFFER_COUNT,
  );
  const departments = loadDepartmentProducts();
  // Not awaited here. The parts below wait for their own data and handle its errors.
  void loadPageData(Promise.allSettled([heroProducts, offers, departments]));

  return (
    <PageTransition>
      <h1 className="sr-only">
        eShop: clothing, footwear, home and electronics
      </h1>
      <HeroCarousel slides={heroSlides} products={heroProducts} />
      <div className="page-width space-y-section pt-5 pb-section">
        <Suspense fallback={<CategoryTilesSkeleton />}>
          <Categories />
        </Suspense>
        <Suspense fallback={<ProductShelfSkeleton title={OFFERS_TITLE} />}>
          <Offers products={offers} />
        </Suspense>
      </div>
      <CookwareStage />
      <div className="page-width space-y-section py-section">
        <Suspense fallback={<DepartmentTabsSkeleton />}>
          <NewInDepartments departments={departments} />
        </Suspense>
        <RecentlyViewed />
        <BudgetLinks />
      </div>
    </PageTransition>
  );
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

async function Categories() {
  const departments = groupByDepartment(await fetchCategories());
  return <CategoryTiles departments={departments} />;
}

async function Offers({ products }: { products: Promise<ProductCard[]> }) {
  return (
    <ProductShelf
      title={OFFERS_TITLE}
      products={await products}
      href={buildProductsHref({ onSale: true })}
    />
  );
}

async function loadDepartmentProducts(): Promise<DepartmentProducts[]> {
  const departments = groupByDepartment(await fetchCategories());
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

async function NewInDepartments({
  departments,
}: {
  departments: Promise<DepartmentProducts[]>;
}) {
  return <DepartmentTabs departments={await departments} />;
}
