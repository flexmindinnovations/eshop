import { createBrowserStore, type BrowserStore } from '../core/browser-store';

/**
 * Lists of product slugs, newest first, kept in the browser. For signed-in shoppers the wishlist
 * is a copy of the one in their account, see wishlist-sync.ts.
 */

const MAX_WISHLIST = 48;
const MAX_RECENT = 12;

function parseSlugs(saved: unknown): string[] {
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved.filter((slug): slug is string => typeof slug === 'string');
}

const NO_SLUGS: string[] = [];

export const wishlistStore: BrowserStore<string[]> = createBrowserStore(
  'eshop.wishlist.v1',
  NO_SLUGS,
  parseSlugs,
);

export const recentlyViewedStore: BrowserStore<string[]> = createBrowserStore(
  'eshop.recently-viewed.v1',
  NO_SLUGS,
  parseSlugs,
);

/** Saves or removes the product. Returns true when it is saved afterwards. */
export function toggleWishlist(slug: string): boolean {
  const slugs = wishlistStore.get();
  if (slugs.includes(slug)) {
    wishlistStore.set(slugs.filter((item) => item !== slug));
    return false;
  }
  wishlistStore.set([slug, ...slugs].slice(0, MAX_WISHLIST));
  return true;
}

/** Moves the product to the front of the list. */
export function recordProductView(slug: string): void {
  const others = recentlyViewedStore.get().filter((item) => item !== slug);
  recentlyViewedStore.set([slug, ...others].slice(0, MAX_RECENT));
}
