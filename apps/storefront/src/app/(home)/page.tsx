import { connection } from 'next/server';
import { HomePageTitle } from '../../home/home-page-title';
import { HomeSections } from '../../home/home-sections';
import { fetchHomeSections } from '../../home/pages-api';

/** Waits only for the list of sections. Each section arrives when its own data is ready. */
export default async function HomePage() {
  // Render on each request. `next build` runs without the API.
  await connection();
  const sections = await fetchHomeSections();

  return (
    <>
      <HomePageTitle />
      <HomeSections sections={sections} />
    </>
  );
}
