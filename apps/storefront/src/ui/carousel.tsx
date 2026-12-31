'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../core/cn';
import { Button } from './button';

interface CarouselProps {
  /** What the carousel holds, for screen readers. */
  label: string;
  slides: { key: string; content: ReactNode }[];
  /** Sets the width of one slide, for example "basis-1/2 md:basis-1/4". */
  slideClassName: string;
  /** Dots below the slides, for carousels that show one slide at a time. */
  hasDots?: boolean;
}

/** Slides that can be dragged, swiped or moved with the arrow buttons. Never moves by itself. */
export function Carousel({
  label,
  slides,
  slideClassName,
  hasDots = false,
}: CarouselProps) {
  const [viewportRef, embla] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 'auto',
    // Moves at once for people who ask their system for less movement.
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const [position, setPosition] = useState({ index: 0, count: 1 });

  useEffect(() => {
    if (embla === undefined) {
      return;
    }
    const carousel = embla;
    function updatePosition() {
      setPosition({
        index: carousel.selectedScrollSnap(),
        count: carousel.scrollSnapList().length,
      });
    }
    // The page can already have a size when Embla starts, so read it on the next frame.
    const frame = requestAnimationFrame(updatePosition);
    carousel.on('select', updatePosition);
    carousel.on('reInit', updatePosition);
    return () => {
      cancelAnimationFrame(frame);
      carousel.off('select', updatePosition);
      carousel.off('reInit', updatePosition);
    };
  }, [embla]);

  const isAtStart = position.index === 0;
  const isAtEnd = position.index >= position.count - 1;
  const arrowClass =
    'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full shadow-lg sm:inline-flex';

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="relative">
        {/* The padding leaves room for focus rings and shadows, which would be cut off. */}
        <div ref={viewportRef} className="-m-1 overflow-hidden p-1">
          <ul className="-ml-4 flex touch-pan-y">
            {slides.map((slide) => (
              <li
                key={slide.key}
                className={cn('min-w-0 shrink-0 grow-0 pl-4', slideClassName)}
              >
                {slide.content}
              </li>
            ))}
          </ul>
        </div>
        {position.count > 1 && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Previous, ${label}`}
              aria-disabled={isAtStart}
              className={cn(arrowClass, '-left-3')}
              onClick={() => embla?.scrollPrev()}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Next, ${label}`}
              aria-disabled={isAtEnd}
              className={cn(arrowClass, '-right-3')}
              onClick={() => embla?.scrollNext()}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          </>
        )}
      </div>

      {hasDots && position.count > 1 && (
        <div className="flex justify-center">
          {Array.from({ length: position.count }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show slide ${index + 1} of ${position.count}`}
              aria-current={index === position.index}
              className="group flex size-11 cursor-pointer items-center justify-center rounded-full"
              onClick={() => embla?.scrollTo(index)}
            >
              <span className="size-2.5 rounded-full bg-border-strong transition-transform group-aria-current:scale-140 group-aria-current:bg-primary" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
