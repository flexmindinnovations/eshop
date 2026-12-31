'use client';

import { useEffect, useState } from 'react';
import type { CartVariant } from '@eshop/shared-types';
import { fetchCartVariants } from '../catalog/api';
import { useRefreshCount } from '../core/refresh';
import { buildCartRows, type CartRow } from './cart-rows';
import type { CartLine } from './cart-storage';

interface CartRowsResult {
  rows: CartRow[];
  hasFailed: boolean;
  retry: () => void;
}

// The last answer of the API, so that a cart that opens again shows at once.
let lastVariants: CartVariant[] = [];

/**
 * Cart lines with current names, prices and stock. Loads whenever the cart comes into view.
 * `startsWithLastAnswer` shows the former prices until the new ones are there. Leave it out
 * where the shopper pays.
 */
export function useCartRows(
  lines: CartLine[],
  isShown: boolean,
  startsWithLastAnswer = false,
): CartRowsResult {
  const [variants, setVariants] = useState<CartVariant[]>(() =>
    startsWithLastAnswer ? lastVariants : [],
  );
  // The ids that `variants` and `failedIds` answer for, so old answers are recognised.
  const [loadedIds, setLoadedIds] = useState('');
  const [failedIds, setFailedIds] = useState('');
  const [attempt, setAttempt] = useState(0);

  const refreshCount = useRefreshCount();

  const ids = lines.map((line) => line.variantId).join(',');

  useEffect(() => {
    if (!isShown || ids === '') {
      return;
    }
    const request = new AbortController();

    async function load() {
      try {
        const loaded = await fetchCartVariants(ids.split(','), request.signal);
        lastVariants = loaded;
        setVariants(loaded);
        setLoadedIds(ids);
        setFailedIds('');
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('Could not load the cart', error);
          setFailedIds(ids);
        }
      }
    }

    void load();
    return () => request.abort();
  }, [isShown, ids, attempt, refreshCount]);

  return {
    rows: buildCartRows(lines, variants, loadedIds === ids),
    hasFailed: ids !== '' && failedIds === ids,
    retry: () => setAttempt(attempt + 1),
  };
}
