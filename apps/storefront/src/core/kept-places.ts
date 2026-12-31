/**
 * The addresses that must keep the scroll position when they show, oldest first. Going by the
 * address, not by the last event, works however the browser orders its clicks and changes.
 */
let keptAddresses: string[] = [];

/** Writes an address in one way, because the same search can be encoded in several. */
export function toAddress(pathname: string, search: string): string {
  return `${pathname}?${new URLSearchParams(search).toString()}`;
}

/** Call this before a navigation that must not scroll, such as new filters. */
export function keepPlaceFor(href: string) {
  const url = new URL(href, window.location.origin);
  keptAddresses.push(toAddress(url.pathname, url.search));
}

/** True when the address that now shows must keep its place. Forgets the ones before it. */
export function takeKeptPlace(address: string): boolean {
  const index = keptAddresses.indexOf(address);
  // Without a match the shopper went somewhere else, so none of them count any more.
  keptAddresses = index === -1 ? [] : keptAddresses.slice(index + 1);
  return index !== -1;
}
