import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DepartmentRow } from './department-row';

function scrollTo(y: number) {
  window.scrollY = y;
  fireEvent.scroll(window);
}

afterEach(() => {
  cleanup();
  window.scrollY = 0;
});

describe('DepartmentRow', () => {
  it('leaves on the way down and comes back on the way up', () => {
    render(
      <DepartmentRow>
        <button type="button">Offers</button>
      </DepartmentRow>,
    );
    const button = screen.getByRole('button');
    const getState = () =>
      button.parentElement?.getAttribute('data-department-row');

    scrollTo(60);
    expect(getState()).toBe('shown');
    scrollTo(400);
    expect(getState()).toBe('hidden');
    // Too small to count.
    scrollTo(396);
    expect(getState()).toBe('hidden');
    scrollTo(350);
    expect(getState()).toBe('shown');

    scrollTo(500);
    fireEvent.focus(button);
    expect(getState()).toBe('shown');
  });
});
