import type { ProductStatus } from '@eshop/shared-types';
import type { FilterOption } from '../ui/list-filters';
import type { BadgeTone } from '../ui/status-badge';

export const PRODUCT_STATUSES: Record<
  ProductStatus,
  { label: string; tone: BadgeTone }
> = {
  DRAFT: { label: 'Draft', tone: 'warning' },
  ACTIVE: { label: 'On sale', tone: 'success' },
  ARCHIVED: { label: 'Archived', tone: 'neutral' },
};

export const PRODUCT_STATUS_OPTIONS: FilterOption[] = Object.entries(
  PRODUCT_STATUSES,
).map(([value, status]) => ({ value, label: status.label }));
