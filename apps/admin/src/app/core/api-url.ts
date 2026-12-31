import { DOCUMENT, inject, InjectionToken } from '@angular/core';

/** The API's address without a trailing slash, from the api-url tag in index.html. */
export const API_URL = new InjectionToken<string>('API_URL', {
  factory: () => {
    const tag = inject(DOCUMENT).querySelector<HTMLMetaElement>(
      'meta[name="api-url"]',
    );
    return (tag?.content ?? 'http://localhost:8000').replace(/\/$/, '');
  },
});
