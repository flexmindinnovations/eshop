import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PullToRefresh } from './pull-to-refresh';

const refresh = vi.fn();
const router = { refresh };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function drag(from: [number, number], to: [number, number]) {
  const page = screen.getByText('The page');
  fireEvent.touchStart(page, {
    touches: [{ clientX: from[0], clientY: from[1] }],
  });
  fireEvent.touchMove(page, { touches: [{ clientX: to[0], clientY: to[1] }] });
  fireEvent.touchEnd(page, { touches: [] });
}

function setScroll(scrollY: number) {
  vi.stubGlobal('scrollY', scrollY);
  fireEvent.scroll(window);
}

beforeEach(() => {
  render(
    <PullToRefresh>
      <p>The page</p>
    </PullToRefresh>,
  );
});

afterEach(() => {
  cleanup();
  refresh.mockClear();
  vi.unstubAllGlobals();
});

describe('PullToRefresh', () => {
  it('refreshes after a long pull from the top', () => {
    drag([100, 100], [105, 300]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByRole('status').textContent).toBe('Refreshing');
  });

  it('does nothing after a short pull', () => {
    drag([100, 100], [100, 160]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('leaves sideways swipes to the carousels', () => {
    drag([300, 100], [60, 260]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does nothing further down the page', () => {
    setScroll(400);
    drag([100, 100], [100, 400]);
    expect(refresh).not.toHaveBeenCalled();
  });
});
