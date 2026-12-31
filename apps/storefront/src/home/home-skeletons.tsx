import { ProductCardSkeleton } from '../catalog/catalog-skeletons';
import { LoadingArea, Skeleton } from '../ui/skeleton';
import {
  CATEGORY_GRID_CLASS,
  CATEGORY_PICTURE_CLASS,
  DEPARTMENT_GRID_CLASS,
  DEPARTMENT_PRODUCT_COUNT,
  HERO_HEIGHT_CLASS,
} from './home-layout';

/** Only for the moment between a tap on a link to the home page and the server's answer. */
export function HeroSkeleton() {
  return (
    <LoadingArea label="Loading the home page">
      <Skeleton className={`${HERO_HEIGHT_CLASS} rounded-none`} />
    </LoadingArea>
  );
}

const CATEGORY_COUNT = 8;

export function CategoryTilesSkeleton({ title }: { title: string }) {
  return (
    <div>
      <h2 className="mb-3 text-3xl">{title}</h2>
      <LoadingArea label="Loading categories" className={CATEGORY_GRID_CLASS}>
        {Array.from({ length: CATEGORY_COUNT }, (_, index) => (
          <div key={index}>
            <Skeleton className={CATEGORY_PICTURE_CLASS} />
            <Skeleton className="mx-auto my-0.5 h-3 w-2/3 sm:my-1 sm:h-3.5" />
          </div>
        ))}
      </LoadingArea>
    </div>
  );
}

export function DepartmentTabsSkeleton() {
  return (
    <LoadingArea label="Loading new products">
      <div className="mb-3 flex min-h-control items-center gap-x-5 sm:gap-x-7">
        <Skeleton className="h-6 w-20 sm:w-28" />
        <Skeleton className="h-6 w-20 sm:w-28" />
        <Skeleton className="h-6 w-16 sm:w-24" />
        <Skeleton className="h-6 w-20 sm:w-28" />
      </div>
      <div className={DEPARTMENT_GRID_CLASS}>
        {Array.from({ length: DEPARTMENT_PRODUCT_COUNT }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
      <Skeleton className="mt-5 h-11 w-32 rounded-full" />
    </LoadingArea>
  );
}
