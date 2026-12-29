import { HttpErrorResponse } from '@angular/common/http';

/** Turns a failed request into a sentence that can be shown to the user. */
export function errorMessage(error: unknown): string {
  // httpResource can wrap the original error in another one.
  if (error instanceof Error && error.cause instanceof HttpErrorResponse) {
    return errorMessage(error.cause);
  }
  if (!(error instanceof HttpErrorResponse)) {
    return 'Something went wrong. Please try again.';
  }
  if (error.status === 0) {
    return 'The API cannot be reached. Check that it is running.';
  }
  if (error.status === 422) {
    return 'Some of the values are not valid. Check them and try again.';
  }

  // The API explains 401, 403, 404 and 409 in "detail".
  const detail: unknown = error.error?.detail;
  if (typeof detail === 'string' && error.status < 500) {
    return detail;
  }
  return 'Something went wrong. Please try again.';
}
