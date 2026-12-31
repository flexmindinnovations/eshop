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
  className,
}: ProductVisualProps) {
  if (imageUrl) {
    return (
      <div
        className={cn(
          'flex items-center justify-center overflow-hidden bg-white',
          className,
        )}
      >
        <ProductImage src={imageUrl} alt="" className="size-full" />
      </div>
    );
  }

  const drawing = drawProduct(productSlug, getSwatchColour(colour ?? 'Grey'));

  return (
    <div
      aria-hidden="true"
      className={cn(
        // Always light, also in the dark theme, as product photos would be.
        'flex items-center justify-center overflow-hidden bg-linear-to-b from-slate-50 to-slate-200/70',
        className,
      )}
    >
      {drawing === null ? (
        <Package className="size-1/3 text-slate-500" strokeWidth={1.25} />
      ) : (
        <svg viewBox="0 0 200 200" className="size-[84%]">
          {drawing}
        </svg>
      )}
    </div>
  );
}
