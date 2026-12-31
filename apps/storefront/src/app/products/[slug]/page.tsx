import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { ProductDetail } from '@eshop/shared-types';
import {
  fetchCategories,
  fetchProduct,
  fetchProductCards,
} from '../../../catalog/api';
import { Breadcrumbs, getCategoryTrail } from '../../../catalog/breadcrumbs';
import { ProductShelfSkeleton } from '../../../catalog/catalog-skeletons';
import {
  buildProductsHref,
  EMPTY_FILTERS,
} from '../../../catalog/product-filters';
import { ProductShelf } from '../../../catalog/product-shelf';
import { ProductView } from '../../../catalog/product-view';
import {
  RecentlyViewed,
  RecordProductView,
} from '../../../saved/recently-viewed';
import { PageSkeleton } from '../../../ui/page-skeleton';

const SIMILAR_PRODUCT_COUNT = 11;
const SIMILAR_TITLE = 'Similar products';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProduct(slug);
  if (product === null) {
    return { title: 'Product not found' };
  }
  return {
    title: `${product.name} by ${product.brand}`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, categories] = await Promise.all([
    fetchProduct(slug),
    fetchCategories(),
  ]);
  if (product === null) {
    notFound();
  }

  const trail = [
    ...getCategoryTrail(categories, product.category_slug),
    { label: product.name, href: `/products/${product.slug}` },
  ];

  return (
    <div className="page-width space-y-section pt-2 pb-section">
      <div>
        <Breadcrumbs trail={trail} />
        {/* The key resets the chosen variant when the shopper opens another product. */}
        <ProductView key={product.slug} product={product} />
      </div>
      <Suspense
        fallback={
          <PageSkeleton>
            <ProductShelfSkeleton title={SIMILAR_TITLE} />
          </PageSkeleton>
        }
      >
        <SimilarProducts product={product} />
      </Suspense>
      <RecentlyViewed excludedSlug={product.slug} />
      <RecordProductView slug={product.slug} />
    </div>
  );
}

async function SimilarProducts({ product }: { product: ProductDetail }) {
  const sameCategory = await fetchProductCards(
    { ...EMPTY_FILTERS, category: product.category_slug },
    SIMILAR_PRODUCT_COUNT + 1,
  );
  return (
    <ProductShelf
      title={SIMILAR_TITLE}
      products={sameCategory.filter((item) => item.slug !== product.slug)}
      href={buildProductsHref({ category: product.category_slug })}
    />
  );
}
