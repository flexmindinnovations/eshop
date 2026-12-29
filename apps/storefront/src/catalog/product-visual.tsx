import { Package } from 'lucide-react';
import { cn } from '../core/cn';
import { drawProduct } from './product-illustrations';
import { getSwatchColour } from './swatch-colours';

interface ProductVisualProps {
  productSlug: string;
  /** The chosen colour, for products that come in several. */
  colour?: string;
  className?: string;
}

/**
 * Stands in for the product photo until the API has images. It is decorative, because
 * the product name is always next to it.
 */
export function ProductVisual({
  productSlug,
  colour,
  className,
}: ProductVisualProps) {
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
