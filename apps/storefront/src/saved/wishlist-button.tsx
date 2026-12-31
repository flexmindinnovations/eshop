'use client';

import { Heart } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useBrowserStore } from '../core/browser-store';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { wishlistStore } from './saved-products';
import { changeWishlist } from './wishlist-sync';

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

  // Hearts that were already full when the page opened stay still.
  const [wasPressed, setWasPressed] = useState(false);

  function handleClick() {
    setWasPressed(true);
    const isNowSaved = changeWishlist(productSlug);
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
      className={cn(
        'bg-white/85 text-on-stage not-aria-disabled:hover:bg-white',
        className,
      )}
      onClick={handleClick}
    >
      <Heart
        aria-hidden="true"
        className={cn(
          'size-5',
          isSaved && 'fill-accent text-accent',
          isSaved && wasPressed && 'animate-pop',
        )}
      />
    </Button>
  );
}
