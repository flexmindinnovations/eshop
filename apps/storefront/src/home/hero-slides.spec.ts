import { contrast } from '../core/contrast';
import { FESTIVALS } from '../festivals/festivals';
import { EVERYDAY_SLIDES, getHeroSlides } from './hero-slides';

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
