import type { CategorySummary } from '@eshop/shared-types';

/** A top-level category and the categories inside it. */
export interface Department {
  category: CategorySummary;
  subcategories: CategorySummary[];
}

export function groupByDepartment(categories: CategorySummary[]): Department[] {
  return categories
    .filter((category) => category.parent_slug === null)
    .map((category) => ({
      category,
      subcategories: categories.filter(
        (item) => item.parent_slug === category.slug,
      ),
    }));
}
