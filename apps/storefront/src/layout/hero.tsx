'use client';

import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import type { CategorySummary } from '@eshop/shared-types';
import { CategoryIcon } from '../catalog/category-icon';
import { buildProductsHref } from '../catalog/product-filters';
import { primaryButton } from '../ui/button-styles';

// The glow drifts into place once and stops. Movement that runs for more than five
// seconds would need a pause button (WCAG 2.2.2).
const DRIFT = { duration: 4, ease: 'easeOut' } as const;

export function Hero({ departments }: { departments: CategorySummary[] }) {
  return (
    <section
      aria-labelledby="hero-heading"
      // Reaches up behind the sticky navbar, so its glass has colour to blur.
      className="mesh-soft relative -mt-20 overflow-hidden pt-20"
    >
      <motion.div
        aria-hidden="true"
        className="absolute -top-1/4 -left-1/4 size-[45rem] max-w-none rounded-full bg-radial from-brand-300/50 to-transparent to-70%"
        initial={{ x: -80, y: -40 }}
        animate={{ x: 0, y: 0 }}
        transition={DRIFT}
      />
      <motion.div
        aria-hidden="true"
        className="absolute -right-1/4 -bottom-1/2 size-[45rem] max-w-none rounded-full bg-radial from-accent-200/70 to-transparent to-70%"
        initial={{ x: 80, y: 40 }}
        animate={{ x: 0, y: 0 }}
        transition={DRIFT}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-gutter py-section lg:grid-cols-2">
        <div>
          <h1 id="hero-heading" className="text-6xl">
            Good things for every day
          </h1>
          <p className="mt-5 max-w-prose text-lg">
            Clothing, footwear, home and electronics in one place. Every price
            you see includes GST.
          </p>
          <Link href="/products" className={`${primaryButton} mt-8 px-6 py-3`}>
            Shop all products
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </div>

        {departments.length > 0 && (
          <nav aria-label="Shop by department">
            <ul className="grid grid-cols-2 gap-3 sm:gap-4">
              {departments.map((department) => (
                <li key={department.slug}>
                  <Link
                    href={buildProductsHref({ category: department.slug })}
                    className="glass-flat focus-ring flex h-full flex-col gap-3 rounded-2xl p-4 transition-transform hover:-translate-y-1 sm:p-6"
                  >
                    <CategoryIcon
                      categorySlug={department.slug}
                      strokeWidth={1.5}
                      className="size-8"
                    />
                    <span className="font-heading text-lg font-bold">
                      {department.name}
                    </span>
                    <span className="hidden text-sm text-foreground-muted sm:block">
                      {department.description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}
