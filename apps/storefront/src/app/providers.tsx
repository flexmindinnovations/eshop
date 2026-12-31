'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { CartDrawer } from '../cart/cart-drawer';
import { CartProvider } from '../cart/cart-provider';
import { WishlistSync } from '../saved/wishlist-sync';

export function Providers({ children }: { children: ReactNode }) {
  // reducedMotion="user" turns off movement for people who ask their system for less.
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        {children}
        <CartDrawer />
        <WishlistSync />
        <Toaster
          // At the top, clear of the buttons at the bottom of the drawers and phone screens.
          position="top-center"
          offset={112}
          mobileOffset={16}
          toastOptions={{
            className:
              'rounded-2xl! border-transparent! bg-primary! font-sans! text-on-primary! shadow-xl!',
            descriptionClassName: 'text-neutral-300!',
          }}
        />
      </CartProvider>
    </MotionConfig>
  );
}
