import { getAvailableHeight } from './use-fit-window';

describe('getAvailableHeight', () => {
  it('ends a little above the bottom of the window', () => {
    expect(getAvailableHeight(220, 760)).toBe(524);
    expect(getAvailableHeight(112, 760)).toBe(632);
  });

  it('stays usable in a very low window', () => {
    expect(getAvailableHeight(220, 300)).toBe(160);
  });
});
