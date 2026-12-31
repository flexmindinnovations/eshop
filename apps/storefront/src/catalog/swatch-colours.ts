// The API sends colour names. These are the shades to draw for them. They describe
// products, so they are not design tokens and do not change with the theme.
const SWATCH_COLOURS: Record<string, string> = {
  Black: '#1c1c1e',
  Blue: '#2f5fb3',
  Charcoal: '#3c4148',
  Emerald: '#0b7a55',
  Grey: '#8b9099',
  Indigo: '#33407f',
  Ivory: '#f6f0de',
  Khaki: '#b9a57c',
  Maroon: '#6f1d2b',
  Navy: '#1d2a4d',
  Olive: '#66703a',
  Rust: '#b0502b',
  Sage: '#a3b295',
  Sand: '#d9c7a6',
  Silver: '#c5c9ce',
  'Sky Blue': '#8fc4e8',
  'Space Grey': '#565a61',
  Tan: '#b98656',
  Teal: '#14787f',
  White: '#ffffff',
};

const UNKNOWN_COLOUR = '#94a3b8';

export function getSwatchColour(name: string): string {
  return SWATCH_COLOURS[name] ?? UNKNOWN_COLOUR;
}
