import { buildProductsHref } from '../catalog/product-filters';
import { Link } from '../ui/link';

const BUDGETS_IN_RUPEES = [999, 1999, 2999, 4999];

/** Shortcuts to everything under a price. */
export function BudgetLinks() {
  return (
    <nav aria-labelledby="budget-heading">
      <h2 id="budget-heading" className="mb-3 text-3xl">
        Shop by budget
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-4">
        {BUDGETS_IN_RUPEES.map((rupees) => (
          <li key={rupees}>
            <Link
              href={buildProductsHref({
                maxRupees: rupees,
                sort: 'price_asc',
              })}
              className="group flex items-baseline gap-2 rounded-xl bg-surface-sunken px-4 py-4"
            >
              <span className="text-foreground-muted">Under</span>
              <span className="price text-2xl font-semibold underline-offset-4 group-hover:underline">
                ₹{rupees.toLocaleString('en-IN')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
