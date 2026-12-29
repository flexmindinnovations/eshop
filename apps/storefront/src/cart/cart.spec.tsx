import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { CartVariant } from '@eshop/shared-types';
import { CartButton } from './cart-button';
import { CartDrawer } from './cart-drawer';
import { CartProvider } from './cart-provider';
import { buildCartRows, getSubtotalPaise } from './cart-rows';
import {
  addCartLine,
  getCartLines,
  removeCartLine,
  setCartQuantity,
} from './cart-storage';

const kurta: CartVariant = {
  id: 'kurta',
  sku: 'KURTA',
  options: { Colour: 'Indigo', Size: 'M' },
  price_paise: 129900,
  compare_at_price_paise: null,
  available_quantity: 4,
  product_slug: 'handloom-cotton-kurta',
  product_name: 'Handloom Cotton Kurta',
  brand: 'Tarini Weaves',
  category_slug: 'mens-clothing',
};
const soldOutShirt: CartVariant = {
  ...kurta,
  id: 'shirt',
  product_name: 'Shirt',
  available_quantity: 0,
};

function clearCart() {
  for (const line of getCartLines()) {
    removeCartLine(line.variantId);
  }
}

beforeAll(() => {
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
});

afterEach(() => {
  cleanup();
  clearCart();
  vi.unstubAllGlobals();
});

describe('cart storage', () => {
  it('adds up the same variant, but not past the maximum', () => {
    addCartLine('kurta', 2, 4);
    addCartLine('kurta', 3, 4);

    expect(getCartLines()).toEqual([{ variantId: 'kurta', quantity: 4 }]);
    expect(JSON.parse(localStorage.getItem('eshop.cart.v1') ?? '')).toEqual(
      getCartLines(),
    );
  });

  it('picks up changes from another tab and ignores damaged data', () => {
    render(
      <CartProvider>
        <CartButton />
      </CartProvider>,
    );
    localStorage.setItem(
      'eshop.cart.v1',
      JSON.stringify([{ variantId: 'kurta', quantity: 3 }, { quantity: -1 }]),
    );
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'eshop.cart.v1' }),
      );
    });

    expect(
      screen.getByRole('button', { name: 'Open cart, 3 items' }),
    ).toBeTruthy();
  });

  it('changes and removes a line', () => {
    addCartLine('kurta', 1, 4);
    setCartQuantity('kurta', 3);
    expect(getCartLines()[0].quantity).toBe(3);

    removeCartLine('kurta');
    expect(getCartLines()).toEqual([]);
  });
});

describe('cart rows', () => {
  it('lowers quantities to the stock and leaves sold out items out of the total', () => {
    const rows = buildCartRows(
      [
        { variantId: 'kurta', quantity: 9 },
        { variantId: 'shirt', quantity: 1 },
        { variantId: 'gone', quantity: 1 },
      ],
      [kurta, soldOutShirt],
      true,
    );

    expect(rows.map((row) => row.status)).toEqual([
      'ready',
      'sold_out',
      'unavailable',
    ]);
    expect(rows[0]).toMatchObject({ quantity: 4, wasLowered: true });
    expect(getSubtotalPaise(rows)).toBe(4 * 129900);
  });

  it('waits for the API before calling an item unavailable', () => {
    const rows = buildCartRows(
      [{ variantId: 'kurta', quantity: 1 }],
      [],
      false,
    );

    expect(rows[0].status).toBe('loading');
  });
});

describe('CartDrawer', () => {
  function openDrawer() {
    render(
      <CartProvider>
        <CartButton />
        <CartDrawer />
      </CartProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Open cart/ }));
  }

  it('shows current prices, updates the subtotal and moves focus after a removal', async () => {
    const fetchMock = vi.fn(async () => Response.json([kurta]));
    vi.stubGlobal('fetch', fetchMock);
    addCartLine('kurta', 1, 4);
    openDrawer();

    expect(
      await screen.findByRole('link', { name: 'Handloom Cotton Kurta' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getAllByText('₹2,598.00')).toHaveLength(2);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Handloom Cotton Kurta from cart',
      }),
    );
    expect(screen.getByText('Your cart is empty.')).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: 'Your cart' }),
    );
  });

  it('does not scroll to the title, which would skip the slide-in', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json([])),
    );
    const focus = vi.spyOn(HTMLHeadingElement.prototype, 'focus');
    openDrawer();

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('offers a retry when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(Response.json([kurta]));
    vi.stubGlobal('fetch', fetchMock);
    addCartLine('kurta', 1, 4);
    openDrawer();

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('link', { name: 'Handloom Cotton Kurta' }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
