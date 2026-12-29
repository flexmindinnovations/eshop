// Named exports for the generated API types. Never edit the generated file:
// change the Pydantic models in apps/api, then run `pnpm openapi-types`.
import type { components } from './lib/api.generated';

export type { components, operations, paths } from './lib/api.generated';

export type HealthResponse = components['schemas']['HealthResponse'];

// Catalog
export type CategorySummary = components['schemas']['CategorySummary'];
export type ProductCard = components['schemas']['ProductCard'];
export type ProductFacets = components['schemas']['ProductFacets'];
export type ProductListResponse = components['schemas']['ProductListResponse'];
export type ProductSort = components['schemas']['ProductSort'];
export type ProductDetail = components['schemas']['ProductDetail'];
export type VariantDetail = components['schemas']['VariantDetail'];
export type CartVariant = components['schemas']['CartVariant'];

// Delivery
export type PincodeDelivery = components['schemas']['PincodeDelivery'];

// Checkout
export type CheckoutRequest = components['schemas']['CheckoutRequest'];
export type CheckoutResponse = components['schemas']['CheckoutResponse'];
export type CheckoutProblem = components['schemas']['CheckoutProblem'];
export type CheckoutProblemCode = components['schemas']['CheckoutProblemCode'];
export type OrderPaymentStatus = components['schemas']['OrderPaymentStatus'];
