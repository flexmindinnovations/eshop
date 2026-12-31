import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { contrast } from '../core/contrast';
import { FESTIVALS } from '../festivals/festivals';
import { getShopTheme, mix } from '../festivals/shop-theme';
import { HEADER_LAYER_COUNT } from '../layout/header-layers';
import {
  DARK_SLIDE_TOKENS,
  HeaderColour,
  LIGHT_SLIDE_TOKENS,
} from './header-colour';
import { EVERYDAY_SLIDES, getHeroSlides } from './hero-slides';

const TEXT = 4.5;
const CONTROL = 3;
const WHITE = '#ffffff';

/** Everyday slides use design tokens, so look their colours up. */
function readColour(background: string): string {
  if (background.startsWith('#')) {
    return background;
  }
  const name = background.slice('var('.length, -1);
  const css = readFileSync(
    join(
      import.meta.dirname,
      '../../../../libs/ui-tokens/src/styles/tokens.css',
    ),
    'utf8',
  );
  const match = css.match(new RegExp(`${name}: (#[0-9a-f]{6});`));
  if (match === null) {
    throw new Error(`No colour for ${background}`);
  }
  return match[1];
}

afterEach(cleanup);

describe('the header on a slide', () => {
  it.each([
    ['everyday', null] as const,
    ...Object.entries(FESTIVALS).map(
      ([name, festival]) => [name, festival] as const,
    ),
  ])('has readable text and visible controls: %s', (_, festival) => {
    const slides = getHeroSlides(festival);
    expect(slides.length).toBeLessThanOrEqual(HEADER_LAYER_COUNT);

    for (const slide of slides) {
      const background = readColour(slide.background);

      if (slide.isDark) {
        if (festival === null) {
          throw new Error('A dark slide needs a festival');
        }
        expect(DARK_SLIDE_TOKENS['--es-surface-sunken']).toContain('0.28');
        const { dark } = getShopTheme(festival);
        for (const surface of [background, mix('#000000', background, 0.28)]) {
          for (const text of [WHITE, dark['--es-glass-foreground-muted']]) {
            expect(contrast(text, surface)).toBeGreaterThanOrEqual(TEXT);
          }
          expect(contrast(dark['--es-accent'], surface)).toBeGreaterThanOrEqual(
            CONTROL,
          );
        }
      } else {
        const tokens = LIGHT_SLIDE_TOKENS;
        expect(tokens['--es-surface-sunken']).toContain('0.08');
        for (const surface of [background, mix('#0a0a0a', background, 0.08)]) {
          for (const text of [
            tokens['--es-foreground'],
            tokens['--es-foreground-muted'],
            tokens['--es-glass-foreground'],
            tokens['--es-glass-foreground-muted'],
          ]) {
            expect(contrast(text, surface)).toBeGreaterThanOrEqual(TEXT);
          }
          expect(
            contrast(tokens['--es-accent'], surface),
          ).toBeGreaterThanOrEqual(CONTROL);
        }
      }
    }
  });

  it('shows the layer of the current slide', () => {
    const { container } = render(
      <HeaderColour slides={EVERYDAY_SLIDES} selectedIndex={2} />,
    );

    expect(container.textContent).toContain(
      '#site-header .header-layer:nth-child(3){opacity:1',
    );
  });
});
