import { cn } from '../core/cn';

interface ProductImageProps {
  src: string;
  /** Empty when the picture is decorative. */
  alt: string;
  /** For the picture a page opens with. Others load when they come near the screen. */
  isUrgent?: boolean;
  /** Loads now although it is off screen, such as the next slide of a carousel. */
  isNear?: boolean;
  className?: string;
}

/** A photo from the API. Shown whole, unless the class name says "object-cover". */
export function ProductImage({
  src,
  alt,
  isUrgent = false,
  isNear = false,
  className,
}: ProductImageProps) {
  return (
    // The API already stores photos small and as WebP, so next/image has nothing to add.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={isUrgent || isNear ? 'eager' : 'lazy'}
      fetchPriority={isUrgent ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      className={cn('object-contain', className)}
    />
  );
}
