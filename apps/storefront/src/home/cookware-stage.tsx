import { buildProductsHref } from '../catalog/product-filters';
import { ProductVisual } from '../catalog/product-visual';
import { Button } from '../ui/button';
import { Link } from '../ui/link';

/** A full-width colour field for one category, to break up the rows of products. */
export function CookwareStage() {
  return (
    <section
      aria-labelledby="cookware-heading"
      className="overflow-hidden bg-stage-yellow text-on-stage"
    >
      <div className="page-width grid items-center gap-x-8 pt-12 md:grid-cols-2 md:py-0">
        <div className="md:py-24">
          <h2 id="cookware-heading" className="text-5xl">
            Cookware that lasts
          </h2>
          <p className="mt-5 max-w-sm text-lg">
            Cast iron and triply steel for gas and induction.
          </p>
          <Button asChild size="large" className="mt-8">
            <Link href={buildProductsHref({ category: 'cookware' })}>
              Shop cookware
            </Link>
          </Button>
        </div>
        <ProductVisual
          productSlug="pre-seasoned-cast-iron-kadhai"
          isOnStage
          className="aspect-square w-full overflow-visible max-md:-my-6 md:-my-24 md:scale-115"
        />
      </div>
    </section>
  );
}
