// Most pages arrive sooner than this.
const SKELETON_DELAY_MS = 250;

let skeletonDelay: Promise<void> | null = null;

/** Call this when the shopper presses a link. The skeletons of the next page then wait a moment. */
export function startSkeletonDelay() {
  skeletonDelay = new Promise((resolve) => {
    setTimeout(resolve, SKELETON_DELAY_MS);
  });
}

/** Null until the shopper presses a link, so the first page shows its skeletons at once. */
export function getSkeletonDelay(): Promise<void> | null {
  return skeletonDelay;
}
