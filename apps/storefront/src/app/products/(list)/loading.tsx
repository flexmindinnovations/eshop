import { ProductListSkeleton } from '../../../catalog/catalog-skeletons';
import { SkeletonTransition } from '../../../ui/page-transition';

export default function ProductsLoading() {
  return (
    <SkeletonTransition>
      <ProductListSkeleton />
    </SkeletonTransition>
  );
}
