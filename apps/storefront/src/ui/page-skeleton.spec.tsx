import { act, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { startSkeletonDelay } from '../core/skeleton-delay';
import { PageSkeleton } from './page-skeleton';

function renderSkeleton() {
  return render(
    <Suspense fallback="the old page">
      <PageSkeleton>the skeleton</PageSkeleton>
    </Suspense>,
  );
}

describe('PageSkeleton', () => {
  it('shows at once on the first page of a visit', async () => {
    await act(async () => renderSkeleton());
    expect(screen.queryByText('the skeleton')).not.toBeNull();
  });

  it('waits a moment after a press on a link', async () => {
    vi.useFakeTimers();
    try {
      startSkeletonDelay();
      await act(async () => renderSkeleton());
      expect(screen.queryByText('the skeleton')).toBeNull();

      await act(async () => vi.advanceTimersByTimeAsync(300));
      expect(screen.queryByText('the skeleton')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
