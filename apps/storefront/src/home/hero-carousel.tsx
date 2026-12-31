'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import {
  Suspense,
  use,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
} from 'react';
import type { ProductCard } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { ProductVisual } from '../catalog/product-visual';
import { cn } from '../core/cn';
import { FestivalArt, isHanging } from '../festivals/festival-art';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { Skeleton } from '../ui/skeleton';
import { HeaderColour } from './header-colour';
import type { HeroSlide } from './hero-slides';
import { HERO_HEIGHT_CLASS } from './home-layout';

interface HeroCarouselProps {
  slides: HeroSlide[];
  /**
   * Still loading when the banner shows. The words of the slides are already there, and each
   * picture follows. A product that is missing here is not on sale, so its slide has none.
   */
  products: Promise<ProductCard[]>;
  /** Gives the header the colour of the slide. Only looks right directly below the header. */
  coloursHeader: boolean;
}

/**
 * The banner that opens the home page. It moves on by itself until the shopper uses it,
 * and waits while the mouse is over it or it is off the screen. It stays still for people who ask their system
 * for less movement.
 */
export function HeroCarousel({
  slides,
  products,
  coloursHeader,
}: HeroCarouselProps) {
  const [viewportRef, embla] = useEmblaCarousel({
    loop: true,
    duration: 30,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const [isOnScreen, setIsOnScreen] = useState(true);

  useEffect(() => {
    if (sectionRef.current === null) {
      return;
    }
    // Otherwise the header would keep changing colour while the shopper reads further down.
    const observer = new IntersectionObserver(
      ([entry]) => setIsOnScreen(entry.isIntersecting),
      // The part under the sticky header does not count.
      { rootMargin: '-112px 0px 0px 0px' },
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (embla === undefined) {
      return;
    }
    const carousel = embla;
    function handleSelect() {
      setSelectedIndex(carousel.selectedScrollSnap());
    }
    function stopPlaying() {
      setIsPlaying(false);
    }
    carousel.on('select', handleSelect);
    carousel.on('pointerDown', stopPlaying);
    return () => {
      carousel.off('select', handleSelect);
      carousel.off('pointerDown', stopPlaying);
    };
  }, [embla]);

  function handleFocus(event: FocusEvent<HTMLElement>) {
    // Only for the keyboard. A click on the pause button must not count as focus first.
    if (event.target.matches(':focus-visible')) {
      setIsPlaying(false);
    }
  }

  function showSlide(index: number) {
    setIsPlaying(false);
    embla?.scrollTo(index);
  }

  function showPrevious() {
    setIsPlaying(false);
    embla?.scrollPrev();
  }

  function showNext() {
    setIsPlaying(false);
    embla?.scrollNext();
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured"
      className="group/hero relative"
      onFocus={handleFocus}
    >
      {coloursHeader && (
        <HeaderColour slides={slides} selectedIndex={selectedIndex} />
      )}
      {/* First in the page order, so the keyboard reaches the pause button before the slides. */}
      <div className="page-width pointer-events-none absolute inset-x-0 bottom-3 z-10 flex md:bottom-4 md:justify-end">
        <div className="pointer-events-auto flex items-center rounded-full bg-white/90 text-on-stage motion-reduce:pl-2">
          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-transparent motion-reduce:hidden"
            aria-label={isPlaying ? 'Stop the slides' : 'Play the slides'}
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? (
              <Pause aria-hidden="true" className="size-4 fill-current" />
            ) : (
              <Play aria-hidden="true" className="size-4 fill-current" />
            )}
          </Button>
          <div role="group" aria-label="Choose a slide" className="flex">
            {slides.map((slide, index) => (
              <button
                key={slide.title}
                type="button"
                aria-label={`Show slide ${index + 1} of ${slides.length}: ${slide.title}`}
                aria-current={index === selectedIndex}
                className="flex h-control min-w-6 cursor-pointer items-center rounded-full px-1"
                onClick={() => showSlide(index)}
              >
                <span
                  className={cn(
                    'block h-1.5 overflow-hidden rounded-full',
                    index === selectedIndex
                      ? 'w-8 bg-neutral-400'
                      : 'w-4 bg-neutral-500',
                  )}
                >
                  {index === selectedIndex && (
                    <span
                      // Without the key, the bar would not start again after a pause.
                      key={isPlaying ? 'playing' : 'stopped'}
                      className={cn(
                        'block size-full rounded-full bg-neutral-950',
                        isPlaying &&
                          'slide-timer group-hover/hero:[animation-play-state:paused] motion-reduce:animate-none',
                        !isOnScreen && '[animation-play-state:paused]',
                      )}
                      // The bar is the clock. When it is full, the next slide comes.
                      onAnimationEnd={() => embla?.scrollNext()}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-transparent"
            aria-label="Previous slide"
            onClick={showPrevious}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="-ml-1 hover:bg-transparent"
            aria-label="Next slide"
            onClick={showNext}
          >
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>

      {/*
        The slides come to rest a fraction of a pixel off. The same colour behind the current
        slide, and one pixel around it, keeps a thin line from showing at the edges.
      */}
      <div
        ref={viewportRef}
        style={{ backgroundColor: slides[selectedIndex].background }}
        className="cursor-grab overflow-hidden active:cursor-grabbing"
      >
        <ul
          className="flex touch-pan-y"
          aria-live={isPlaying ? 'off' : 'polite'}
        >
          {slides.map((slide, index) => (
            <li
              key={slide.title}
              // Keeps the keyboard and screen readers out of the slides that are not in view.
              inert={index !== selectedIndex}
              className={cn(
                'relative min-w-0 shrink-0 grow-0 basis-full',
                index === selectedIndex && 'z-1',
              )}
            >
              <Slide
                slide={slide}
                products={products}
                isCurrent={index === selectedIndex}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

interface SlideProps {
  slide: HeroSlide;
  products: Promise<ProductCard[]>;
}

function Slide({
  slide,
  products,
  isCurrent,
}: SlideProps & { isCurrent: boolean }) {
  const { decoration } = slide;

  return (
    <div
      style={{
        backgroundColor: slide.background,
        boxShadow: isCurrent ? `0 0 0 1px ${slide.background}` : undefined,
      }}
      className={cn(
        'h-full overflow-hidden',
        slide.isDark ? 'text-white' : 'text-on-stage',
      )}
    >
      <div
        className={cn(
          HERO_HEIGHT_CLASS,
          'page-width relative grid h-full grid-cols-[minmax(0,1fr)_40%] items-center gap-x-3 gap-y-2 pt-5 pb-16 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-x-8 md:py-6',
        )}
      >
        <div className="relative z-1 md:self-end">
          <h2 className="text-6xl text-balance">{slide.title}</h2>
          <p className="mt-2 max-w-md text-lg max-md:text-base">{slide.text}</p>
          <Button
            asChild
            size="large"
            className={cn(
              'mt-4',
              slide.isDark &&
                'bg-white text-on-stage not-aria-disabled:hover:bg-neutral-200',
            )}
          >
            <Link href={slide.href}>{slide.linkLabel}</Link>
          </Button>
        </div>

        {decoration !== null && isHanging(decoration.art) && (
          // Starts at the top of the slide, in the column of the product.
          <FestivalArt
            art={decoration.art}
            colours={decoration.colours}
            className="absolute top-0 left-1/2 col-start-2 col-end-3 w-[108%] max-w-none -translate-x-[46%] md:w-85 md:-translate-x-1/2"
          />
        )}
        <div
          aria-hidden="true"
          // Just lower than the slide, so that no decoration is cut off at its edges. The
          // negative margin lets it use the slide's padding.
          className="relative mx-auto aspect-square w-full max-md:translate-x-[4%] md:row-span-2 md:-my-6 md:max-w-85"
        >
          {decoration !== null && !isHanging(decoration.art) && (
            <FestivalArt
              art={decoration.art}
              colours={decoration.colours}
              className="absolute top-1/2 left-1/2 size-[108%] max-w-none -translate-1/2 md:size-full"
            />
          )}
          <Suspense fallback={null}>
            <SlidePicture slide={slide} products={products} />
          </Suspense>
        </div>

        <Suspense fallback={<SlideProductSkeleton />}>
          <SlideProduct slide={slide} products={products} />
        </Suspense>
      </div>
    </div>
  );
}

function useSlideProduct({ slide, products }: SlideProps): ProductCard | null {
  return (
    use(products).find((product) => product.slug === slide.productSlug) ?? null
  );
}

function SlidePicture(props: SlideProps) {
  const product = useSlideProduct(props);
  if (product === null) {
    return null;
  }
  return (
    <ProductVisual
      productSlug={product.slug}
      imageUrl={product.image_url}
      colour={props.slide.colour}
      isOnStage
      className={cn(
        'absolute inset-0 m-auto animate-fade-in',
        props.slide.decoration === null
          ? 'size-[76%]'
          : 'size-[70%] md:size-[60%]',
      )}
    />
  );
}

/** The name and price of the product, which link to its page. */
function SlideProduct(props: SlideProps) {
  const product = useSlideProduct(props);
  if (product === null) {
    return null;
  }
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group/product relative z-1 col-span-full flex min-h-control w-fit max-w-full items-center gap-2 rounded-lg whitespace-nowrap md:col-span-1 md:col-start-1 md:row-start-2"
    >
      <span className="truncate font-medium group-hover/product:underline">
        {product.name}
      </span>
      <span className="price font-semibold">
        {product.has_price_range && 'From '}
        {formatPrice(product.price_paise)}
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 shrink-0 transition-transform group-hover/product:translate-x-1"
      />
    </Link>
  );
}

/** Keeps the place of the link, so the words above it do not move. */
function SlideProductSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="col-span-full flex min-h-control animate-pulse items-center md:col-span-1 md:col-start-1 md:row-start-2"
    >
      <Skeleton className="h-4 w-48 bg-current opacity-20" />
    </div>
  );
}
