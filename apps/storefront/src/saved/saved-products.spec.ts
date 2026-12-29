import {
  recordProductView,
  recentlyViewedStore,
  toggleWishlist,
  wishlistStore,
} from './saved-products';

afterEach(() => {
  wishlistStore.set([]);
  recentlyViewedStore.set([]);
});

it('saves a product to the wishlist and removes it again', () => {
  expect(toggleWishlist('kurta')).toBe(true);
  expect(toggleWishlist('saree')).toBe(true);
  expect(wishlistStore.get()).toEqual(['saree', 'kurta']);

  expect(toggleWishlist('kurta')).toBe(false);
  expect(wishlistStore.get()).toEqual(['saree']);
});

it('keeps the latest 12 viewed products, newest first and without repeats', () => {
  for (let number = 1; number <= 14; number += 1) {
    recordProductView(`product-${number}`);
  }
  recordProductView('product-5');

  const viewed = recentlyViewedStore.get();
  expect(viewed).toHaveLength(12);
  expect(viewed.slice(0, 2)).toEqual(['product-5', 'product-14']);
  expect(viewed.filter((slug) => slug === 'product-5')).toHaveLength(1);
});
