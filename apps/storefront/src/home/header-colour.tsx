import { HEADER_ID, HEADER_LAYER_CLASS } from '../layout/header-layers';
import type { HeroSlide } from './hero-slides';

/** Values for text, controls and panels inside the header. */
export type HeaderTokens = Record<`--es-${string}`, string>;

/**
 * Text and controls that stay readable on a slide's colour. They are the same for every
 * slide of a festival, so only the background moves when the slide changes.
 */
export const LIGHT_SLIDE_TOKENS = {
  '--es-surface-raised': '#ffffff',
  // See-through, so that the search box takes a deeper shade of any colour behind it.
  '--es-surface-sunken': 'rgb(10 10 10 / 0.08)',
  '--es-border': '#e5e5e5',
  '--es-focus': '#0a0a0a',
  '--es-focus-gap': '#ffffff',
  '--es-accent': '#0a0a0a',
  '--es-on-accent': '#ffffff',
  // Both sets: on a festival the header's dark theme sets the first one directly.
  '--es-foreground': '#0a0a0a',
  '--es-foreground-muted': '#262626',
  '--es-link': '#0a0a0a',
  '--es-border-strong': '#404040',
  '--es-glass-foreground': '#0a0a0a',
  '--es-glass-foreground-muted': '#262626',
  '--es-glass-link': '#0a0a0a',
  '--es-glass-border-strong': '#404040',
} satisfies HeaderTokens;

/** Dark slides only come with a festival, which already gives the header light text. */
export const DARK_SLIDE_TOKENS = {
  '--es-surface-sunken': 'rgb(0 0 0 / 0.28)',
} satisfies HeaderTokens;

function writeTokens(tokens: HeaderTokens): string {
  return Object.entries(tokens)
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
}

interface HeaderColourProps {
  slides: Pick<HeroSlide, 'background' | 'isDark'>[];
  selectedIndex: number;
}

/**
 * Gives the header the colour of the current slide while the banner is on the page. As a
 * style element it is in the server's HTML, so nothing flashes, and it takes its colours
 * away with it when the shopper leaves the home page.
 *
 * Each slide has its own layer behind the header's content. The next one fades in on top,
 * and the last one goes when it is covered. Only opacity moves.
 */
export function HeaderColour({ slides, selectedIndex }: HeaderColourProps) {
  const { isDark } = slides[selectedIndex];
  const layer = `#${HEADER_ID} .${HEADER_LAYER_CLASS}`;
  const rules = [
    `#${HEADER_ID}{${writeTokens(isDark ? DARK_SLIDE_TOKENS : LIGHT_SLIDE_TOKENS)};` +
      `color-scheme:${isDark ? 'dark' : 'light'};` +
      `background-color:${slides[0].background};border-bottom-width:0!important}`,
    `${layer}{transition:opacity 0s var(--es-duration-slow)}`,
    ...slides.map(
      (slide, index) =>
        `${layer}:nth-child(${index + 1}){background-color:${slide.background}}`,
    ),
    `${layer}:nth-child(${selectedIndex + 1}){opacity:1;z-index:1;` +
      `transition:opacity var(--es-duration-slow) ease-out}`,
  ];

  return <style dangerouslySetInnerHTML={{ __html: rules.join('') }} />;
}
