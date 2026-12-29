'use client';

import { ShoppingCart } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '../ui/button';
import { useCart } from './cart-provider';

export function CartButton() {
  const { itemCount, openCart } = useCart();

  return (
    <Button
      variant="ghost"
      className="flex-row-reverse gap-2 px-2 sm:px-3"
      aria-haspopup="dialog"
      aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
      onClick={openCart}
    >
      {/* First in the page so the visible text reads in the order of the label. */}
      <span aria-hidden="true" className="ml-1 hidden sm:inline">
        Cart
      </span>{' '}
      <span className="relative">
        <ShoppingCart aria-hidden="true" className="size-6" />
        {itemCount > 0 && (
          // The key restarts the small pop each time the number changes.
          <motion.span
            key={itemCount}
            aria-hidden="true"
            className="price absolute -top-2 -right-2.5 min-w-5 rounded-full bg-accent px-1 text-center text-xs leading-5 font-bold text-on-accent"
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            {itemCount > 99 ? '99+' : itemCount}
          </motion.span>
        )}
      </span>
    </Button>
  );
}
