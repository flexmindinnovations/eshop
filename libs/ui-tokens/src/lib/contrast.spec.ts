import { readTokens, ThemeName } from './read-tokens';

interface Color {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}

const BLACK: Color = { red: 0, green: 0, blue: 0, alpha: 1 };
const WHITE: Color = { red: 255, green: 255, blue: 255, alpha: 1 };

/** WCAG 2.2 AA: 1.4.3 for body text, 1.4.11 for controls and focus rings. */
const TEXT = 4.5;
const CONTROL = 3;

function parseColor(value: string): Color {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(value);
  if (hex) {
    return {
      red: parseInt(hex[1], 16),
      green: parseInt(hex[2], 16),
      blue: parseInt(hex[3], 16),
      alpha: 1,
    };
  }

  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value);
  if (rgb) {
    return {
      red: Number(rgb[1]),
      green: Number(rgb[2]),
      blue: Number(rgb[3]),
      alpha: Number(rgb[4]),
    };
  }

  throw new Error(`Cannot read the colour "${value}"`);
}

function findColor(tokens: Record<string, string>, name: string): Color {
  const value = tokens[`--es-${name}`];
  if (value === undefined) {
    throw new Error(`--es-${name} is not in tokens.css`);
  }

  const reference = /^var\(--es-([\w-]+)\)$/.exec(value);
  if (reference) {
    return findColor(tokens, reference[1]);
  }
  return parseColor(value);
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  if (value <= 0.04045) {
    return value / 12.92;
  }
  return ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(color: Color): number {
  return (
    0.2126 * channelLuminance(color.red) +
    0.7152 * channelLuminance(color.green) +
    0.0722 * channelLuminance(color.blue)
  );
}

function contrast(first: Color, second: Color): number {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

/** The colour seen when a see-through colour sits on a solid one. */
function placeOver(top: Color, bottom: Color): Color {
  return {
    red: top.red * top.alpha + bottom.red * (1 - top.alpha),
    green: top.green * top.alpha + bottom.green * (1 - top.alpha),
    blue: top.blue * top.alpha + bottom.blue * (1 - top.alpha),
    alpha: 1,
  };
}

/**
 * The darkest and lightest colours a gradient could blend to anywhere. Every
 * point of the gradient lies between these two, so passing on both is enough.
 */
function gradientLimits(colors: Color[]): Color[] {
  const reds = colors.map((color) => color.red);
  const greens = colors.map((color) => color.green);
  const blues = colors.map((color) => color.blue);
  return [
    {
      red: Math.min(...reds),
      green: Math.min(...greens),
      blue: Math.min(...blues),
      alpha: 1,
    },
    {
      red: Math.max(...reds),
      green: Math.max(...greens),
      blue: Math.max(...blues),
      alpha: 1,
    },
  ];
}

const SURFACES = ['surface', 'surface-raised', 'surface-sunken'];
const THEMES: ThemeName[] = ['light', 'dark'];

describe.each(THEMES)('%s theme contrast', (theme) => {
  const tokens = readTokens(theme);
  const color = (name: string) => findColor(tokens, name);
  const meshLimits = (mesh: string) =>
    gradientLimits([
      color(`${mesh}-base`),
      color(`${mesh}-1`),
      color(`${mesh}-2`),
      color(`${mesh}-3`),
    ]);

  const textOnSurfaces = [
    'foreground',
    'foreground-muted',
    'link',
    'success',
    'warning',
    'info',
    'danger',
  ];

  it.each(textOnSurfaces)('%s text is readable on every surface', (text) => {
    for (const surface of SURFACES) {
      expect(contrast(color(text), color(surface))).toBeGreaterThanOrEqual(
        TEXT,
      );
    }
  });

  it.each([
    ['on-primary', 'primary'],
    ['on-primary', 'primary-hover'],
    ['on-primary-subtle', 'primary-subtle'],
    ['on-accent', 'accent'],
    ['on-accent', 'accent-hover'],
    ['on-accent-subtle', 'accent-subtle'],
    ['on-danger', 'danger'],
    ['on-danger', 'danger-hover'],
    ['success', 'success-subtle'],
    ['warning', 'warning-subtle'],
    ['info', 'info-subtle'],
    ['danger', 'danger-subtle'],
  ])('%s text is readable on %s', (text, background) => {
    expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(
      TEXT,
    );
  });

  it.each(['border-strong', 'primary', 'accent', 'danger', 'focus'])(
    '%s stands out from every surface',
    (control) => {
      for (const surface of SURFACES) {
        expect(contrast(color(control), color(surface))).toBeGreaterThanOrEqual(
          CONTROL,
        );
      }
    },
  );

  // Between them the ring and its gap cover any background, even a photo.
  it('has a focus ring that stands out from its own gap', () => {
    expect(contrast(color('focus'), color('focus-gap'))).toBeGreaterThanOrEqual(
      CONTROL,
    );
  });

  it.each(['foreground', 'foreground-muted', 'link'])(
    '%s text is readable anywhere on the soft mesh',
    (text) => {
      for (const limit of meshLimits('mesh-soft')) {
        expect(contrast(color(text), limit)).toBeGreaterThanOrEqual(TEXT);
      }
    },
  );

  it.each([
    ['on-mesh', 'mesh-brand'],
    ['on-mesh-muted', 'mesh-brand'],
    ['on-mesh', 'mesh-accent'],
    ['on-mesh-muted', 'mesh-accent'],
  ])('%s text is readable anywhere on %s', (text, mesh) => {
    for (const limit of meshLimits(mesh)) {
      expect(contrast(color(text), limit)).toBeGreaterThanOrEqual(TEXT);
    }
  });

  // Black and white are the hardest things that can be behind the glass.
  it.each([
    ['glass-foreground', TEXT],
    ['glass-foreground-muted', TEXT],
    ['glass-link', TEXT],
    ['glass-border-strong', CONTROL],
  ])('%s is visible on glass over any backdrop', (name, minimum) => {
    for (const glass of ['glass-surface', 'glass-surface-strong']) {
      for (const backdrop of [BLACK, WHITE]) {
        const background = placeOver(color(glass), backdrop);
        expect(contrast(color(name), background)).toBeGreaterThanOrEqual(
          minimum,
        );
      }
    }
  });
});
