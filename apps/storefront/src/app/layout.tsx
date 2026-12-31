import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { fetchCategories } from '../catalog/api';
import { FestivalStyle } from '../festivals/festival-style';
import { getActiveFestival } from '../festivals/festivals';
import { groupByDepartment, type Department } from '../layout/department';
import { Footer } from '../layout/footer';
import { Header } from '../layout/header';
import { NavigationProgress } from '../layout/navigation-progress';
import { OpenAtTop } from '../layout/open-at-top';
import { PullToRefresh } from '../layout/pull-to-refresh';
import { SplashScreen } from '../layout/splash-screen';
import { Providers } from './providers';
import './global.css';

export const metadata: Metadata = {
  title: { default: 'eShop', template: '%s | eShop' },
  description: 'Clothing, footwear, home and electronics. Prices include GST.',
};

/** Phones colour the bar around the page to match the header. */
export function generateViewport(): Viewport {
  const festival = getActiveFestival();
  return festival === null ? {} : { themeColor: festival.brand };
}

async function loadDepartments(): Promise<Department[]> {
  try {
    return groupByDepartment(await fetchCategories());
  } catch (error) {
    // Every page needs the layout, so show the header without departments.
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
  // Not awaited, so the page shows before the departments are there.
  const departments = loadDepartments();
  const festival = getActiveFestival();

  return (
    // The splash screen adds an attribute here before React starts.
    <html lang="en-IN" suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        {festival !== null && <FestivalStyle festival={festival} />}
        <SplashScreen />
        <a
          href="#main-content"
          className="sr-only z-50 rounded-lg bg-surface-raised px-4 py-3 font-semibold text-link focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to main content
        </a>
        <Providers>
          <NavigationProgress />
          <OpenAtTop />
          <Header departments={departments} festival={festival} />
          <main id="main-content" tabIndex={-1} className="outline-none">
            <PullToRefresh>{children}</PullToRefresh>
          </main>
          <Footer departments={departments} />
        </Providers>
      </body>
    </html>
  );
}
