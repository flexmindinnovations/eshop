import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import type { CategorySummary } from '@eshop/shared-types';
import { fetchCategories } from '../catalog/api';
import { Navbar } from '../layout/navbar';
import { Providers } from './providers';
import './global.css';

export const metadata: Metadata = {
  title: { default: 'eShop', template: '%s | eShop' },
  description: 'Clothing, footwear, home and electronics. Prices include GST.',
};

async function loadDepartments(): Promise<CategorySummary[]> {
  try {
    const categories = await fetchCategories();
    return categories.filter((category) => category.parent_slug === null);
  } catch (error) {
    // Every page needs the layout, so show the navbar without departments.
    console.error('Could not load the departments', error);
    return [];
  }
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Render on each request. `next build` runs without the API.
  await connection();
  const departments = await loadDepartments();

  return (
    <html lang="en-IN">
      <body>
        <a
          href="#main-content"
          className="sr-only z-50 rounded-lg bg-surface-raised px-4 py-3 font-semibold text-link focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to main content
        </a>
        <Providers>
          <Navbar departments={departments} />
          <main id="main-content" tabIndex={-1} className="outline-none">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
