import { contrast } from '../core/contrast';
import { FESTIVALS } from './festivals';
import { getShopTheme, mix } from './shop-theme';

const TEXT = 4.5;
const CONTROL = 3;
const INK = '#0a0a0a';
const MUTED = '#525252';
const OFFER = '#b02f06';
const WHITE = '#ffffff';

it('mixes two colours', () => {
  expect(mix('#000000', '#ffffff', 0.2)).toBe('#cccccc');
});

describe.each(Object.entries(FESTIVALS))(
  'the shop during %s',
  (_, festival) => {
    const { light, dark } = getShopTheme(festival);

    it('has readable text and visible controls on every page', () => {
      const surfaces = [
        light['--es-surface'],
        light['--es-surface-sunken'],
        WHITE,
      ];
      for (const surface of surfaces) {
        for (const text of [INK, MUTED, OFFER, light['--es-link']]) {
          expect(contrast(text, surface)).toBeGreaterThanOrEqual(TEXT);
        }
        for (const control of [
          '--es-border-strong',
          '--es-primary',
          '--es-focus',
        ] as const) {
          expect(contrast(light[control], surface)).toBeGreaterThanOrEqual(
            CONTROL,
          );
        }
      }
      expect(contrast(WHITE, light['--es-primary'])).toBeGreaterThanOrEqual(
        TEXT,
      );
      expect(
        contrast(WHITE, light['--es-primary-hover']),
      ).toBeGreaterThanOrEqual(TEXT);
      expect(
        contrast(light['--es-on-primary-subtle'], light['--es-primary-subtle']),
      ).toBeGreaterThanOrEqual(TEXT);
      expect(contrast(INK, light['--es-stage-yellow'])).toBeGreaterThanOrEqual(
        TEXT,
      );
    });

    it('has readable text and visible controls in the header and footer', () => {
      const surfaces = [
        dark['--es-surface'],
        dark['--es-surface-raised'],
        dark['--es-surface-sunken'],
      ];
      for (const surface of surfaces) {
        for (const text of [
          WHITE,
          dark['--es-foreground-muted'],
          dark['--es-glass-foreground-muted'],
        ]) {
          expect(contrast(text, surface)).toBeGreaterThanOrEqual(TEXT);
        }
        for (const control of ['--es-border-strong', '--es-accent'] as const) {
          expect(contrast(dark[control], surface)).toBeGreaterThanOrEqual(
            CONTROL,
          );
        }
      }
      expect(
        contrast(WHITE, dark['--es-primary-subtle']),
      ).toBeGreaterThanOrEqual(TEXT);
      expect(contrast(INK, dark['--es-accent'])).toBeGreaterThanOrEqual(TEXT);
      expect(
        contrast(dark['--es-on-primary'], dark['--es-primary-hover']),
      ).toBeGreaterThanOrEqual(TEXT);
    });
  },
);
