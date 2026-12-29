'use client';

import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useBrowserStore } from '../core/browser-store';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { toggleWishlist, wishlistStore } from './saved-products';

interface WishlistButtonProps {
  productSlug: string;
  productName: string;
  className?: string;
}

export function WishlistButton({
  productSlug,
  productName,
  className,
}: WishlistButtonProps) {
  const isSaved = useBrowserStore(wishlistStore).includes(productSlug);

  function handleClick() {
    const isNowSaved = toggleWishlist(productSlug);
    toast(
      isNowSaved ? 'Saved to your wishlist' : 'Removed from your wishlist',
      {
        description: productName,
      },
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isSaved}
      aria-label={`Save ${productName} to wishlist`}
      className={cn('rounded-full bg-surface-raised shadow-sm', className)}
      onClick={handleClick}
    >
      <Heart
        aria-hidden="true"
        className={cn('size-5', isSaved && 'fill-accent text-accent')}
      />
    </Button>
  );
}
