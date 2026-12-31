import { fireEvent, render } from '@testing-library/react';
import { FILTER_CHANGE_EVENT } from '../core/filter-change';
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

  it('keeps the place on Back, but not on the next click', () => {
    const { rerender } = render(<OpenAtTop />);
    fireEvent.popState(window);
    pathname = '/';
    rerender(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(document.body);
    pathname = '/products/kurta';
    rerender(<OpenAtTop />);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('keeps the place when the filters change', () => {
    const { rerender } = render(<OpenAtTop />);
    fireEvent.click(document.body);
    window.dispatchEvent(new Event(FILTER_CHANGE_EVENT));
    search = 'colour=Black';
    rerender(<OpenAtTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
