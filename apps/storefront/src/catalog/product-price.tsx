import { formatPrice } from '@eshop/utils';
import { cn } from '../core/cn';

interface ProductPriceProps {
  pricePaise: number;
  compareAtPricePaise: number | null;
  /** Shows "From", for products whose variants cost different amounts. */
  isLowest?: boolean;
  size?: 'normal' | 'large';
}

/** Whole percent, rounded down so the saving is never overstated. */
export function getDiscountPercent(
  pricePaise: number,
  compareAtPricePaise: number | null,
): number {
  if (compareAtPricePaise === null || compareAtPricePaise <= pricePaise) {
    return 0;
  }
  return Math.floor(
    ((compareAtPricePaise - pricePaise) * 100) / compareAtPricePaise,
  );
}

export function ProductPrice({
  pricePaise,
  compareAtPricePaise,
  isLowest = false,
  size = 'normal',
}: ProductPriceProps) {
  const discount = getDiscountPercent(pricePaise, compareAtPricePaise);
  const isLarge = size === 'large';

  return (
    <p className="price flex flex-wrap items-baseline gap-x-2">
      <span className={cn('font-semibold', isLarge ? 'text-3xl' : 'text-base')}>
        {isLowest && <span className="text-sm font-normal">From </span>}
        {formatPrice(pricePaise)}
      </span>
      {compareAtPricePaise !== null && (
        <span
          className={cn(
            'text-foreground-muted',
            isLarge ? 'text-base' : 'text-sm',
          )}
        >
          <span className="sr-only">Earlier price </span>
          <s>{formatPrice(compareAtPricePaise)}</s>
        </span>
      )}
      {discount > 0 && (
        <span
          className={cn(
            'font-medium text-offer',
            isLarge ? 'text-base' : 'text-sm',
          )}
        >
          {discount}% off
        </span>
      )}
    </p>
  );
}
