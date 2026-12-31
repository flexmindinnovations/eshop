import { formatPrice } from '@eshop/utils';
import { ProductVisual } from '../catalog/product-visual';
import type { OrderedLine } from './checkout-attempt';

/** The items of an order, without controls. */
export function OrderedLines({ lines }: { lines: OrderedLine[] }) {
  return (
    <ul className="divide-y divide-border">
      {lines.map((line) => (
        <li key={line.variantId} className="flex items-center gap-3 py-2.5">
          <ProductVisual
            productSlug={line.productSlug}
            imageUrl={line.imageUrl}
            colour={line.colour ?? undefined}
            className="size-14 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-medium">{line.name}</p>
            <p className="text-sm text-foreground-muted">
              {line.options !== '' && `${line.options}, `}quantity{' '}
              {line.quantity}
            </p>
          </div>
          <span className="price font-medium">
            {formatPrice(line.totalPaise)}
          </span>
        </li>
      ))}
    </ul>
  );
}
