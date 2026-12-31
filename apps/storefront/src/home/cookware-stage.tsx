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
      <div className="page-width grid items-center grid-cols-[minmax(0,1fr)_38%] gap-x-4 py-5 md:grid-cols-2 md:py-0">
        <div className="md:py-10">
          <h2 id="cookware-heading" className="text-5xl">
            Cookware that lasts
          </h2>
          <p className="mt-1.5 max-w-sm">
            Cast iron and triply steel for gas and induction.
          </p>
          <Button asChild className="mt-4">
            <Link href={buildProductsHref({ category: 'cookware' })}>
              Shop cookware
            </Link>
          </Button>
        </div>
        <ProductVisual
          productSlug="pre-seasoned-cast-iron-kadhai"
          isOnStage
          className="mx-auto aspect-square w-full overflow-visible md:-my-8 md:w-72"
        />
      </div>
    </section>
  );
}
