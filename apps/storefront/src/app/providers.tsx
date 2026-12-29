'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { CartDrawer } from '../cart/cart-drawer';
import { CartProvider } from '../cart/cart-provider';

export function Providers({ children }: { children: ReactNode }) {
  // reducedMotion="user" turns off movement for people who ask their system for less.
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        {children}
        <CartDrawer />
        <Toaster
          position="bottom-center"
          toastOptions={{
            className:
              'border-border! bg-surface-raised! font-sans! text-foreground! shadow-xl!',
            descriptionClassName: 'text-foreground-muted!',
          }}
        />
      </CartProvider>
    </MotionConfig>
  );
}
