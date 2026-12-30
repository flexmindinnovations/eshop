'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useEffect } from 'react';
import { Button } from '../ui/button';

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
    <div className="page-width py-section text-center">
      <h1 className="text-5xl">This page did not load</h1>
      <p className="mt-3 text-foreground-muted">
        Something went wrong on our side. Your cart is safe.
      </p>
      <Button className="mt-6" onClick={handleRetry}>
        Try again
      </Button>
    </div>
  );
}
