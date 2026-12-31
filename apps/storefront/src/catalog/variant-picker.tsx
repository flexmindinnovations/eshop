'use client';

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { useId } from 'react';
import type { VariantDetail } from '@eshop/shared-types';
import { cn } from '../core/cn';
import { RadioGroup } from '../ui/radio-group';
import { getSwatchColour } from './swatch-colours';
import {
  getOptionGroups,
  getValueAvailability,
  selectValue,
  type OptionGroup,
} from './variant-selection';

interface VariantPickerProps {
  variants: VariantDetail[];
  selected: VariantDetail;
  onSelect: (variant: VariantDetail) => void;
}

const AVAILABILITY_TEXT = {
  available: '',
  sold_out: ', sold out',
  not_made: ', not available with your other choices',
};

/** One radio group for each option: round swatches for colours, boxes for the rest. */
export function VariantPicker({
  variants,
  selected,
  onSelect,
}: VariantPickerProps) {
  return (
    <div className="space-y-4">
      {getOptionGroups(variants).map((group) => (
        <OptionRadios
          key={group.name}
          group={group}
          variants={variants}
          selected={selected}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function OptionRadios({
  group,
  variants,
  selected,
  onSelect,
}: VariantPickerProps & { group: OptionGroup }) {
  const labelId = useId();
  const isColour = group.name === 'Colour';

  return (
    <div>
      <p className="mb-1.5 text-foreground-muted">
        <span id={labelId} className="font-medium text-foreground">
          {group.name}
        </span>{' '}
        {selected.options[group.name]}
      </p>
      <RadioGroup
        aria-labelledby={labelId}
        className="flex flex-wrap gap-2"
        value={selected.options[group.name]}
        onValueChange={(value) =>
          onSelect(selectValue(variants, selected, group.name, value))
        }
      >
        {group.values.map((value) => {
          const availability = getValueAvailability(
            variants,
            selected,
            group.name,
            value,
          );
          const canBuy = availability === 'available';
          const label = `${value}${AVAILABILITY_TEXT[availability]}`;

          if (isColour) {
            return (
              <RadioGroupPrimitive.Item
                key={value}
                value={value}
                aria-label={label}
                title={value}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors data-[state=checked]:border-primary"
              >
                <span
                  className="relative size-8 overflow-hidden rounded-full border border-border-strong"
                  style={{ backgroundColor: getSwatchColour(value) }}
                >
                  {!canBuy && <StrikeLine />}
                </span>
              </RadioGroupPrimitive.Item>
            );
          }

          return (
            <RadioGroupPrimitive.Item
              key={value}
              value={value}
              aria-label={label}
              className={cn(
                'tap-target cursor-pointer rounded-full border border-border-strong bg-surface-raised px-5 font-medium transition-colors hover:border-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-on-primary',
                !canBuy && 'border-dashed line-through',
              )}
            >
              {value}
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroup>
    </div>
  );
}

/** A diagonal line across a swatch. The white edge keeps it visible on dark swatches. */
function StrikeLine() {
  return (
    <span className="absolute top-1/2 left-1/2 h-0.5 w-[200%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-neutral-700 ring-1 ring-white" />
  );
}
