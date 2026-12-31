import { Minus, Plus } from 'lucide-react';
import { Button } from './button';

interface QuantityStepperProps {
  /** What is being counted, for screen readers. */
  itemName: string;
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
}

export function QuantityStepper({
  itemName,
  quantity,
  max,
  onChange,
}: QuantityStepperProps) {
  const isAtMin = quantity <= 1;
  const isAtMax = quantity >= max;

  return (
    <div
      role="group"
      aria-label={`Quantity of ${itemName}`}
      className="inline-flex items-center rounded-full border border-border-strong bg-surface-raised"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Decrease quantity"
        aria-disabled={isAtMin}
        onClick={() => {
          if (!isAtMin) {
            onChange(quantity - 1);
          }
        }}
      >
        <Minus aria-hidden="true" className="size-4" />
      </Button>
      <output className="price min-w-8 text-center font-semibold">
        {quantity}
      </output>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Increase quantity"
        aria-disabled={isAtMax}
        onClick={() => {
          if (!isAtMax) {
            onChange(quantity + 1);
          }
        }}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
