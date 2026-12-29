'use client';

import { Menu, Search, X } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { CategorySummary } from '@eshop/shared-types';
import { CartButton } from '../cart/cart-button';
import { buildProductsHref } from '../catalog/product-filters';
import { iconButton } from '../ui/button-styles';

interface NavbarProps {
  /** Top-level categories. Empty when the API could not be reached. */
  departments: CategorySummary[];
}

export function Navbar({ departments }: NavbarProps) {
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const currentCategory = useSearchParams().get('category');

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && isMenuOpen) {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  }

  return (
    <header
      className="sticky top-3 z-40 mx-auto mt-3 w-full max-w-7xl px-3 sm:px-gutter"
      onKeyDown={handleKeyDown}
    >
      <div className="glass-strong rounded-2xl px-3 py-2 sm:px-5">
        <div className="flex items-center gap-2 lg:gap-6">
          <Link
            href="/"
            className="tap-target inline-flex items-center rounded-lg font-heading text-xl font-bold"
          >
            eShop<span className="sr-only"> home</span>
          </Link>

          <nav aria-label="Departments" className="hidden lg:block">
            <ul className="flex items-center">
              <DepartmentLinks
                departments={departments}
                currentCategory={currentCategory}
              />
            </ul>
          </nav>

          <div className="ml-auto hidden w-64 md:block">
            <SearchForm />
          </div>

          <div className="ml-auto flex items-center md:ml-0">
            <CartButton />
            <button
              ref={menuButtonRef}
              type="button"
              className={`${iconButton} lg:hidden`}
              aria-expanded={isMenuOpen}
              aria-controls={menuId}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
        </div>

        <div id={menuId} hidden={!isMenuOpen} className="lg:hidden">
          <div className="border-t border-border pt-3 pb-1">
            <div className="mb-2 md:hidden">
              <SearchForm onSearch={closeMenu} />
            </div>
            <nav aria-label="Menu">
              <ul>
                <DepartmentLinks
                  departments={departments}
                  currentCategory={currentCategory}
                  onNavigate={closeMenu}
                />
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

function DepartmentLinks({
  departments,
  currentCategory,
  onNavigate,
}: NavbarProps & { currentCategory: string | null; onNavigate?: () => void }) {
  const isShopAllCurrent =
    usePathname() === '/products' && currentCategory === null;
  const linkClass =
    'flex min-h-11 items-center rounded-lg px-3 font-medium hover:underline aria-[current=page]:font-bold aria-[current=page]:underline';

  return (
    <>
      <li>
        <Link
          href="/products"
          aria-current={isShopAllCurrent ? 'page' : undefined}
          className={linkClass}
          onClick={onNavigate}
        >
          Shop all
        </Link>
      </li>
      {departments.map((department) => (
        <li key={department.slug}>
          <Link
            href={buildProductsHref({ category: department.slug })}
            aria-current={
              currentCategory === department.slug ? 'page' : undefined
            }
            className={linkClass}
            onClick={onNavigate}
          >
            {department.name}
          </Link>
        </li>
      ))}
    </>
  );
}

function SearchForm({ onSearch }: { onSearch?: () => void }) {
  return (
    <Form
      action="/products"
      role="search"
      className="relative"
      onSubmit={onSearch}
    >
      <input
        type="search"
        name="q"
        required
        maxLength={200}
        aria-label="Search products"
        placeholder="Search products"
        className="tap-target w-full rounded-xl border border-border-strong bg-surface-raised pr-12 pl-4 placeholder:text-foreground-muted"
      />
      <button
        type="submit"
        aria-label="Search"
        className={`${iconButton} absolute top-0 right-0`}
      >
        <Search aria-hidden="true" className="size-5" />
      </button>
    </Form>
  );
}
