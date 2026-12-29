import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchCategories, fetchProduct } from '../../../catalog/api';
import { Breadcrumbs, getCategoryTrail } from '../../../catalog/breadcrumbs';
import { ProductView } from '../../../catalog/product-view';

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
    <div className="mx-auto max-w-7xl px-gutter pt-6 pb-section">
      <Breadcrumbs trail={trail} />
      <div className="mt-4">
        {/* The key resets the chosen variant when the shopper opens another product. */}
        <ProductView key={product.slug} product={product} />
      </div>
    </div>
  );
}
