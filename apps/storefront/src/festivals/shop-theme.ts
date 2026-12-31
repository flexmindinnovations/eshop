import type { FestivalTheme } from './festivals';

export type Tokens = Record<`--es-${string}`, string>;

const WHITE = '#ffffff';
const BLACK = '#000000';

/** Mixes two colours. A share of 0.1 gives 10% of the first and 90% of the second. */
export function mix(first: string, second: string, share: number): string {
  const channels = [1, 3, 5].map((start) => {
    const a = parseInt(first.slice(start, start + 2), 16);
    const b = parseInt(second.slice(start, start + 2), 16);
    return Math.round(a * share + b * (1 - share))
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/**
 * The colours of the whole shop during a festival. They take the place of the normal
 * design tokens, so every page and control follows without knowing about festivals.
 * Status colours, savings and body text keep their normal colours.
 */
export function getShopTheme({
  brand,
  highlight,
}: Pick<FestivalTheme, 'brand' | 'highlight'>): {
  light: Tokens;
  dark: Tokens;
} {
  const deepest = mix(brand, BLACK, 0.72);

  return {
    light: {
      '--es-surface': mix(brand, WHITE, 0.03),
      '--es-surface-sunken': mix(brand, WHITE, 0.08),
      '--es-tile': mix(brand, WHITE, 0.07),
      '--es-border': mix(brand, WHITE, 0.18),
      '--es-border-strong': mix(brand, WHITE, 0.7),
      '--es-link': brand,
      '--es-primary': brand,
      '--es-primary-hover': mix(brand, WHITE, 0.84),
      '--es-primary-subtle': mix(brand, WHITE, 0.12),
      '--es-on-primary-subtle': brand,
      '--es-focus': brand,
      '--es-stage-orange': highlight,
      '--es-stage-yellow': highlight,
    },
    // The header and the footer.
    dark: {
      '--es-surface': brand,
      '--es-surface-raised': mix(brand, WHITE, 0.92),
      '--es-surface-sunken': deepest,
      '--es-foreground-muted': mix(WHITE, brand, 0.8),
      '--es-border': mix(brand, WHITE, 0.78),
      '--es-border-strong': mix(WHITE, brand, 0.65),
      '--es-primary': WHITE,
      '--es-primary-hover': mix(brand, WHITE, 0.15),
      '--es-on-primary': brand,
      '--es-primary-subtle': mix(brand, WHITE, 0.84),
      '--es-accent': highlight,
      '--es-accent-hover': mix(highlight, WHITE, 0.8),
      '--es-focus-gap': deepest,
      '--es-glass-surface-strong': brand,
      '--es-glass-surface-opaque': brand,
      '--es-glass-foreground-muted': mix(WHITE, brand, 0.85),
      '--es-glass-border-strong': mix(WHITE, brand, 0.65),
    },
  };
}
