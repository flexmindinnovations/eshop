import { ProductPageSkeleton } from '../../../catalog/product-page-skeleton';
import { SkeletonTransition } from '../../../ui/page-transition';

export default function ProductLoading() {
  return (
    <SkeletonTransition>
      <ProductPageSkeleton />
    </SkeletonTransition>
  );
}
