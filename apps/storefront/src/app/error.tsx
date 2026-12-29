'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useEffect } from 'react';
import { primaryButton } from '../ui/button-styles';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  function handleRetry() {
    startTransition(() => {
      // Ask the server for the page again, then show it.
      router.refresh();
      reset();
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-gutter py-section text-center">
      <h1 className="text-4xl">This page did not load</h1>
      <p className="mt-3 text-foreground-muted">
        Something went wrong on our side. Your cart is safe.
      </p>
      <button
        type="button"
        className={`${primaryButton} mt-6`}
        onClick={handleRetry}
      >
        Try again
      </button>
    </div>
  );
}
