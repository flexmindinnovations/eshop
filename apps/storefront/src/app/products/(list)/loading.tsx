import { ProductListSkeleton } from '../../../catalog/catalog-skeletons';
import { PageSkeleton } from '../../../ui/page-skeleton';

export default function ProductsLoading() {
  return (
    <PageSkeleton>
      <ProductListSkeleton />
    </PageSkeleton>
  );
}
