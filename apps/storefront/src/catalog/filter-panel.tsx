'use client';

import { ChevronDown } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import type { ProductFacets } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { secondaryButton } from '../ui/button-styles';
import { toggleValue, type ProductFilters } from './product-filters';
import { getSwatchColour } from './swatch-colours';

interface FilterPanelProps {
  filters: ProductFilters;
  facets: ProductFacets;
  onChange: (filters: ProductFilters) => void;
}

export function FilterPanel({ filters, facets, onChange }: FilterPanelProps) {
  return (
    <div className="divide-y divide-border">
      <FilterSection title="Category" isInitiallyOpen>
        <CategoryFilter filters={filters} facets={facets} onChange={onChange} />
      </FilterSection>

      <FilterSection title="Price" isInitiallyOpen>
        <PriceFilter filters={filters} facets={facets} onChange={onChange} />
      </FilterSection>

      <FilterSection title="Availability" isInitiallyOpen>
        <FilterCheckbox
          label="In stock"
          count={facets.in_stock_count}
          isChecked={filters.inStock}
          onToggle={() => onChange({ ...filters, inStock: !filters.inStock })}
        />
      </FilterSection>

      {facets.brands.length > 0 && (
        <FilterSection title="Brand" isInitiallyOpen>
          {facets.brands.map((brand) => (
            <FilterCheckbox
              key={brand.value}
              label={brand.value}
              count={brand.count}
              isChecked={filters.brands.includes(brand.value)}
              onToggle={() =>
                onChange({
                  ...filters,
                  brands: toggleValue(filters.brands, brand.value),
                })
              }
            />
          ))}
        </FilterSection>
      )}

      {facets.options.map((facet) => {
        const isColour = facet.name === 'Colour';
        const hasSelection = facet.values.some((value) =>
          filters.options.includes(`${facet.name}:${value.value}`),
        );
        return (
          <FilterSection
            key={facet.name}
            title={facet.name}
            isInitiallyOpen={isColour || hasSelection}
          >
            {facet.values.map((value) => {
              const option = `${facet.name}:${value.value}`;
              return (
                <FilterCheckbox
                  key={option}
                  label={value.value}
                  count={value.count}
                  swatchColour={
                    isColour ? getSwatchColour(value.value) : undefined
                  }
                  isChecked={filters.options.includes(option)}
                  onToggle={() =>
                    onChange({
                      ...filters,
                      options: toggleValue(filters.options, option),
                    })
                  }
                />
              );
            })}
          </FilterSection>
        );
      })}
    </div>
  );
}

function FilterSection({
  title,
  isInitiallyOpen,
  children,
}: {
  title: string;
  isInitiallyOpen: boolean;
  children: ReactNode;
}) {
  // Kept from the first render, so clearing the last checkbox does not close the section.
  const [isOpenAtStart] = useState(isInitiallyOpen);

  return (
    <details open={isOpenAtStart} className="group py-1">
      <summary className="tap-target flex cursor-pointer list-none items-center justify-between rounded-lg font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          aria-hidden="true"
          className="size-5 transition-transform group-open:rotate-180"
        />
      </summary>
      <fieldset className="pb-3">
        <legend className="sr-only">{title}</legend>
        {children}
      </fieldset>
    </details>
  );
}

function FilterCheckbox({
  label,
  count,
  isChecked,
  onToggle,
  swatchColour,
}: {
  label: string;
  count: number;
  isChecked: boolean;
  onToggle: () => void;
  swatchColour?: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-primary"
        checked={isChecked}
        onChange={onToggle}
      />
      {swatchColour !== undefined && (
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded-full border border-border-strong"
          style={{ backgroundColor: swatchColour }}
        />
      )}
      <span className="flex-1">{label}</span>
      <span className="price text-sm text-foreground-muted">
        {count}
        <span className="sr-only"> {count === 1 ? 'product' : 'products'}</span>
      </span>
    </label>
  );
}

