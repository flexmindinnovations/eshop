'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../core/cn';
import { Button } from './button';

interface CarouselProps {
  /** What the carousel holds, for screen readers. */
  label: string;
  slides: { key: string; content: ReactNode }[];
  /** Sets the width of one slide, for example "basis-1/2 md:basis-1/4". */
  slideClassName: string;
  /** The title above the slides. The arrow buttons sit next to it. */
  header: ReactNode;
}

/** Slides that can be dragged, swiped or moved with the arrow buttons. Never moves by itself. */
export function Carousel({
  label,
  slides,
  slideClassName,
  header,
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

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="mb-3 flex items-end justify-between gap-4">
        {header}
        {position.count > 1 && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <Button
              variant="outline"
              size="icon"
              aria-label={`Previous, ${label}`}
              aria-disabled={isAtStart}
              onClick={() => embla?.scrollPrev()}
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Next, ${label}`}
              aria-disabled={isAtEnd}
              onClick={() => embla?.scrollNext()}
            >
              <ArrowRight aria-hidden="true" className="size-5" />
            </Button>
          </div>
        )}
      </div>
      {/* The padding leaves room for focus rings, which would be cut off. */}
      <div ref={viewportRef} className="-m-2 overflow-hidden p-2">
        <ul className="-ml-2 flex touch-pan-y sm:-ml-4">
          {slides.map((slide) => (
            <li
              key={slide.key}
              className={cn(
                'min-w-0 shrink-0 grow-0 pl-2 sm:pl-4',
                slideClassName,
              )}
            >
              {slide.content}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
