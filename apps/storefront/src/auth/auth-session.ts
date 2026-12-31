'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type {
  AccountUser,
  LoginRequest,
  RegisterRequest,
  SignedInResponse,
} from '@eshop/shared-types';
import { ApiError, sendRequest, type ApiMethod } from '../core/api-client';
import { createBrowserStore } from '../core/browser-store';

/**
 * Who is signed in.
 *
 * The access token stays in memory, where it is gone after a reload. The API then hands out a
 * new one for the sign-in cookie, which scripts cannot read.
 */

export type AuthState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'failed' }
  | { status: 'signed-in'; user: AccountUser };

const LOADING: AuthState = { status: 'loading' };
const GUEST: AuthState = { status: 'guest' };

// Get a new token a little early, so that it does not end on its way to the API.
const EXPIRY_MARGIN_MS = 30_000;

/**
 * Remembers that this browser has signed in. It saves visitors who never did a request, and
 * tells other tabs about signing in and out. It proves nothing: only the API decides.
 */
export const hasSignedInStore = createBrowserStore(
  'eshop.signed-in.v1',
  false,
  (saved) => saved === true,
);

let state: AuthState = LOADING;
let accessToken = '';
let accessTokenEndsAt = 0;
let runningRefresh: Promise<string> | null = null;
const listeners = new Set<() => void>();
let stopWatchingTabs: () => void = () => undefined;

function setState(newState: AuthState) {
  state = newState;
  for (const listener of listeners) {
    listener();
  }
}

function acceptSignIn(response: SignedInResponse) {
  accessToken = response.access_token;
  accessTokenEndsAt = Date.now() + response.expires_in_seconds * 1000;
  setState({ status: 'signed-in', user: response.user });
  hasSignedInStore.set(true);
}

/** Forgets the sign-in here. The API is not told. */
export function forgetSignIn() {
  accessToken = '';
  accessTokenEndsAt = 0;
  setState(GUEST);
  hasSignedInStore.set(false);
}

async function requestNewToken(): Promise<string> {
  try {
    const response = await sendRequest<SignedInResponse>(
      '/auth/storefront/refresh',
      { method: 'POST', withCookie: true },
    );
    acceptSignIn(response);
    return response.access_token;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      forgetSignIn();
    }
    throw error;
  }
}

/** Gets a new token and the current account details. Parallel calls share one request. */
function refreshSignIn(): Promise<string> {
  if (runningRefresh === null) {
    runningRefresh = requestNewToken().finally(() => {
      runningRefresh = null;
    });
  }
  return runningRefresh;
}

/** Finds out whether somebody is signed in, and updates useAuth(). */
export async function loadSignIn(): Promise<void> {
  if (!hasSignedInStore.get()) {
    setState(GUEST);
    return;
  }
  try {
    await refreshSignIn();
  } catch {
    // A refusal already made this a guest. Anything else is a connection problem.
    if (state.status !== 'guest') {
      setState({ status: 'failed' });
    }
  }
}

export async function signIn(body: LoginRequest): Promise<void> {
  acceptSignIn(
    await sendRequest<SignedInResponse>('/auth/storefront/login', {
      method: 'POST',
      body,
      withCookie: true,
    }),
  );
}

export async function register(body: RegisterRequest): Promise<void> {
  acceptSignIn(
    await sendRequest<SignedInResponse>('/auth/storefront/register', {
      method: 'POST',
      body,
      withCookie: true,
    }),
  );
}

/** Throws when the API cannot be reached, because the cookie would then still work. */
export async function signOut(): Promise<void> {
  await sendRequest<void>('/auth/storefront/logout', {
    method: 'POST',
    withCookie: true,
  });
  forgetSignIn();
}

/** Call this after the shopper changed their own details. */
export function setSignedInUser(user: AccountUser) {
  setState({ status: 'signed-in', user });
}

/** Sends a request as the signed-in shopper. */
export async function sendAsCustomer<ResponseBody>(
  method: ApiMethod,
  path: string,
  body?: unknown,
  options: { headers?: Record<string, string>; timeoutMs?: number } = {},
): Promise<ResponseBody> {
  const isFresh = Date.now() < accessTokenEndsAt - EXPIRY_MARGIN_MS;
  const token = isFresh ? accessToken : await refreshSignIn();
  try {
    return await sendRequest<ResponseBody>(path, {
      ...options,
      method,
      body,
      accessToken: token,
    });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) {
      throw error;
    }
  }
  // The token stopped working early, for example because the API restarted. Try once more.
  return sendRequest<ResponseBody>(path, {
    ...options,
    method,
    body,
    accessToken: await refreshSignIn(),
  });
}

/** Another tab signed in or out. */
function handleSignedInChange() {
  const hasSignedIn = hasSignedInStore.get();
  if (!hasSignedIn && state.status === 'signed-in') {
    forgetSignIn();
  } else if (hasSignedIn && state.status === 'guest') {
    void loadSignIn();
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    stopWatchingTabs = hasSignedInStore.subscribe(handleSignedInChange);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopWatchingTabs();
    }
  };
}

/** The sign-in, for pages that need it. The first one to use this loads it. */
export function useAuth(): AuthState {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING,
  );

  useEffect(() => {
    if (state.status === 'loading') {
      void loadSignIn();
    }
  }, []);

  return current;
}
