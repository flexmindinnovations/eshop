'use client';

import { useEffect, useState } from 'react';
import type { CartVariant } from '@eshop/shared-types';
import { fetchCartVariants } from '../catalog/api';
import { buildCartRows, type CartRow } from './cart-rows';
import type { CartLine } from './cart-storage';

interface CartRowsResult {
  rows: CartRow[];
  hasFailed: boolean;
  retry: () => void;
}

/** Cart lines with current names, prices and stock. Loads each time the drawer opens. */
export function useCartRows(
  lines: CartLine[],
  isOpen: boolean,
): CartRowsResult {
  const [variants, setVariants] = useState<CartVariant[]>([]);
  // The ids that `variants` and `failedIds` answer for, so old answers are recognised.
  const [loadedIds, setLoadedIds] = useState('');
  const [failedIds, setFailedIds] = useState('');
  const [attempt, setAttempt] = useState(0);

  const ids = lines.map((line) => line.variantId).join(',');

  useEffect(() => {
    if (!isOpen || ids === '') {
      return;
    }
    const request = new AbortController();

    async function load() {
      try {
        const loaded = await fetchCartVariants(ids.split(','), request.signal);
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
  }, [isOpen, ids, attempt]);

  return {
    rows: buildCartRows(lines, variants, loadedIds === ids),
    hasFailed: ids !== '' && failedIds === ids,
    retry: () => setAttempt(attempt + 1),
  };
}
