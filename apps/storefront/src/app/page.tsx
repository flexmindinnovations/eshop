import {
  fetchCategories,
  fetchProducts,
  fetchProductsBySlug,
} from '../catalog/api';
import { buildProductsHref, EMPTY_FILTERS } from '../catalog/product-filters';
import { ProductShelf } from '../catalog/product-shelf';
import { BudgetLinks } from '../home/budget-links';
import { CategoryTiles } from '../home/category-tiles';
import { CookwareStage } from '../home/cookware-stage';
import { DepartmentTabs } from '../home/department-tabs';
import { HERO_SCENES, matchScenesToProducts } from '../home/hero-scenes';
import { HeroStage } from '../home/hero-stage';
import { groupByDepartment } from '../layout/department';
import { RecentlyViewed } from '../saved/recently-viewed';
import { PageTransition } from '../ui/page-transition';

const OFFER_COUNT = 12;
// One row on a wide screen.
const DEPARTMENT_PRODUCT_COUNT = 6;

export default async function HomePage() {
  const departments = groupByDepartment(await fetchCategories());
  const [heroProducts, offers, departmentProducts] = await Promise.all([
    fetchProductsBySlug(HERO_SCENES.map((scene) => scene.productSlug)),
    fetchProducts({ ...EMPTY_FILTERS, onSale: true }, OFFER_COUNT),
    Promise.all(
      departments.map(async ({ category }) => {
        const listing = await fetchProducts(
          { ...EMPTY_FILTERS, category: category.slug },
          DEPARTMENT_PRODUCT_COUNT,
        );
        return {
          slug: category.slug,
          name: category.name,
          products: listing.items,
        };
      }),
    ),
  ]);

  return (
    <PageTransition>
      <HeroStage scenes={matchScenesToProducts(HERO_SCENES, heroProducts)} />
      <div className="page-width space-y-section pt-5 pb-section">
        <CategoryTiles departments={departments} />
        <ProductShelf
          title="On offer now"
          products={offers.items}
          href={buildProductsHref({ onSale: true })}
        />
      </div>
      <CookwareStage />
      <div className="page-width space-y-section py-section">
        <DepartmentTabs departments={departmentProducts} />
        <RecentlyViewed />
        <BudgetLinks />
      </div>
    </PageTransition>
  );
}
