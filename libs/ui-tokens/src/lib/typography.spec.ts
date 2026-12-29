import { fontFamily } from './typography';

describe('fontFamily', () => {
  it('falls back to a system font in every stack', () => {
    for (const stack of Object.values(fontFamily)) {
      expect(stack).toContain('system-ui, sans-serif');
    }
  });
});
