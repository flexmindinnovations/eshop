import type { HealthResponse } from '../index';

describe('shared API types', () => {
  it('exposes the health response from the OpenAPI schema', () => {
    const response: HealthResponse = { status: 'ok' };

    expect(response.status).toBe('ok');
  });
});
