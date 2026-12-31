import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FESTIVALS } from '../festivals/festivals';
import { HeroCarousel } from './hero-carousel';
import { addProducts, getHeroSlides } from './hero-slides';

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
  it('can be stopped and started', () => {
    render(
      <HeroCarousel slides={addProducts(getHeroSlides(FESTIVALS.holi), [])} />,
    );
    expect(screen.getByText('Happy Holi')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Stop the slides' }));
    expect(
      screen.getByRole('button', { name: 'Play the slides' }),
    ).toBeTruthy();
  });

  it('stops when the shopper picks a slide', () => {
    render(
      <HeroCarousel slides={addProducts(getHeroSlides(FESTIVALS.holi), [])} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(
      screen.getByRole('button', { name: 'Play the slides' }),
    ).toBeTruthy();
  });
});
