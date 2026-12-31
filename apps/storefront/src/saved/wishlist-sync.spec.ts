import { forgetSignIn, hasSignedInStore, signIn } from '../auth/auth-session';
import { wishlistStore } from './saved-products';
import {
  changeWishlist,
  clearAccountWishlist,
  syncWishlist,
  wishlistOwnerStore,
} from './wishlist-sync';

/** Stands in for the API and keeps one account's wishlist. */
let accountSlugs: string[] = [];
let isOffline = false;
const calls: string[] = [];

async function answer(url: unknown, init?: RequestInit): Promise<Response> {
  const path = new URL(String(url)).pathname;
  if (path.startsWith('/auth/')) {
    return Response.json({
      access_token: 'token',
      expires_in_seconds: 900,
      user: { id: 'asha' },
    });
  }
  const method = init?.method ?? 'GET';
  calls.push(`${method} ${path}`);
  if (isOffline) {
    throw new TypeError('offline');
  }
  const slug = path.split('/').pop() ?? '';
  const others = accountSlugs.filter((item) => item !== slug);
  if (method === 'PUT') {
    accountSlugs = [slug, ...others];
  } else if (method === 'DELETE') {
    accountSlugs = others;
  } else if (method === 'POST') {
    const { slugs } = JSON.parse(String(init?.body)) as { slugs: string[] };
    accountSlugs = [...new Set([...slugs, ...accountSlugs])];
  }
  return Response.json({ slugs: accountSlugs });
}

beforeEach(async () => {
  accountSlugs = ['lamp'];
  isOffline = false;
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(answer));
});

afterEach(() => {
  forgetSignIn();
  clearAccountWishlist();
  wishlistStore.set([]);
  vi.unstubAllGlobals();
});

function signInAsAsha() {
  return signIn({ email: 'asha@example.com', password: 'x' });
}

it("adds a guest's list to the account once, and then follows the account", async () => {
  changeWishlist('kurta');
  expect(calls).toEqual([]);
  await signInAsAsha();
  await syncWishlist('asha');
  expect(wishlistStore.get()).toEqual(['kurta', 'lamp']);

  // Removed on another device. It must not come back.
  accountSlugs = ['lamp'];
  await syncWishlist('asha');
  expect(wishlistStore.get()).toEqual(['lamp']);
  expect(calls).toEqual([
    'POST /account/wishlist/merge',
    'GET /account/wishlist',
  ]);
});

it('keeps the last of several quick taps', async () => {
  await signInAsAsha();
  await syncWishlist('asha');
  changeWishlist('kurta');
  changeWishlist('saree');
  changeWishlist('kurta');
  expect(wishlistStore.get()).toEqual(['saree', 'lamp']);

  await vi.waitFor(() => expect(calls.length).toBe(4));
  await syncWishlist('asha');
  expect(accountSlugs).toEqual(['saree', 'lamp']);
  expect(wishlistStore.get()).toEqual(['saree', 'lamp']);
});

it('puts the heart back when the change was not saved', async () => {
  await signInAsAsha();
  await syncWishlist('asha');
  isOffline = true;
  changeWishlist('kurta');
  expect(wishlistStore.get()).toEqual(['kurta', 'lamp']);
  await vi.waitFor(() => expect(wishlistStore.get()).toEqual(['lamp']));
});

it('clears the list after signing out, but never the list of a guest', async () => {
  wishlistStore.set(['kurta']);
  clearAccountWishlist();
  expect(wishlistStore.get()).toEqual(['kurta']);

  await signInAsAsha();
  await syncWishlist('asha');
  expect(hasSignedInStore.get()).toBe(true);
  forgetSignIn();
  clearAccountWishlist();
  expect(wishlistStore.get()).toEqual([]);
  expect(wishlistOwnerStore.get()).toBe('');
});
