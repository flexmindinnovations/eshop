'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps } from 'react';
import { cn } from '../core/cn';
import { Input } from './input';

interface TextFieldProps extends ComponentProps<typeof Input> {
  label: string;
  hint?: string;
  /** Marks the field as wrong and says why. */
  error?: string;
}

/** An input with its label, and with a hint or an error below it. */
export function TextField({
  label,
  hint,
  error,
  type,
  className,
  ...props
}: TextFieldProps) {
  const inputId = useId();
  const messageId = useId();
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const isPassword = type === 'password';
  const message = error ?? hint;

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Input
          id={inputId}
          type={isPassword && isPasswordShown ? 'text' : type}
          aria-invalid={error !== undefined}
          aria-describedby={message === undefined ? undefined : messageId}
          className={cn(isPassword && 'pr-12', className)}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={`Show ${label.toLowerCase()}`}
            aria-pressed={isPasswordShown}
            onClick={() => setIsPasswordShown(!isPasswordShown)}
            className="focus-ring absolute inset-y-0 right-0 inline-flex size-control cursor-pointer items-center justify-center rounded-full text-foreground-muted transition-colors hover:text-foreground"
          >
            {isPasswordShown ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        )}
      </div>
      {message !== undefined && (
        <p
          id={messageId}
          className={cn(
            'mt-1 text-sm',
            error === undefined ? 'text-foreground-muted' : 'text-danger',
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
