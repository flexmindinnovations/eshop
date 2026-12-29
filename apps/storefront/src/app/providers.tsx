'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { CartDrawer } from '../cart/cart-drawer';
import { CartProvider } from '../cart/cart-provider';

export function Providers({ children }: { children: ReactNode }) {
  // reducedMotion="user" turns off movement for people who ask their system for less.
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        {children}
        <CartDrawer />
      </CartProvider>
    </MotionConfig>
  );
}
