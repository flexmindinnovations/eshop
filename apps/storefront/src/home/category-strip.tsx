import Link from 'next/link';
import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import type { Department } from '../layout/department';
import { Card } from '../ui/card';

/** Round shortcuts to every subcategory. */
export function CategoryStrip({ departments }: { departments: Department[] }) {
  const subcategories = departments.flatMap(
    (department) => department.subcategories,
  );
  if (subcategories.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Shop by category">
      <Card className="py-4 sm:py-4">
        <ul className="grid grid-cols-4 gap-2 lg:grid-cols-8">
          {subcategories.map((category) => (
            <li key={category.slug}>
              <Link
                href={buildProductsHref({ category: category.slug })}
                className="group flex flex-col items-center gap-2 rounded-lg p-1 text-center text-sm font-medium hover:text-link"
              >
                <CategoryVisual
                  categorySlug={category.slug}
                  className="aspect-square w-full max-w-20 rounded-full transition-transform group-hover:scale-105"
                />
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </nav>
  );
}
