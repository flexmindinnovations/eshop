import type { ProductCard } from '@eshop/shared-types';
import { HERO_SCENES, matchScenesToProducts } from './hero-scenes';

describe('matchScenesToProducts', () => {
  it('keeps the order of the scenes and leaves out products not on sale', () => {
    const products = [
      { slug: 'portable-bluetooth-speaker' },
      { slug: 'everyday-canvas-sneakers' },
    ] as ProductCard[];

    const scenes = matchScenesToProducts(HERO_SCENES, products);

    expect(scenes.map((scene) => scene.product.slug)).toEqual([
      'everyday-canvas-sneakers',
      'portable-bluetooth-speaker',
    ]);
  });
});
