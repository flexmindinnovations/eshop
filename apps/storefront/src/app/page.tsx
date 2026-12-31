import { fetchCategories, fetchProducts } from '../catalog/api';
import { buildProductsHref, EMPTY_FILTERS } from '../catalog/product-filters';
import { ProductShelf } from '../catalog/product-shelf';
import { BudgetLinks } from '../home/budget-links';
import { CategoryStrip } from '../home/category-strip';
import { HeroCarousel } from '../home/hero-carousel';
import { groupByDepartment } from '../layout/department';
import { RecentlyViewed } from '../saved/recently-viewed';

const SHELF_SIZE = 12;

export default async function HomePage() {
  const departments = groupByDepartment(await fetchCategories());
  const [offers, ...departmentListings] = await Promise.all([
    fetchProducts({ ...EMPTY_FILTERS, onSale: true }, SHELF_SIZE),
    ...departments.map((department) =>
      fetchProducts(
        { ...EMPTY_FILTERS, category: department.category.slug },
        SHELF_SIZE,
      ),
    ),
  ]);

  return (
    <div className="page-width space-y-4 py-4">
      <h1 className="sr-only">eShop, the online store</h1>
      <CategoryStrip departments={departments} />
      <HeroCarousel />
      <ProductShelf
        title="On offer now"
        products={offers.items}
        href={buildProductsHref({ onSale: true })}
      />
      <RecentlyViewed />
      {departments.map((department, index) => (
        <ProductShelf
          key={department.category.slug}
          title={department.category.name}
          products={departmentListings[index].items}
          href={buildProductsHref({ category: department.category.slug })}
        />
      ))}
      <BudgetLinks />
    </div>
  );
}
