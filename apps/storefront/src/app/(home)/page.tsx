import { connection } from 'next/server';
import { loadPageData } from '../../core/page-data';
import { HomePageTitle } from '../../home/home-page-title';
import { HomeSections } from '../../home/home-sections';
import { fetchHomeSections } from '../../home/pages-api';
import { PageTransition } from '../../ui/page-transition';

/** Waits only for the list of sections. Each section arrives when its own data is ready. */
export default async function HomePage() {
  // Render on each request. `next build` runs without the API.
  await connection();
  const sections = await fetchHomeSections();

  return (
    <PageTransition>
      <HomePageTitle />
      <HomeSections
        sections={sections}
        onLoading={(data) => void loadPageData(data)}
      />
    </PageTransition>
  );
}
