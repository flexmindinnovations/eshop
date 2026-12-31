import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  fetchCategories,
  fetchProduct,
  fetchProducts,
} from '../../../catalog/api';
import { Breadcrumbs, getCategoryTrail } from '../../../catalog/breadcrumbs';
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
import { PageTransition } from '../../../ui/page-transition';

const SIMILAR_PRODUCT_COUNT = 11;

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

  const sameCategory = await fetchProducts(
    { ...EMPTY_FILTERS, category: product.category_slug },
    SIMILAR_PRODUCT_COUNT + 1,
  );
  const similar = sameCategory.items.filter(
    (item) => item.slug !== product.slug,
  );

  return (
    <PageTransition>
      <div className="page-width space-y-section pt-2 pb-section">
        <div>
          <Breadcrumbs trail={trail} />
          {/* The key resets the chosen variant when the shopper opens another product. */}
          <ProductView key={product.slug} product={product} />
        </div>
        <ProductShelf
          title="Similar products"
          products={similar}
          href={buildProductsHref({ category: product.category_slug })}
        />
        <RecentlyViewed excludedSlug={product.slug} />
        <RecordProductView slug={product.slug} />
      </div>
    </PageTransition>
  );
}
