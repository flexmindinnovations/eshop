import type { FestivalTheme } from './festivals';
import { getShopTheme, type Tokens } from './shop-theme';

function writeRule(selector: string, tokens: Tokens): string {
  const lines = Object.entries(tokens).map(
    ([name, value]) => `${name}:${value}`,
  );
  return `${selector}{${lines.join(';')}}`;
}

/** Gives the whole shop the colours of the festival. It is in the server's HTML, so nothing flashes. */
export function FestivalStyle({ festival }: { festival: FestivalTheme }) {
  const { light, dark } = getShopTheme(festival);
  // "html" makes these rules win over the normal ones in ui-tokens, in any order.
  const css =
    writeRule('html:root', light) + writeRule("html [data-theme='dark']", dark);

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
