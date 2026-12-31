import { ProductPageSkeleton } from '../../../catalog/product-page-skeleton';
import { PageSkeleton } from '../../../ui/page-skeleton';

export default function ProductLoading() {
  return (
    <PageSkeleton>
      <ProductPageSkeleton />
    </PageSkeleton>
  );
}
