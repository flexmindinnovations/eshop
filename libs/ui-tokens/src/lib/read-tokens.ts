import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

export type ThemeName = 'light' | 'dark';

/** Reads tokens.css for the tests and returns every token of one theme. */
export function readTokens(theme: ThemeName): Record<string, string> {
  const file = join(import.meta.dirname, '../styles/tokens.css');
  const stylesheet = postcss.parse(readFileSync(file, 'utf8'));

  const themeSelectors = [':root', '[data-theme]', `[data-theme='${theme}']`];
  const tokens: Record<string, string> = {};

  for (const node of stylesheet.nodes) {
    // Only top-level rules count. Media queries hold the reduced-motion values.
    if (node.type !== 'rule') {
      continue;
    }

    const appliesToTheme = node.selectors.some((selector) =>
      themeSelectors.includes(selector),
    );
    if (!appliesToTheme) {
      continue;
    }

    node.walkDecls(/^--es-/, (declaration) => {
      tokens[declaration.prop] = declaration.value;
    });
  }

  return tokens;
}
