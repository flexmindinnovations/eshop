import { ProductVisual } from './product-visual';

interface Example {
  productSlug: string;
  colour?: string;
}

/** The product that stands for each category in menus and tiles. */
const EXAMPLES: Record<string, Example> = {
  clothing: { productSlug: 'linen-blend-casual-shirt', colour: 'Sky Blue' },
  'mens-clothing': { productSlug: 'handloom-cotton-kurta', colour: 'Indigo' },
  'womens-clothing': {
    productSlug: 'block-print-a-line-kurta',
    colour: 'Rust',
  },
  footwear: { productSlug: 'everyday-canvas-sneakers', colour: 'White' },
  'casual-shoes': { productSlug: 'everyday-canvas-sneakers', colour: 'White' },
  sandals: { productSlug: 'leather-kolhapuri-sandals', colour: 'Tan' },
  'home-kitchen': { productSlug: 'triply-stainless-steel-saucepan' },
  cookware: { productSlug: 'triply-stainless-steel-saucepan' },
  bedding: { productSlug: 'jaipuri-reversible-cotton-quilt', colour: 'Blue' },
  electronics: {
    productSlug: 'wireless-noise-cancelling-headphones',
    colour: 'Black',
  },
  audio: {
    productSlug: 'wireless-noise-cancelling-headphones',
    colour: 'Black',
  },
  accessories: { productSlug: '65w-gan-wall-charger' },
};

interface CategoryVisualProps {
  categorySlug: string;
  className?: string;
}

export function CategoryVisual({
  categorySlug,
  className,
}: CategoryVisualProps) {
  const example = EXAMPLES[categorySlug];
  return (
    <ProductVisual
      productSlug={example?.productSlug ?? ''}
      colour={example?.colour}
      className={className}
    />
  );
}
