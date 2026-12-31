import { readTokens } from './read-tokens';
import { fontFamily } from './typography';

describe('fontFamily', () => {
  const tokens = readTokens('light');

  it('matches the font tokens in tokens.css', () => {
    expect(fontFamily.heading).toBe(tokens['--es-font-heading']);
    expect(fontFamily.body).toBe(tokens['--es-font-body']);
  });
});