function CategoryFilter({ filters, facets, onChange }: FilterPanelProps) {
  const groupName = useId();
  const selected = facets.categories.find(
    (category) => category.slug === filters.category,
  );
  // Show the subcategories of the open department only.
  const openDepartment = selected?.parent_slug ?? selected?.slug;
  const departments = facets.categories.filter(
    (category) => category.parent_slug === null,
  );

  function selectCategory(slug: string | null) {
    // Brands, sizes and colours rarely carry over to another category, so clear them.
    onChange({ ...filters, category: slug, brands: [], options: [] });
  }

  return (
    <>
      <CategoryRadio
        groupName={groupName}
        label="All products"
        isChecked={filters.category === null}
        onSelect={() => selectCategory(null)}
      />
      {departments.map((department) => (
        <div key={department.slug}>
          <CategoryRadio
            groupName={groupName}
            label={department.name}
            count={department.count}
            isChecked={filters.category === department.slug}
            onSelect={() => selectCategory(department.slug)}
          />
          {department.slug === openDepartment && (
            <div className="pl-8">
              {facets.categories
                .filter((category) => category.parent_slug === department.slug)
                .map((category) => (
                  <CategoryRadio
                    key={category.slug}
                    groupName={groupName}
                    label={category.name}
                    count={category.count}
                    isChecked={filters.category === category.slug}
                    onSelect={() => selectCategory(category.slug)}
                  />
                ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

function CategoryRadio({
  groupName,
  label,
  count,
  isChecked,
  onSelect,
}: {
  groupName: string;
  label: string;
  count?: number;
  isChecked: boolean;
  onSelect: () => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="radio"
        name={groupName}
        className="size-5 shrink-0 accent-primary"
        checked={isChecked}
        onChange={onSelect}
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="price text-sm text-foreground-muted">
          {count}
          <span className="sr-only">
            {' '}
            {count === 1 ? 'product' : 'products'}
          </span>
        </span>
      )}
    </label>
  );
}

function toInputText(rupees: number | null): string {
  return rupees === null ? '' : String(rupees);
}

function readRupees(text: string): number | null {
  return text === '' ? null : Number(text);
}

function PriceFilter({ filters, facets, onChange }: FilterPanelProps) {
  const errorId = useId();
  const [minText, setMinText] = useState(toInputText(filters.minRupees));
  const [maxText, setMaxText] = useState(toInputText(filters.maxRupees));
  const [hasError, setHasError] = useState(false);

  // When the filters change elsewhere, such as "Clear all", show the new values here.
  const [shownMin, setShownMin] = useState(filters.minRupees);
  const [shownMax, setShownMax] = useState(filters.maxRupees);
  if (shownMin !== filters.minRupees || shownMax !== filters.maxRupees) {
    setShownMin(filters.minRupees);
    setShownMax(filters.maxRupees);
    setMinText(toInputText(filters.minRupees));
    setMaxText(toInputText(filters.maxRupees));
    setHasError(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const minRupees = readRupees(minText);
    const maxRupees = readRupees(maxText);
    if (minRupees !== null && maxRupees !== null && minRupees > maxRupees) {
      setHasError(true);
      return;
    }
    setHasError(false);
    onChange({ ...filters, minRupees, maxRupees });
  }

  const inputClass =
    'price tap-target w-full rounded-xl border border-border-strong bg-surface-raised px-3 text-foreground';

  return (
    <form onSubmit={handleSubmit}>
      {facets.price !== null && (
        <p className="price mb-2 text-sm text-foreground-muted">
          {formatPrice(facets.price.min_paise)} to{' '}
          {formatPrice(facets.price.max_paise)}
        </p>
      )}
      <div className="flex items-end gap-2">
        <label className="flex-1 text-sm">
          Min ₹
          <input
            type="text"
            inputMode="numeric"
            maxLength={8}
            className={inputClass}
            value={minText}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(event) =>
              setMinText(event.target.value.replace(/\D/g, ''))
            }
          />
        </label>
        <label className="flex-1 text-sm">
          Max ₹
          <input
            type="text"
            inputMode="numeric"
            maxLength={8}
            className={inputClass}
            value={maxText}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(event) =>
              setMaxText(event.target.value.replace(/\D/g, ''))
            }
          />
        </label>
      </div>
      <button type="submit" className={`${secondaryButton} mt-2 w-full`}>
        Apply<span className="sr-only"> price range</span>
      </button>
      {hasError && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 rounded-lg bg-danger-subtle px-3 py-2 text-sm text-danger"
        >
          The minimum price is higher than the maximum.
        </p>
      )}
    </form>
  );
}
