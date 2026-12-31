import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import { cn } from '../core/cn';
import type { Department } from '../layout/department';
import { Link } from '../ui/link';
import { CATEGORY_GRID_CLASS, CATEGORY_PICTURE_CLASS } from './home-layout';

interface CategoryTilesProps {
  title: string;
  departments: Department[];
}

/** Picture links to every subcategory, in one row on wide screens. */
export function CategoryTiles({ title, departments }: CategoryTilesProps) {
  const subcategories = departments.flatMap(
    (department) => department.subcategories,
  );
  if (subcategories.length === 0) {
    return null;
  }

  return (
    <nav aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-3 text-3xl">
        {title}
      </h2>
      <ul className={CATEGORY_GRID_CLASS}>
        {subcategories.map((category) => (
          <li key={category.slug}>
            <Link
              href={buildProductsHref({ category: category.slug })}
              className="group block rounded-xl text-center text-xs font-medium sm:text-base"
            >
              <CategoryVisual
                categorySlug={category.slug}
                className={cn(
                  CATEGORY_PICTURE_CLASS,
                  '*:transition-transform *:duration-slow *:ease-standard group-hover:*:scale-106',
                )}
              />
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
