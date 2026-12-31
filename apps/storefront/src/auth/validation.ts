// The API has the same rules. These give the answer without a request.

export const MIN_PASSWORD_LENGTH = 10;
export const PASSWORD_HINT = `At least ${MIN_PASSWORD_LENGTH} characters. A few unrelated words work well.`;

export function getEmailError(email: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? undefined
    : 'Enter an email address, such as asha@example.com';
}

export function getNewPasswordError(password: string): string | undefined {
  return password.length >= MIN_PASSWORD_LENGTH
    ? undefined
    : `Use at least ${MIN_PASSWORD_LENGTH} characters`;
}

/** Indian numbers are often typed with spaces, dashes or a leading 0. */
export function normalizePhone(text: string): string {
  return text.replace(/[\s-]/g, '').replace(/^0/, '');
}

export function getPhoneError(normalizedPhone: string): string | undefined {
  return /^(\+91)?[6-9][0-9]{9}$/.test(normalizedPhone)
    ? undefined
    : 'Enter a 10-digit mobile number, such as 98765 43210';
}

export function getRequiredError(
  value: string,
  message: string,
): string | undefined {
  return value.trim() === '' ? message : undefined;
}

/** Moves to the first field that is marked as wrong, once React has marked it. */
export function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
