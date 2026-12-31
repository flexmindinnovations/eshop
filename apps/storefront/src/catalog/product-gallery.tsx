'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { Film, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ProductMediaItem } from '@eshop/shared-types';
import { ProductImage } from './product-image';

interface ProductGalleryProps {
  productName: string;
  media: ProductMediaItem[];
}

/** The photos and videos of a product: one large, to swipe through, and all of them small below. */
export function ProductGallery({ productName, media }: ProductGalleryProps) {
  const [viewportRef, embla] = useEmblaCarousel({
    // Moves at once for people who ask their system for less movement.
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const slidesRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (embla === undefined) {
      return;
    }
    const carousel = embla;
    function handleSelect() {
      setSelectedIndex(carousel.selectedScrollSnap());
      // A video must not go on talking after the shopper has moved on.
      for (const video of slidesRef.current?.querySelectorAll('video') ?? []) {
        video.pause();
      }
    }
    carousel.on('select', handleSelect);
    return () => {
      carousel.off('select', handleSelect);
    };
  }, [embla]);

  return (
    <section aria-label={`Photos and videos of ${productName}`}>
      <div
        ref={viewportRef}
        className="overflow-hidden rounded-3xl bg-white ring-1 ring-border ring-inset"
      >
        <ul ref={slidesRef} className="flex touch-pan-y">
          {media.map((item, index) => (
            <li
              key={item.id}
              // Keeps the keyboard and screen readers out of the slides that are not in view.
              inert={index !== selectedIndex}
              className="aspect-square min-w-0 shrink-0 grow-0 basis-full"
            >
              {item.kind === 'VIDEO' ? (
                <video
                  controls
                  playsInline
                  // Loads nothing until the shopper presses play, unless there is no still picture.
                  preload={item.thumbnail_url === null ? 'metadata' : 'none'}
                  poster={item.thumbnail_url ?? undefined}
                  aria-label={describeItem(item, index, productName)}
                  className="size-full bg-black object-contain"
                >
                  <source src={item.url} />
                </video>
              ) : (
                <ProductImage
                  src={item.url}
                  alt={describeItem(item, index, productName)}
                  isUrgent={index === 0}
                  className="size-full"
                />
              )}
            </li>
          ))}
        </ul>
      </div>

      {media.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {media.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                aria-label={`Show ${item.kind === 'VIDEO' ? 'video' : 'photo'} ${index + 1} of ${media.length}`}
                aria-current={index === selectedIndex}
                className="relative size-18 cursor-pointer overflow-hidden rounded-2xl border-2 border-border bg-white aria-current:border-primary"
                onClick={() => embla?.scrollTo(index)}
              >
                {item.thumbnail_url === null ? (
                  <Film
                    aria-hidden="true"
                    className="mx-auto size-6 text-neutral-600"
                  />
                ) : (
                  <ProductImage
                    src={item.thumbnail_url}
                    alt=""
                    className="size-full"
                  />
                )}
                {item.kind === 'VIDEO' && item.thumbnail_url !== null && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center bg-black/40"
                  >
                    <Play className="size-6 fill-white text-white" />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function describeItem(
  item: ProductMediaItem,
  index: number,
  productName: string,
): string {
  if (item.alt_text !== '') {
    return item.alt_text;
  }
  const kind = item.kind === 'VIDEO' ? 'video' : 'photo';
  return `${productName}, ${kind} ${index + 1}`;
}
