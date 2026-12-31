'use client';

import { Slider as SliderPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

interface SliderProps extends ComponentProps<typeof SliderPrimitive.Root> {
  /** One name for each thumb, for screen readers. */
  thumbLabels: string[];
  /** Turns a value into words, for example "₹499". */
  formatValue: (value: number) => string;
}

export function Slider({
  className,
  thumbLabels,
  formatValue,
  value = [],
  ...props
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={value}
      className={cn(
        'relative flex h-control w-full touch-none items-center select-none',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      {thumbLabels.map((label, index) => (
        <SliderPrimitive.Thumb
          key={label}
          aria-label={label}
          aria-valuetext={formatValue(value[index])}
          className="block size-5 cursor-grab rounded-full border-2 border-primary bg-surface-raised shadow-sm active:cursor-grabbing"
        />
      ))}
    </SliderPrimitive.Root>
  );
}
