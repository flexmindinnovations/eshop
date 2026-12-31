import type { PageContent, PageSection } from '@eshop/shared-types';
import { ApiError, getJson } from '../core/api-client';

/**
 * The sections of the home page, which staff arrange in the admin portal. Never cached, so
 * that a page they publish is there at the next visit.
 */
export async function fetchHomeSections(): Promise<PageSection[]> {
  const page = await getJson<PageContent>('/pages/home');
  return page.sections;
}

/** The sections that staff have not published yet, or null when the link has expired. */
export async function fetchHomePreview(
  token: string,
): Promise<PageSection[] | null> {
  const query = new URLSearchParams({ token });
  try {
    const page = await getJson<PageContent>(`/pages/home/preview?${query}`);
    return page.sections;
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 422)
    ) {
      return null;
    }
    throw error;
  }
}
