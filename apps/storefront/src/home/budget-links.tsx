import Link from 'next/link';
import { buildProductsHref } from '../catalog/product-filters';
import { Card } from '../ui/card';

const BUDGETS_IN_RUPEES = [999, 1999, 2999, 4999];

/** Shortcuts to everything under a price. */
export function BudgetLinks() {
  return (
    <nav aria-labelledby="budget-heading">
      <Card>
        <h2 id="budget-heading" className="mb-4 text-2xl">
          Shop by budget
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {BUDGETS_IN_RUPEES.map((rupees) => (
            <li key={rupees}>
              <Link
                href={buildProductsHref({
                  maxRupees: rupees,
                  sort: 'price_asc',
                })}
                className="mesh-soft flex flex-col rounded-xl border border-border px-5 py-6 transition-shadow hover:shadow-lg"
              >
                <span className="text-sm">Under</span>
                <span className="price text-2xl font-bold">
                  ₹{rupees.toLocaleString('en-IN')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </nav>
  );
}
