import Link from 'next/link';
import { buildProductsHref } from '../catalog/product-filters';
import type { Department } from './department';

const linkClass =
  'inline-flex min-h-11 min-w-11 items-center rounded-md text-on-mesh-muted hover:text-on-mesh hover:underline';

export function Footer({ departments }: { departments: Department[] }) {
  return (
    // The dark theme gives everything inside its light text and focus rings.
    <footer data-theme="dark" className="mesh-brand mt-auto">
      <div className="page-width grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-3 lg:grid-cols-5">
        {departments.map(({ category, subcategories }) => (
          <nav key={category.slug} aria-labelledby={`footer-${category.slug}`}>
            <h2 id={`footer-${category.slug}`} className="text-base">
              {category.name}
            </h2>
            <ul>
              {[category, ...subcategories].map((item) => (
                <li key={item.slug}>
                  <Link
                    href={buildProductsHref({ category: item.slug })}
                    className={linkClass}
                  >
                    {item.slug === category.slug
                      ? `All ${category.name.toLowerCase()}`
                      : item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-labelledby="footer-shopping">
          <h2 id="footer-shopping" className="text-base">
            Your shopping
          </h2>
          <ul>
            <li>
              <Link href="/cart" className={linkClass}>
                Cart
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className={linkClass}>
                Wishlist
              </Link>
            </li>
            <li>
              <Link
                href={buildProductsHref({ onSale: true })}
                className={linkClass}
              >
                Offers
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/20">
        <p className="page-width py-5 text-sm text-on-mesh-muted">
          eShop. All prices are in Indian rupees and include GST.
        </p>
      </div>
    </footer>
  );
}
