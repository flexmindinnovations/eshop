import Link from 'next/link';
import { fetchCategories, fetchProducts } from '../catalog/api';
import { EMPTY_FILTERS } from '../catalog/product-filters';
import { ProductGrid } from '../catalog/product-grid';
import { Hero } from '../layout/hero';

const NEW_PRODUCT_COUNT = 8;

export default async function HomePage() {
  const [categories, newest] = await Promise.all([
    fetchCategories(),
    fetchProducts(EMPTY_FILTERS, NEW_PRODUCT_COUNT),
  ]);
  const departments = categories.filter(
    (category) => category.parent_slug === null,
  );

  return (
    <>
      <Hero departments={departments} />
      <section
        aria-labelledby="new-in-heading"
        className="mx-auto max-w-7xl px-gutter py-section"
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="new-in-heading" className="text-3xl">
            New in
          </h2>
          <Link
            href="/products"
            className="tap-target inline-flex items-center rounded font-semibold text-link underline"
          >
            See all products
          </Link>
        </div>
        <ProductGrid products={newest.items} headingLevel="h3" />
      </section>
    </>
  );
}
