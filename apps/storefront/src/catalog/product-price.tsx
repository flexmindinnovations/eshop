import { formatPrice } from '@eshop/utils';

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
  return (
    <p className="price flex flex-wrap items-baseline gap-x-2">
      <span
        className={
          size === 'large' ? 'text-3xl font-bold' : 'text-lg font-semibold'
        }
      >
        {isLowest && <span className="text-sm font-normal">From </span>}
        {formatPrice(pricePaise)}
      </span>
      {compareAtPricePaise !== null && (
        <span className="text-sm text-foreground-muted">
          <span className="sr-only">Earlier price </span>
          <s>{formatPrice(compareAtPricePaise)}</s>
        </span>
      )}
    </p>
  );
}
