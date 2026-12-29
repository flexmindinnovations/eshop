'use client';

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  addCartLine,
  getCartLines,
  getServerCartLines,
  removeCartLine,
  setCartQuantity,
  subscribeToCart,
  type CartLine,
} from './cart-storage';

interface CartContextValue {
  lines: CartLine[];
  /** Total units, for the badge on the cart button. */
  itemCount: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (variantId: string, quantity: number, maxQuantity: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const lines = useSyncExternalStore(
    subscribeToCart,
    getCartLines,
    getServerCartLines,
  );
  const [isOpen, setIsOpen] = useState(false);

  const value: CartContextValue = {
    lines,
    itemCount: lines.reduce((total, line) => total + line.quantity, 0),
    isOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addToCart: addCartLine,
    setQuantity: setCartQuantity,
    removeFromCart: removeCartLine,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error('useCart needs a <CartProvider> above it');
  }
  return value;
}
