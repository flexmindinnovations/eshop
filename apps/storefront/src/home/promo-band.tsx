import { useId } from 'react';
import type { PromoBandSection, StageColour } from '@eshop/shared-types';
import { fetchProductsBySlug } from '../catalog/api';
import { buildProductsHref } from '../catalog/product-filters';
import { ProductVisual } from '../catalog/product-visual';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { Link } from '../ui/link';

// All of them carry the dark text of a stage. A festival replaces orange and yellow.
const COLOUR_CLASSES: Record<StageColour, string> = {
  orange: 'bg-stage-orange',
  pink: 'bg-stage-pink',
  yellow: 'bg-stage-yellow',
  blue: 'bg-stage-blue',
};

/** The picture of the band's product, or null when it has none or is no longer on sale. */
export async function loadPromoPicture(
  section: PromoBandSection,
): Promise<PromoPicture | null> {
  if (section.product_slug === null) {
    return null;
  }
  try {
    const [product] = await fetchProductsBySlug([section.product_slug]);
    return product === undefined
      ? null
      : {
          productSlug: product.slug,
          imageUrl: product.image_url,
          colour: product.colours[0],
        };
  } catch (error) {
    // The band also works without its picture.
    console.error('Could not load the product of a promotion', error);
    return null;
  }
}

export interface PromoPicture {
  productSlug: string;
  imageUrl: string | null;
  /** Undefined when the product has no colours. */
  colour: string | undefined;
}

interface PromoBandProps {
  section: PromoBandSection;
  picture: PromoPicture | null;
}

/** A full-width colour field for one promotion, to break up the rows of products. */
export function PromoBand({ section, picture }: PromoBandProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'overflow-hidden text-on-stage',
        COLOUR_CLASSES[section.colour],
      )}
    >
      <div
        className={cn(
          'page-width grid items-center gap-x-4 py-5 md:py-0',
          section.product_slug !== null &&
            'grid-cols-[minmax(0,1fr)_38%] md:grid-cols-2',
        )}
      >
        <div className="md:py-10">
          <h2 id={headingId} className="text-5xl text-balance">
            {section.title}
          </h2>
          {section.text !== '' && (
            <p className="mt-1.5 max-w-sm">{section.text}</p>
          )}
          <Button asChild className="mt-4">
            <Link href={buildProductsHref({ category: section.category_slug })}>
              {section.button_label}
            </Link>
          </Button>
        </div>
        {picture !== null && (
          <ProductVisual
            productSlug={picture.productSlug}
            imageUrl={picture.imageUrl}
            colour={picture.colour}
            isOnStage
            className={cn(
              'mx-auto aspect-square w-full md:w-72',
              // A drawing reaches over the edges of the band. A photo has edges of its own.
              picture.imageUrl === null
                ? 'overflow-visible md:-my-8'
                : 'md:my-5',
            )}
          />
        )}
      </div>
    </section>
  );
}
