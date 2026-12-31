import { fireEvent, render } from '@testing-library/react';
import { keepPlaceFor } from '../core/kept-places';
import { OpenAtTop } from './open-at-top';

let pathname = '/products';
let search = '';

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(search),
}));

describe('OpenAtTop', () => {
  const scrollTo = vi.fn();

  beforeEach(() => {
    pathname = '/products';
    search = '';
    scrollTo.mockClear();
    vi.stubGlobal('scrollTo', scrollTo);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('leaves the first page where the browser put it', () => {
    render(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to the top on a new page', () => {
    const { rerender } = render(<OpenAtTop />);
    pathname = '/products/kurta';
    rerender(<OpenAtTop />);
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('keeps the place on Back, but not on the next page', () => {
    const { rerender } = render(<OpenAtTop />);
    window.history.replaceState(null, '', '/cart');
    fireEvent.popState(window);
    pathname = '/cart';
    rerender(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();

    pathname = '/products/kurta';
    rerender(<OpenAtTop />);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('keeps the place for new filters when a click event follows them', () => {
    const { rerender } = render(<OpenAtTop />);
    // The sort menu and the price slider change on pointer up, which comes before the click.
    keepPlaceFor('/products?option=Colour%3ABlack&sort=price');
    fireEvent.click(document.body);
    search = 'option=Colour:Black&sort=price';
    rerender(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('keeps the place through two quick changes, shown one by one or at once', () => {
    const { rerender } = render(<OpenAtTop />);
    keepPlaceFor('/products?page=1');
    keepPlaceFor('/products?page=2');
    search = 'page=1';
    rerender(<OpenAtTop />);
    search = 'page=2';
    rerender(<OpenAtTop />);

    keepPlaceFor('/products?page=3');
    keepPlaceFor('/products?page=4');
    search = 'page=4';
    rerender(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('forgets a filter change that never showed', () => {
    const { rerender } = render(<OpenAtTop />);
    keepPlaceFor('/products?page=5');
    pathname = '/cart';
    rerender(<OpenAtTop />);
    pathname = '/products';
    search = 'page=5';
    rerender(<OpenAtTop />);
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });
});
