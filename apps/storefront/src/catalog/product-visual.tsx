import { Package } from 'lucide-react';
import { cn } from '../core/cn';
import { drawProduct } from './product-illustrations';
import { ProductImage } from './product-image';
import { getSwatchColour } from './swatch-colours';

interface ProductVisualProps {
  productSlug: string;
  /** The product's photo. Without one, a drawing stands in for it. */
  imageUrl?: string | null;
  /** The chosen colour, for products that come in several. */
  colour?: string;
  /** For a stage, which already gives the colour behind the product. */
  isOnStage?: boolean;
  className?: string;
}

/**
 * A small picture of a product. It is decorative, because the product name is always
 * next to it.
 */
export function ProductVisual({
  productSlug,
  imageUrl,
  colour,
  isOnStage = false,
  className,
}: ProductVisualProps) {
  if (imageUrl) {
    // Fills the tile, so every card looks the same. The product page shows photos whole.
    return (
      <div className={cn('overflow-hidden rounded-3xl bg-tile', className)}>
        <ProductImage
          src={imageUrl}
          alt=""
          className="size-full object-cover"
        />
      </div>
    );
  }

  const swatch = getSwatchColour(colour ?? 'Grey');
  const drawing = drawProduct(productSlug, swatch);
  // The tile takes a light tint of the product's own colour.
  const tile =
    colour === undefined || isOnStage
      ? undefined
      : `color-mix(in oklab, ${swatch} 20%, var(--es-tile))`;

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: tile }}
      className={cn(
        'flex items-center justify-center overflow-hidden',
        !isOnStage && 'bg-tile',
        className,
      )}
    >
      {drawing === null ? (
        <Package className="size-1/3 text-neutral-500" strokeWidth={1.25} />
      ) : (
        <svg
          viewBox="0 0 200 200"
          className={isOnStage ? 'size-full' : 'size-[78%]'}
        >
          {drawing}
        </svg>
      )}
    </div>
  );
}
