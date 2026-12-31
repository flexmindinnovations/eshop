import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { normalizePhone } from '../account/profile-form';
import {
  forgetSignIn,
  hasSignedInStore,
  loadSignIn,
  sendAsCustomer,
  signIn,
} from './auth-session';
import { getReturnPath } from './return-to';
import { SignInForm } from './sign-in-form';

const replace = vi.fn();
const router = { replace };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('../ui/link', () => ({
  Link: (props: object) => <a {...props} />,
}));

function signedIn(token: string) {
  return Response.json({
    access_token: token,
    expires_in_seconds: 900,
    user: { full_name: 'Asha', email: 'asha@example.com' },
  });
}

function refused(detail: string) {
  return Response.json({ detail }, { status: 401 });
}

const fetchMock = vi.fn<typeof fetch>();

function calledPaths() {
  return fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname);
}

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  act(() => forgetSignIn());
  vi.unstubAllGlobals();
});

describe('sign-in session', () => {
  it('asks the API nothing for visitors who never signed in', async () => {
    await loadSignIn();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('gets one new token for parallel requests when the old one is refused', async () => {
    fetchMock.mockResolvedValueOnce(signedIn('first'));
    await signIn({ email: 'asha@example.com', password: 'x' });

    fetchMock.mockImplementation(async (url, init) => {
      if (String(url).endsWith('/refresh')) {
        return signedIn('second');
      }
      const headers = init?.headers as Record<string, string>;
      return headers['Authorization'] === 'Bearer second'
        ? Response.json('orders')
        : refused('Sign in to continue');
    });
    const answers = await Promise.all([
      sendAsCustomer('GET', '/account/orders'),
      sendAsCustomer('GET', '/account/orders'),
    ]);

    expect(answers).toEqual(['orders', 'orders']);
    const refreshes = calledPaths().filter((path) => path.endsWith('/refresh'));
    expect(refreshes.length).toBe(1);
  });

  it('forgets the sign-in when the session has ended', async () => {
    hasSignedInStore.set(true);
    fetchMock.mockResolvedValue(refused('Sign in to continue'));
    await loadSignIn();
    expect(hasSignedInStore.get()).toBe(false);
  });

  it('keeps the sign-in when only the connection failed', async () => {
    hasSignedInStore.set(true);
    fetchMock.mockRejectedValue(new TypeError('offline'));
    await loadSignIn();
    expect(hasSignedInStore.get()).toBe(true);
  });
});

describe('SignInForm', () => {
  function fill(email: string, password: string) {
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: email },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: password },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  }

  it('marks empty fields without calling the API', () => {
    render(<SignInForm />);
    fill('asha', '');
    for (const label of ['Email address', 'Password']) {
      const field = screen.getByLabelText(label);
      expect(field.getAttribute('aria-invalid')).toBe('true');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows why the API refused, and lets people try again', async () => {
    render(<SignInForm />);
    fetchMock.mockResolvedValueOnce(refused('The password is not right'));
    fill('asha@example.com', 'wrong');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'The password is not right',
    );

    fetchMock.mockResolvedValueOnce(signedIn('first'));
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/account'));
  });
});

describe('getReturnPath', () => {
  it('only opens pages of this shop', () => {
    expect(getReturnPath('/cart?x=1')).toBe('/cart?x=1');
    for (const address of [
      'https://evil.example/',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      null,
    ]) {
      expect(getReturnPath(address)).toBe('/account');
    }
  });
});

describe('normalizePhone', () => {
  it('accepts the usual ways to type a number', () => {
    expect(normalizePhone('098765 43210')).toBe('9876543210');
    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
  });
});
