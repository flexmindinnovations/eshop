import Link from 'next/link';
import { buildProductsHref } from '../catalog/product-filters';
import type { Department } from './department';

const linkClass =
  'inline-flex min-h-11 min-w-11 items-center rounded-md text-foreground-muted transition-colors hover:text-foreground hover:underline';

export function Footer({ departments }: { departments: Department[] }) {
  return (
    // The dark theme gives everything inside its light text and focus rings.
    <footer
      data-theme="dark"
      className="mt-auto overflow-hidden bg-surface-sunken text-foreground"
    >
      <div className="page-width grid grid-cols-2 gap-x-6 gap-y-8 py-section md:grid-cols-3 lg:grid-cols-5">
        {departments.map(({ category, subcategories }) => (
          <nav key={category.slug} aria-labelledby={`footer-${category.slug}`}>
            <h2
              id={`footer-${category.slug}`}
              className="mb-2 font-sans text-base font-medium"
            >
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
          <h2
            id="footer-shopping"
            className="mb-2 font-sans text-base font-medium"
          >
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
      <div className="page-width">
        <p className="text-sm text-foreground-muted">
          All prices are in Indian rupees and include GST.
        </p>
        {/* The name again, as a picture. It runs off the bottom edge on purpose. */}
        <p
          aria-hidden="true"
          className="-mb-[0.18em] -ml-[0.04em] font-heading text-[min(22vw,22rem)] leading-none font-bold tracking-[-0.07em] select-none"
        >
          eShop
        </p>
      </div>
    </footer>
  );
}
