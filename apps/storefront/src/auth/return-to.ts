/**
 * The page to open after signing in, from the address. Only pages of this shop are allowed, or
 * a link could send people from our sign-in page to somebody else's site.
 */
export function getReturnPath(returnTo: string | null): string {
  if (returnTo === null) {
    return '/account';
  }
  const origin = window.location.origin;
  try {
    const url = new URL(returnTo, origin);
    return url.origin === origin ? `${url.pathname}${url.search}` : '/account';
  } catch {
    return '/account';
  }
}

/** Keeps the page to return to when switching between signing in and registering. */
export function withReturnTo(path: string, returnTo: string | null): string {
  return returnTo === null
    ? path
    : `${path}?${new URLSearchParams({ returnTo })}`;
}
