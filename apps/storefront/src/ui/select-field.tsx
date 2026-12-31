'use client';

import { useId } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

interface SelectFieldProps {
  label: string;
  name: string;
  /** An empty string when nothing is chosen. */
  value: string;
  options: readonly string[];
  placeholder: string;
  autoComplete?: string;
  /** Marks the field as wrong and says why. */
  error?: string;
  onChange: (value: string) => void;
}

/** A list to choose one text from, with its label, and with an error below it. */
export function SelectField({
  label,
  name,
  value,
  options,
  placeholder,
  autoComplete,
  error,
  onChange,
}: SelectFieldProps) {
  const triggerId = useId();
  const errorId = useId();

  return (
    <div>
      <label htmlFor={triggerId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <Select
        name={name}
        autoComplete={autoComplete}
        value={value}
        onValueChange={onChange}
      >
        <SelectTrigger
          id={triggerId}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : errorId}
          className="w-full pointer-coarse:text-lg data-[placeholder]:text-foreground-muted"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-(--radix-select-content-available-height)">
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error !== undefined && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
