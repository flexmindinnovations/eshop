'use client';

import { ShoppingBag } from 'lucide-react';
import { iconButton } from '../ui/button-styles';
import { useCart } from './cart-provider';

export function CartButton() {
  const { itemCount, openCart } = useCart();
  const label = `Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

  return (
    <button
      type="button"
      className={`${iconButton} relative`}
      aria-haspopup="dialog"
      aria-label={label}
      onClick={openCart}
    >
      <ShoppingBag aria-hidden="true" className="size-5" />
      {itemCount > 0 && (
        <span
          aria-hidden="true"
          className="price absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-accent px-1 text-center text-xs leading-5 font-bold text-on-accent"
        >
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </button>
  );
}
