import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { CategorySummary } from '@eshop/shared-types';
import { fetchCategories, fetchProducts } from '../../../catalog/api';
import { Breadcrumbs, getCategoryTrail } from '../../../catalog/breadcrumbs';
import { Pagination } from '../../../catalog/pagination';
import { ProductBrowser } from '../../../catalog/product-browser';
import {
  buildProductsHref,
  parseFilters,
  type ProductFilters,
  type SearchParams,
} from '../../../catalog/product-filters';
import { ProductGrid } from '../../../catalog/product-card';
import { loadPageData } from '../../../core/page-data';
import { Button } from '../../../ui/button';
import { PageTransition } from '../../../ui/page-transition';
import { Link } from '../../../ui/link';

// Fills whole rows with two, four or five cards.
const PAGE_SIZE = 20;

interface ProductsPageProps {
  searchParams: Promise<SearchParams>;
}

function findCategory(
  categories: CategorySummary[],
  filters: ProductFilters,
): CategorySummary | undefined {
  return categories.find((category) => category.slug === filters.category);
}

function getHeading(
  filters: ProductFilters,
  category: CategorySummary | undefined,
): string {
  if (filters.search !== null && category !== undefined) {
    return `Results for “${filters.search}” in ${category.name}`;
  }
  if (filters.search !== null) {
    return `Results for “${filters.search}”`;
  }
  if (category !== undefined) {
    return category.name;
  }
  return filters.onSale ? 'Offers' : 'All products';
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const filters = parseFilters(await searchParams);
  const category = findCategory(await fetchCategories(), filters);
  return {
    title: getHeading(filters, category),
    description: category?.description,
  };
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const filters = parseFilters(await searchParams);
  const [categories, listing] = await loadPageData(
    Promise.all([fetchCategories(), fetchProducts(filters, PAGE_SIZE)]),
  );

  const category = findCategory(categories, filters);
  if (filters.category !== null && category === undefined) {
    notFound();
  }

  const pageCount = Math.ceil(listing.total / PAGE_SIZE);

  return (
    <PageTransition>
      <div className="page-width pt-2 pb-section">
        <Breadcrumbs trail={getCategoryTrail(categories, filters.category)} />
        <div className="mt-1 mb-4">
          <h1 className="text-4xl break-words">
            {getHeading(filters, category)}
          </h1>
          {category !== undefined && (
            <p className="mt-1 text-foreground-muted">{category.description}</p>
          )}
        </div>
        <ProductBrowser
          filters={filters}
          facets={listing.facets}
          total={listing.total}
        >
          {listing.items.length > 0 ? (
            <>
              {/* The product cards below use h3 headings. */}
              <h2 className="sr-only">Products</h2>
              <ProductGrid products={listing.items} />
            </>
          ) : (
            <NoProducts filters={filters} total={listing.total} />
          )}
          {filters.page <= pageCount && (
            <Pagination filters={filters} pageCount={pageCount} />
          )}
        </ProductBrowser>
      </div>
    </PageTransition>
  );
}

function NoProducts({
  filters,
  total,
}: {
  filters: ProductFilters;
  total: number;
}) {
  // An old link can point past the last page.
  const isPastLastPage = total > 0;

  return (
    <div className="px-6 py-12 text-center">
      <h2 className="text-xl">
        {isPastLastPage
          ? 'There are no products on this page'
          : 'No products match'}
      </h2>
      <p className="mt-2 mb-6 text-foreground-muted">
        {isPastLastPage
          ? 'The list is shorter than it was.'
          : 'Try removing a filter or searching for something else.'}
      </p>
      <Button asChild>
        <Link
          href={
            isPastLastPage
              ? buildProductsHref({ ...filters, page: 1 })
              : '/products'
          }
        >
          {isPastLastPage ? 'Go to the first page' : 'See all products'}
        </Link>
      </Button>
    </div>
  );
}
