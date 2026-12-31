import type { ProductCard } from '@eshop/shared-types';

export interface HeroScene {
  productSlug: string;
  colour?: string;
  /** The colour field behind the product. */
  stageClassName: string;
}

export interface HeroSceneWithProduct extends HeroScene {
  product: ProductCard;
}

/** The products the home page opens with. The first one shows at the start. */
export const HERO_SCENES: HeroScene[] = [
  {
    productSlug: 'everyday-canvas-sneakers',
    colour: 'White',
    stageClassName: 'bg-stage-orange',
  },
  {
    productSlug: 'chanderi-silk-cotton-saree',
    colour: 'Emerald',
    stageClassName: 'bg-stage-pink',
  },
  {
    productSlug: 'portable-bluetooth-speaker',
    colour: 'Teal',
    stageClassName: 'bg-stage-yellow',
  },
  {
    productSlug: 'wireless-noise-cancelling-headphones',
    colour: 'Black',
    stageClassName: 'bg-stage-blue',
  },
];

/** Leaves out scenes whose product is no longer on sale. */
export function matchScenesToProducts(
  scenes: HeroScene[],
  products: ProductCard[],
): HeroSceneWithProduct[] {
  const matched: HeroSceneWithProduct[] = [];
  for (const scene of scenes) {
    const product = products.find((item) => item.slug === scene.productSlug);
    if (product !== undefined) {
      matched.push({ ...scene, product });
    }
  }
  return matched;
}
