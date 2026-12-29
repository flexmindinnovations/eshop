import { CategoryIcon } from './category-icon';
import { getSwatchColour } from './swatch-colours';

interface ProductVisualProps {
  categorySlug: string;
  /** Tints the panel, so choosing a swatch changes the picture. */
  colour?: string;
  className?: string;
}

/**
 * Stands in for the product photo until the API has images. It is decorative,
 * because the product name is always next to it.
 */
export function ProductVisual({
  categorySlug,
  colour,
  className = '',
}: ProductVisualProps) {
  const tint =
    colour === undefined ? 'var(--es-brand-300)' : getSwatchColour(colour);

  return (
    <div
      aria-hidden="true"
      className={`mesh-soft relative flex items-center justify-center overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 105%, ${tint}, transparent 70%)`,
        }}
      />
      <div className="glass-flat relative flex aspect-square w-2/5 min-w-10 items-center justify-center rounded-[28%]">
        <CategoryIcon
          categorySlug={categorySlug}
          strokeWidth={1.25}
          className="size-1/2"
        />
      </div>
    </div>
  );
}
