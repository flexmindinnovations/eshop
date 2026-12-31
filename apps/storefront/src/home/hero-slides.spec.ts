import type { ProductCard } from '@eshop/shared-types';
import { contrast } from '../core/contrast';
import { FESTIVALS } from '../festivals/festivals';
import { addProducts, EVERYDAY_SLIDES, getHeroSlides } from './hero-slides';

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
