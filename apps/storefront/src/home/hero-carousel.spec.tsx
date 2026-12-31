import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ProductCard } from '@eshop/shared-types';
import { FESTIVALS } from '../festivals/festivals';
import { HeroCarousel } from './hero-carousel';
import { getHeroSlides } from './hero-slides';

const SLIDES = getHeroSlides(FESTIVALS.holi);

async function renderCarousel(products: Promise<ProductCard[]>) {
  await act(async () => {
    render(<HeroCarousel slides={SLIDES} products={products} coloursHeader />);
  });
}

beforeEach(() => {
  // jsdom has neither of these, and Embla needs both.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  class FakeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal('ResizeObserver', FakeObserver);
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('HeroCarousel', () => {
  it('shows its words first and the products when they arrive', async () => {
    const product = {
      slug: SLIDES[0].productSlug,
      name: 'Loaded product',
      price_paise: 129900,
      has_price_range: false,
      image_url: null,
    } as ProductCard;
    let finishLoading: (products: ProductCard[]) => void = () => undefined;
    const products = new Promise<ProductCard[]>((resolve) => {
      finishLoading = resolve;
    });

    await renderCarousel(products);
    expect(screen.getByText('Happy Holi')).toBeTruthy();
    expect(screen.queryByText('Loaded product')).toBeNull();

    // The other slides have no product here, as when one is no longer on sale.
    await act(async () => finishLoading([product]));
    expect(screen.getByText('Loaded product')).toBeTruthy();
    expect(screen.getByText(SLIDES[1].title)).toBeTruthy();
  });

  it('can be stopped and started', async () => {
    await renderCarousel(Promise.resolve([]));
    expect(screen.getByText('Happy Holi')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Stop the slides' }));
    expect(
      screen.getByRole('button', { name: 'Play the slides' }),
    ).toBeTruthy();
  });

  it('stops when the shopper picks a slide', async () => {
    await renderCarousel(Promise.resolve([]));

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(
      screen.getByRole('button', { name: 'Play the slides' }),
    ).toBeTruthy();
  });
});
