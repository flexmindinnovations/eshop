import { ProductShelfSkeleton } from '../../catalog/catalog-skeletons';
import { CategoryTilesSkeleton, HeroSkeleton } from '../../home/home-skeletons';
import { PageSkeleton } from '../../ui/page-skeleton';

/** Shows the usual start of the page. Staff may have arranged it differently. */
export default function HomeLoading() {
  return (
    <PageSkeleton>
      <HeroSkeleton />
      <div className="page-width space-y-section pt-5 pb-section">
        <CategoryTilesSkeleton title="Shop by category" />
        <ProductShelfSkeleton title="On offer now" />
      </div>
    </PageSkeleton>
  );
}
