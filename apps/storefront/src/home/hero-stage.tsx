'use client';

import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { ProductPrice } from '../catalog/product-price';
import { buildProductsHref } from '../catalog/product-filters';
import { ProductVisual } from '../catalog/product-visual';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import type { HeroSceneWithProduct } from './hero-scenes';

/**
 * The opening of the home page: one product on a full-width colour field. Choosing
 * another product changes the colour. It never changes by itself.
 *
 * Every scene is on the page from the start, so a change only fades and moves layers.
 */
export function HeroStage({ scenes }: { scenes: HeroSceneWithProduct[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = scenes.at(selectedIndex);

  return (
    <section
      aria-label="Featured"
      className="relative overflow-hidden bg-stage-orange text-on-stage"
    >
      {scenes.map((scene, index) => (
        <div
          key={scene.productSlug}
          aria-hidden="true"
          className={cn(
            'absolute inset-0 transition-opacity duration-500',
            scene.stageClassName,
            index === selectedIndex ? 'opacity-100' : 'opacity-0',
          )}
        />
      ))}

      <div className="page-width relative grid grid-cols-[minmax(0,1fr)_38%] items-center gap-x-3 gap-y-3 py-5 md:min-h-80 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:grid-rows-[1fr_auto] md:gap-x-8 md:py-6">
        <div className="self-center">
          <h1 className="text-6xl">Good things for every day</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button asChild size="large">
              <Link href="/products">Shop all products</Link>
            </Button>
            <Button
              asChild
              variant="link"
              className="text-on-stage decoration-current max-md:px-0"
            >
              <Link href={buildProductsHref({ onSale: true })}>See offers</Link>
            </Button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative mx-auto aspect-square w-full md:row-span-2 md:max-w-72 md:self-center"
        >
          {scenes.map((scene, index) => (
            <ProductVisual
              key={scene.productSlug}
              productSlug={scene.productSlug}
              imageUrl={scene.product.image_url}
              colour={scene.colour}
              isOnStage
              className={cn(
                'absolute inset-0 transition-[opacity,translate,scale,rotate] duration-500 ease-standard',
                index === selectedIndex
                  ? 'opacity-100'
                  : 'translate-y-10 scale-90 rotate-6 opacity-0',
              )}
            />
          ))}
        </div>

        {selected !== undefined && (
          <div className="flex flex-wrap items-center col-span-full gap-x-4 gap-y-2 self-end md:col-span-1">
            <div
              role="group"
              aria-label="Featured products"
              className="flex gap-2"
            >
              {scenes.map((scene, index) => (
                <button
                  key={scene.productSlug}
                  type="button"
                  aria-label={`Show ${scene.product.name}`}
                  aria-pressed={index === selectedIndex}
                  className="size-11 cursor-pointer overflow-hidden rounded-full border-2 border-transparent bg-white/50 transition-colors hover:bg-white/80 aria-pressed:border-on-stage aria-pressed:bg-white/80"
                  onClick={() => setSelectedIndex(index)}
                >
                  <ProductVisual
                    productSlug={scene.productSlug}
                    imageUrl={scene.product.image_url}
                    colour={scene.colour}
                    isOnStage
                    className="size-full"
                  />
                </button>
              ))}
            </div>
            <Link
              href={`/products/${selected.product.slug}`}
              className="group flex min-h-11 items-center gap-3 rounded-lg"
            >
              <span>
                <span className="block font-medium group-hover:underline">
                  {selected.product.name}
                </span>
                <ProductPrice
                  pricePaise={selected.product.price_paise}
                  compareAtPricePaise={null}
                  isLowest={selected.product.has_price_range}
                />
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-5 transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
