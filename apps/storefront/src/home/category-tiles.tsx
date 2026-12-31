import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import type { Department } from '../layout/department';
import { Link } from '../ui/link';

/** Picture links to every subcategory, in one row on wide screens. */
export function CategoryTiles({ departments }: { departments: Department[] }) {
  const subcategories = departments.flatMap(
    (department) => department.subcategories,
  );
  if (subcategories.length === 0) {
    return null;
  }

  return (
    <nav aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-3 text-3xl">
        Shop by category
      </h2>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-4 lg:grid-cols-8">
        {subcategories.map((category) => (
          <li key={category.slug}>
            <Link
              href={buildProductsHref({ category: category.slug })}
              className="group block rounded-xl text-center text-xs font-medium sm:text-base"
            >
              <CategoryVisual
                categorySlug={category.slug}
                className="mb-1.5 aspect-square w-full rounded-xl *:transition-transform *:duration-slow *:ease-standard group-hover:*:scale-106 sm:aspect-4/3"
              />
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
