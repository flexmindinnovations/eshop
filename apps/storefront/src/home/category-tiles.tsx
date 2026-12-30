import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import type { Department } from '../layout/department';
import { Link } from '../ui/link';

/** Large picture links to every subcategory. */
export function CategoryTiles({ departments }: { departments: Department[] }) {
  const subcategories = departments.flatMap(
    (department) => department.subcategories,
  );
  if (subcategories.length === 0) {
    return null;
  }

  return (
    <nav aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-8 text-4xl">
        Shop by category
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {subcategories.map((category) => (
          <li key={category.slug}>
            <Link
              href={buildProductsHref({ category: category.slug })}
              className="group relative block overflow-hidden rounded-3xl text-on-stage"
            >
              <CategoryVisual
                categorySlug={category.slug}
                className="aspect-[4/5] w-full items-end pb-[6%] *:transition-transform *:duration-slow *:ease-standard group-hover:*:scale-106 sm:aspect-square sm:pb-[2%]"
              />
              <span className="absolute top-4 left-4 font-heading text-lg font-semibold tracking-tight [word-spacing:0.06em] sm:top-6 sm:left-6 sm:text-2xl">
                {category.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
