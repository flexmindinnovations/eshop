import type { Metadata } from 'next';
import { HomePageTitle } from '../../../home/home-page-title';
import { HomeSections } from '../../../home/home-sections';
import { fetchHomePreview } from '../../../home/pages-api';

export const metadata: Metadata = {
  title: 'Preview of the home page',
  robots: { index: false, follow: false },
  // The address holds the key to the preview, so other sites must not get it.
  referrer: 'no-referrer',
};

interface PreviewPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

/** The home page as staff have arranged it, before they publish it. */
export default async function HomePreviewPage({
  searchParams,
}: PreviewPageProps) {
  const { token } = await searchParams;
  const sections =
    typeof token === 'string' ? await fetchHomePreview(token) : null;

  if (sections === null) {
    return (
      <div className="page-width py-section text-center">
        <h1 className="text-4xl">This preview has expired</h1>
        <p className="mt-3 text-foreground-muted">
          Open it again from the admin portal.
        </p>
      </div>
    );
  }

  return (
    <>
      <HomePageTitle />
      <HomeSections sections={sections} />
      {sections.length === 0 && (
        <p className="page-width py-section text-center text-foreground-muted">
          Every section is hidden.
        </p>
      )}
      <p className="fixed bottom-4 left-4 z-40 rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium text-white">
        Preview, not published
      </p>
    </>
  );
}
