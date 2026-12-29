// Named exports for the generated API types. Never edit the generated file:
// change the Pydantic models in apps/api, then run `pnpm openapi-types`.
import type { components } from './lib/api.generated';

export type { components, operations, paths } from './lib/api.generated';

export type HealthResponse = components['schemas']['HealthResponse'];
