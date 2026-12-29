import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PincodeCheck } from './pincode-check';

function check(pincode: string) {
  fireEvent.change(screen.getByLabelText('Pincode'), {
    target: { value: pincode },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PincodeCheck', () => {
  it('explains a malformed pincode without calling the API', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<PincodeCheck />);

    check('0123');

    const input = screen.getByLabelText('Pincode');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the estimate and clears it when the pincode changes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          pincode: '560001',
          is_serviceable: true,
          min_days: 2,
          max_days: 3,
        }),
      ),
    );
    render(<PincodeCheck />);

    check('560001');
    expect(
      await screen.findByText('Delivery to 560001 in 2 to 3 working days.'),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Pincode'), {
      target: { value: '56000' },
    });
    expect(screen.queryByText(/working days/)).toBeNull();
  });

  it('says when the check itself failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    render(<PincodeCheck />);

    check('560001');

    expect(
      await screen.findByText(/could not check this pincode/),
    ).toBeTruthy();
  });
});
