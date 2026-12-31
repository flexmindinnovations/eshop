import type { ProductCard } from '@eshop/shared-types';
import { FESTIVALS } from '../festivals/festivals';
import { addProducts, EVERYDAY_SLIDES, getHeroSlides } from './hero-slides';

function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [darker, lighter] = [luminance(first), luminance(second)].sort(
    (a, b) => a - b,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

describe('getHeroSlides', () => {
  it('shows the everyday slides without a festival', () => {
    expect(getHeroSlides(null)).toBe(EVERYDAY_SLIDES);
  });

  it('starts with the greeting', () => {
    const slides = getHeroSlides(FESTIVALS.diwali);

    expect(slides.map((slide) => slide.title)).toEqual([
      'Happy Diwali',
      'Fresh sheets for guests',
      'Handloom kurtas',
    ]);
  });

  it.each(Object.entries(FESTIVALS))(
    'has readable text and three different products for %s',
    (_, festival) => {
      const slides = getHeroSlides(festival);
      const text = festival.isDark ? '#ffffff' : '#0a0a0a';

      for (const slide of slides) {
        expect(contrast(text, slide.background)).toBeGreaterThanOrEqual(4.5);
      }
      expect(new Set(slides.map((slide) => slide.productSlug)).size).toBe(3);
    },
  );
});

describe('addProducts', () => {
  it('keeps a slide whose product is not on sale, without the product', () => {
    const products = [{ slug: 'everyday-canvas-sneakers' }] as ProductCard[];

    const slides = addProducts(EVERYDAY_SLIDES, products);

    expect(slides).toHaveLength(EVERYDAY_SLIDES.length);
    expect(slides[0].product?.slug).toBe('everyday-canvas-sneakers');
    expect(slides[1].product).toBeNull();
  });
});
