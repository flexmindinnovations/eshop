const STORAGE_KEY = 'eshop-splash-shown';

// Runs before the first paint, so a reload never flashes the splash screen.
const SKIP_WHEN_SHOWN = `try {
  if (sessionStorage.getItem('${STORAGE_KEY}')) {
    document.documentElement.dataset.splash = 'off';
  }
  sessionStorage.setItem('${STORAGE_KEY}', '1');
} catch {
  // Storage is blocked, so the splash screen shows on each full page load.
}`;

/**
 * Covers the shop for a moment when a visit starts. It is part of the server's HTML and
 * leaves through CSS alone, so it never waits for JavaScript. The page loads behind it.
 */
export function SplashScreen() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_WHEN_SHOWN }} />
      <div
        aria-hidden="true"
        className="splash pointer-events-none fixed inset-0 z-60 flex items-center justify-center bg-stage-orange text-on-stage"
      >
        <span className="splash-name font-heading text-[4rem] font-bold tracking-tighter">
          eShop
        </span>
      </div>
    </>
  );
}
