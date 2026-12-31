import { cache } from 'react';

// A skeleton that is replaced at once only delays the page: React keeps it on the screen for
// at least 300ms. So a first load waits this long for the data before it shows one.
const QUICK_ANSWER_MS = 150;

// cache() gives each request its own promise.
const getPageData = cache(() => Promise.withResolvers<void>());

/** Loads the main data of a page. When it is quick, the page opens without a skeleton. */
export async function loadPageData<Data>(
  loading: Promise<Data>,
): Promise<Data> {
  try {
    return await loading;
  } finally {
    getPageData().resolve();
  }
}

/**
 * Put it beside `children` in the layout of a page that calls loadPageData. It shows nothing.
 * It holds back the first HTML until the data is there, or until it has taken too long. Links
 * inside the shop do not wait for it, because their skeleton is already in the browser.
 */
export async function WaitForQuickData() {
  await Promise.race([
    getPageData().promise,
    new Promise((resolve) => setTimeout(resolve, QUICK_ANSWER_MS)),
  ]);
  // Lets React write the page before the first HTML leaves.
  await new Promise((resolve) => setTimeout(resolve, 0));
  return null;
}
