import Link from 'next/link';
import { ProductVisual } from '../catalog/product-visual';
import { buildProductsHref } from '../catalog/product-filters';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { Carousel } from '../ui/carousel';

interface HeroSlide {
  key: string;
  title: string;
  text: string;
  action: string;
  href: string;
  background: string;
  products: { slug: string; colour?: string }[];
}

const SLIDES: HeroSlide[] = [
  {
    key: 'welcome',
    title: 'Good things for every day',
    text: 'Clothing, footwear, home and electronics in one place.',
    action: 'Shop all products',
    href: buildProductsHref({}),
    background: 'mesh-brand',
    products: [
      { slug: 'chanderi-silk-cotton-saree', colour: 'Emerald' },
      { slug: 'everyday-canvas-sneakers', colour: 'White' },
      { slug: 'portable-bluetooth-speaker', colour: 'Teal' },
    ],
  },
  {
    key: 'offers',
    title: 'Offers across the shop',
    text: 'Lower prices on kurtas, bedsheets, headphones and more.',
    action: 'See all offers',
    href: buildProductsHref({ onSale: true }),
    background: 'mesh-accent',
    products: [
      { slug: 'block-print-a-line-kurta', colour: 'Rust' },
      { slug: 'wireless-noise-cancelling-headphones', colour: 'Black' },
      { slug: 'cotton-percale-bedsheet-set', colour: 'Sage' },
    ],
  },
  {
    key: 'kitchen',
    title: 'Cookware that lasts',
    text: 'Cast iron and triply steel for gas and induction.',
    action: 'Shop cookware',
    href: buildProductsHref({ category: 'cookware' }),
    background: 'mesh-brand',
    products: [
      { slug: 'pre-seasoned-cast-iron-kadhai' },
      { slug: 'triply-stainless-steel-saucepan' },
      { slug: 'cast-iron-dosa-tawa' },
    ],
  },
];

export function HeroCarousel() {
  return (
    <Carousel
      label="Featured"
      hasDots
      slideClassName="basis-full"
      slides={SLIDES.map((slide) => ({
        key: slide.key,
        content: <HeroSlideContent slide={slide} />,
      }))}
    />
  );
}

function HeroSlideContent({ slide }: { slide: HeroSlide }) {
  return (
    <div
      className={cn(
        slide.background,
        'flex h-full flex-col gap-6 rounded-2xl px-6 py-8 sm:px-12 md:min-h-80 md:flex-row md:items-center md:justify-between',
      )}
    >
      <div className="max-w-md">
        <h2 className="text-5xl">{slide.title}</h2>
        <p className="mt-3 text-lg text-on-mesh-muted">{slide.text}</p>
        <Button asChild variant="onMesh" size="large" className="mt-6">
          <Link href={slide.href}>{slide.action}</Link>
        </Button>
      </div>
      <div className="grid w-full max-w-xl grid-cols-3 gap-3 sm:gap-4">
        {slide.products.map((product, index) => (
          <ProductVisual
            key={product.slug}
            productSlug={product.slug}
            colour={product.colour}
            className={cn(
              'aspect-square rounded-2xl shadow-xl',
              index === 1 && 'md:-translate-y-4',
            )}
          />
        ))}
      </div>
    </div>
  );
}
