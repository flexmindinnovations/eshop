import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { useSavedProducts } from './use-saved-products';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useSavedProducts', () => {
  it('shows the products at once when their page opens again', async () => {
    const card = { slug: 'handloom-cotton-kurta', name: 'Kurta' };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json([card])),
    );

    const first = renderHook(() => useSavedProducts([card.slug]));
    expect(first.result.current.status).toBe('loading');
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    first.unmount();

    const second = renderHook(() => useSavedProducts([card.slug]));
    expect(second.result.current.status).toBe('ready');
    expect(second.result.current.products).toEqual([card]);
    // Prices and stock are still asked for again.
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });
});
