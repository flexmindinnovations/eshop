'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight, Film, Play } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  ViewTransition,
  type KeyboardEvent,
} from 'react';
import type { ProductMediaItem } from '@eshop/shared-types';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { getPictureTransitionName } from '../ui/page-transition';
import { ProductImage } from './product-image';

/** The shape of the picture on a product page, for photos, videos and drawings alike. */
export const PRODUCT_STAGE_CLASS = 'aspect-6/5 w-full rounded-3xl';

interface ProductGalleryProps {
  productSlug: string;
  productName: string;
  media: ProductMediaItem[];
}

/**
 * The photos and videos of a product, one at a time. Swipe, drag, use the arrows or the
 * arrow keys, or pick a small picture below.
 */
export function ProductGallery({
  productSlug,
  productName,
  media,
}: ProductGalleryProps) {
  const [viewportRef, embla] = useEmblaCarousel({
    // Dragging on a playing video moves its time bar, not the carousel.
    watchDrag: (_, event) => !(event.target instanceof HTMLVideoElement),
    // Settles a little sooner than Embla's normal 25.
    duration: 20,
    // Moves at once for people who ask their system for less movement.
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const slidesRef = useRef<HTMLUListElement>(null);
  const thumbnailsRef = useRef<HTMLUListElement>(null);

  const isAtStart = selectedIndex === 0;
  const isAtEnd = selectedIndex === media.length - 1;

  useEffect(() => {
    if (embla === undefined) {
      return;
    }
    const carousel = embla;
    function handleSelect() {
      const index = carousel.selectedScrollSnap();
      setSelectedIndex(index);
      // A video must not go on talking after the shopper has moved on.
      for (const video of slidesRef.current?.querySelectorAll('video') ?? []) {
        video.pause();
      }
      centreThumbnail(thumbnailsRef.current, index);
    }
    carousel.on('select', handleSelect);
    return () => {
      carousel.off('select', handleSelect);
    };
  }, [embla]);

  function handleKeyDown(event: KeyboardEvent) {
    // A video uses the arrow keys to move through its own time.
    if (event.target instanceof HTMLVideoElement) {
      return;
    }
    if (event.key === 'ArrowLeft') {
      embla?.scrollPrev();
    } else if (event.key === 'ArrowRight') {
      embla?.scrollNext();
    }
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`Photos and videos of ${productName}`}
      onKeyDown={handleKeyDown}
    >
      <ViewTransition
        name={getPictureTransitionName(productSlug)}
        share="picture"
        default="none"
      >
        <div className="relative">
          <div
            ref={viewportRef}
            className={cn(
              PRODUCT_STAGE_CLASS,
              'overflow-hidden bg-tile',
              media.length > 1 && 'cursor-grab active:cursor-grabbing',
            )}
          >
            <ul ref={slidesRef} className="flex h-full touch-pan-y">
              {media.map((item, index) => (
                <li
                  key={item.id}
                  // Keeps the keyboard and screen readers out of the slides that are not in view.
                  inert={index !== selectedIndex}
                  className="h-full min-w-0 shrink-0 grow-0 basis-full"
                >
                  {item.kind === 'VIDEO' ? (
                    <GalleryVideo
                      item={item}
                      label={describeItem(item, index, productName)}
                    />
                  ) : (
                    <ProductImage
                      src={item.url}
                      alt={describeItem(item, index, productName)}
                      isUrgent={index === 0}
                      // The next one is ready before the shopper swipes to it.
                      isNear={Math.abs(index - selectedIndex) <= 1}
                      className="size-full"
                    />
                  )}
                </li>
              ))}
            </ul>
          </div>

          {media.length > 1 && (
            <>
              {/* Phones swipe, so the arrows do not cover the picture there. */}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous photo or video"
                aria-disabled={isAtStart}
                className={cn(arrowClass, 'left-3')}
                onClick={() => embla?.scrollPrev()}
              >
                <ArrowLeft aria-hidden="true" className="size-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next photo or video"
                aria-disabled={isAtEnd}
                className={cn(arrowClass, 'right-3')}
                onClick={() => embla?.scrollNext()}
              >
                <ArrowRight aria-hidden="true" className="size-5" />
              </Button>
              <p
                role="status"
                className="price pointer-events-none absolute top-4 left-4 rounded-full bg-white/85 px-3 py-1 text-sm font-medium text-on-stage"
              >
                <span className="sr-only">Showing </span>
                {selectedIndex + 1}
                <span aria-hidden="true"> / </span>
                <span className="sr-only"> of </span>
                {media.length}
              </p>
            </>
          )}
        </div>
      </ViewTransition>

      {media.length > 1 && (
        // The padding leaves room for focus rings, which would be cut off.
        <ul
          ref={thumbnailsRef}
          className="-mx-2 mt-1 flex [scrollbar-width:none] gap-2 overflow-x-auto p-2"
        >
          {media.map((item, index) => (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                aria-label={`Show ${item.kind === 'VIDEO' ? 'video' : 'photo'} ${index + 1} of ${media.length}`}
                aria-current={index === selectedIndex}
                className="relative block size-16 cursor-pointer overflow-hidden rounded-2xl border-2 border-transparent bg-tile opacity-60 transition-[opacity,border-color] hover:opacity-100 focus-visible:opacity-100 aria-current:border-primary aria-current:opacity-100"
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
                    className="size-full object-cover"
                  />
                )}
                {item.kind === 'VIDEO' && item.thumbnail_url !== null && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center bg-black/30"
                  >
                    <Play className="size-5 fill-white text-white" />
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

const arrowClass =
  'absolute top-1/2 hidden -translate-y-1/2 bg-white/85 text-on-stage not-aria-disabled:hover:bg-white sm:inline-flex';

/** Its still picture with a large play button. The browser's controls appear once it plays. */
function GalleryVideo({
  item,
  label,
}: {
  item: ProductMediaItem;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasStarted, setHasStarted] = useState(false);

  async function handlePlay() {
    const video = videoRef.current;
    if (video === null) {
      return;
    }
    setHasStarted(true);
    // The play button is about to disappear, so give focus a new place.
    video.focus({ preventScroll: true });
    try {
      await video.play();
    } catch {
      // The browser refused to start it. Its own controls are on screen now.
    }
  }

  return (
    <div className="relative size-full">
      <video
        ref={videoRef}
        controls={hasStarted}
        tabIndex={hasStarted ? 0 : -1}
        playsInline
        // Loads nothing until the shopper presses play, unless there is no still picture.
        preload={item.thumbnail_url === null ? 'metadata' : 'none'}
        poster={item.thumbnail_url ?? undefined}
        aria-label={label}
        className="size-full object-contain"
      >
        <source src={item.url} />
      </video>
      {!hasStarted && (
        <button
          type="button"
          aria-label={`Play ${label}`}
          className="group absolute inset-0 flex cursor-pointer items-center justify-center rounded-3xl -outline-offset-4"
          onClick={handlePlay}
        >
          <span className="flex size-18 items-center justify-center rounded-full bg-primary text-on-primary transition-transform group-hover:scale-106 group-active:scale-97">
            <Play aria-hidden="true" className="ml-1 size-7 fill-current" />
          </span>
        </button>
      )}
    </div>
  );
}

/** Scrolls only the row itself. scrollIntoView could move the whole page. */
function centreThumbnail(row: HTMLUListElement | null, index: number) {
  const thumbnail = row?.children.item(index);
  if (!row || !(thumbnail instanceof HTMLElement)) {
    return;
  }
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  row.scrollTo({
    left:
      thumbnail.offsetLeft -
      row.offsetLeft -
      (row.clientWidth - thumbnail.clientWidth) / 2,
    behavior: isCalm ? 'instant' : 'smooth',
  });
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
