'use client';

import { useId } from 'react';
import type { VariantDetail } from '@eshop/shared-types';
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
    <div className="space-y-5">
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
  const inputName = useId();
  const isColour = group.name === 'Colour';

  return (
    <fieldset>
      <legend className="mb-2">
        <span className="font-semibold">{group.name}:</span>{' '}
        {selected.options[group.name]}
      </legend>
      <div className="flex flex-wrap gap-2">
        {group.values.map((value) => {
          const availability = getValueAvailability(
            variants,
            selected,
            group.name,
            value,
          );
          const isStruckThrough = availability !== 'available';

          return (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                name={inputName}
                value={value}
                className="peer sr-only"
                checked={selected.options[group.name] === value}
                onChange={() =>
                  onSelect(selectValue(variants, selected, group.name, value))
                }
              />
              <span className="sr-only">
                {value}
                {AVAILABILITY_TEXT[availability]}
              </span>
              {isColour ? (
                <span
                  aria-hidden="true"
                  title={value}
                  className="tap-target flex items-center justify-center rounded-full border-2 border-transparent outline-offset-2 peer-checked:border-primary peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
                >
                  <span
                    className="relative size-8 overflow-hidden rounded-full border border-border-strong"
                    style={{ backgroundColor: getSwatchColour(value) }}
                  >
                    {isStruckThrough && <StrikeLine />}
                  </span>
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className={`tap-target flex items-center justify-center rounded-xl border border-border-strong bg-surface-raised px-4 font-medium outline-offset-2 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-focus ${
                    isStruckThrough ? 'border-dashed line-through' : ''
                  }`}
                >
                  {value}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A diagonal line across a swatch. The white edge keeps it visible on dark swatches. */
function StrikeLine() {
  return (
    <span className="absolute top-1/2 left-1/2 h-0.5 w-[200%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-neutral-700 ring-1 ring-white" />
  );
}
