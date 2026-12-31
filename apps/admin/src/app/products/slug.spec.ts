import { slugFromName } from './slug';

describe('slugFromName', () => {
  it.each([
    ["Men's Oxford Shirt", 'mens-oxford-shirt'],
    ['  Café  Mug (350 ml) ', 'cafe-mug-350-ml'],
    ['चाय', ''],
  ])('turns %s into %s', (name, slug) => {
    expect(slugFromName(name)).toBe(slug);
  });
});
