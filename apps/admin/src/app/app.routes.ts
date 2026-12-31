import { Route } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const appRoutes: Route[] = [
  {
    path: 'sign-in',
    title: 'Sign in | eShop admin',
    loadComponent: () =>
      import('./auth/sign-in-page').then((file) => file.SignInPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((file) => file.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'orders' },
      {
        path: 'orders',
        title: 'Orders | eShop admin',
        loadComponent: () =>
          import('./orders/orders-page').then((file) => file.OrdersPage),
      },
      {
        path: 'orders/:id',
        title: 'Order | eShop admin',
        loadComponent: () =>
          import('./orders/order-page').then((file) => file.OrderPage),
      },
      {
        path: 'products',
        title: 'Products | eShop admin',
        loadComponent: () =>
          import('./products/products-page').then((file) => file.ProductsPage),
      },
      {
        path: 'products/new',
        title: 'New product | eShop admin',
        loadComponent: () =>
          import('./products/new-product-page').then(
            (file) => file.NewProductPage,
          ),
      },
      {
        path: 'products/:id',
        title: 'Product | eShop admin',
        loadComponent: () =>
          import('./products/product-page').then((file) => file.ProductPage),
      },
      {
        path: 'inventory',
        title: 'Inventory | eShop admin',
        loadComponent: () =>
          import('./inventory/inventory-page').then(
            (file) => file.InventoryPage,
          ),
      },
      {
        path: 'home-page',
        title: 'Home page | eShop admin',
        loadComponent: () =>
          import('./pages/home-page').then((file) => file.HomePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
