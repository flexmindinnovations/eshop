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
export type ProductMediaItem = components['schemas']['ProductMediaItem'];
export type MediaKind = components['schemas']['MediaKind'];
export type ProductSort = components['schemas']['ProductSort'];
export type ProductDetail = components['schemas']['ProductDetail'];
export type VariantDetail = components['schemas']['VariantDetail'];
export type CartVariant = components['schemas']['CartVariant'];

// Delivery
export type PincodeDelivery = components['schemas']['PincodeDelivery'];

// Accounts
export type AccountUser = components['schemas']['AccountUser'];
export type SignedInResponse = components['schemas']['SignedInResponse'];
export type RegisterRequest = components['schemas']['RegisterRequest'];
export type LoginRequest = components['schemas']['LoginRequest'];
export type ForgotPasswordRequest =
  components['schemas']['ForgotPasswordRequest'];
export type ResetPasswordRequest =
  components['schemas']['ResetPasswordRequest'];
export type VerifyEmailRequest = components['schemas']['VerifyEmailRequest'];
export type ChangePasswordRequest =
  components['schemas']['ChangePasswordRequest'];
export type ProfileInput = components['schemas']['ProfileInput'];
export type Wishlist = components['schemas']['Wishlist'];
export type WishlistMergeRequest =
  components['schemas']['WishlistMergeRequest'];
export type AccountOrder = components['schemas']['AccountOrder'];
export type AccountOrderList = components['schemas']['AccountOrderList'];

// Checkout
export type CheckoutCancellation =
  components['schemas']['CheckoutCancellation'];
export type DeliveryDetails = components['schemas']['DeliveryDetails'];
export type CheckoutRequest = components['schemas']['CheckoutRequest'];
export type CheckoutResponse = components['schemas']['CheckoutResponse'];
export type ShippingAddress = components['schemas']['ShippingAddress'];
export type CheckoutProblem = components['schemas']['CheckoutProblem'];
export type CheckoutProblemCode = components['schemas']['CheckoutProblemCode'];
export type OrderPaymentStatus = components['schemas']['OrderPaymentStatus'];

// Admin portal
export type StaffUser = components['schemas']['StaffUser'];
export type ProductStatus = components['schemas']['ProductStatus'];
export type AdminCategory = components['schemas']['AdminCategory'];
export type AdminProductList = components['schemas']['AdminProductList'];
export type AdminProductRow = components['schemas']['AdminProductRow'];
export type AdminProduct = components['schemas']['AdminProduct'];
export type AdminVariant = components['schemas']['AdminVariant'];
export type ProductInput = components['schemas']['ProductInput'];
export type VariantInput = components['schemas']['VariantInput'];
export type MediaInput = components['schemas']['MediaInput'];
export type MediaOrder = components['schemas']['MediaOrder'];
export type UploadRequest = components['schemas']['UploadRequest'];
export type UploadTicket = components['schemas']['UploadTicket'];
export type FinishUpload = components['schemas']['FinishUpload'];
export type StockLevel = components['schemas']['StockLevel'];
export type InventoryList = components['schemas']['InventoryList'];
export type InventoryRow = components['schemas']['InventoryRow'];
export type StockAdjustment = components['schemas']['StockAdjustment'];
export type OrderStatus = components['schemas']['OrderStatus'];
export type PaymentStatus = components['schemas']['PaymentStatus'];
export type AdminOrderList = components['schemas']['AdminOrderList'];
export type AdminOrderRow = components['schemas']['AdminOrderRow'];
export type AdminOrder = components['schemas']['AdminOrder'];

// Page sections
export type PageContent = components['schemas']['PageContent'];
export type PageSection = PageContent['sections'][number];
export type ProductRowSection = components['schemas']['ProductRowSection'];
export type PromoBandSection = components['schemas']['PromoBandSection'];
export type BudgetLinksSection = components['schemas']['BudgetLinksSection'];
export type StageColour = components['schemas']['StageColour'];
export type ProductSource = components['schemas']['ProductSource'];
export type PageKey = components['schemas']['PageKey'];
export type PageProduct = components['schemas']['PageProduct'];
export type PublishedVersion = components['schemas']['PublishedVersion'];
export type AdminPage = components['schemas']['AdminPage'];
export type PageDraftInput = components['schemas']['PageDraftInput'];
export type PublishRequest = components['schemas']['PublishRequest'];
export type PreviewLink = components['schemas']['PreviewLink'];
