'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import type { ProductFacets } from '@eshop/shared-types';
import { cn } from '../core/cn';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../ui/accordion';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Slider } from '../ui/slider';
import { toggleValue, type ProductFilters } from './product-filters';
import { getSwatchColour } from './swatch-colours';

interface FilterPanelProps {
  filters: ProductFilters;
  facets: ProductFacets;
  onChange: (filters: ProductFilters) => void;
}

const ALWAYS_OPEN = ['Category', 'Price', 'Colour'];

export function FilterPanel({ filters, facets, onChange }: FilterPanelProps) {
  // Set once, so clearing the last checkbox in a section does not close it.
  const [sectionsOpenAtStart] = useState(() => {
    const namesInUse = filters.options.map((option) => option.split(':')[0]);
    if (filters.brands.length > 0) {
      namesInUse.push('Brand');
    }
    if (filters.onSale || filters.inStock) {
      namesInUse.push('Offers and stock');
    }
    return [...ALWAYS_OPEN, ...namesInUse];
  });

  return (
    <Accordion type="multiple" defaultValue={sectionsOpenAtStart}>
      <FilterSection title="Category">
        <CategoryFilter filters={filters} facets={facets} onChange={onChange} />
      </FilterSection>

      <FilterSection title="Price">
        <PriceFilter filters={filters} facets={facets} onChange={onChange} />
      </FilterSection>

      <FilterSection title="Offers and stock">
        <FilterCheckbox
          label="On offer"
          count={facets.on_sale_count}
          isChecked={filters.onSale}
          onToggle={() => onChange({ ...filters, onSale: !filters.onSale })}
        />
        <FilterCheckbox
          label="In stock"
          count={facets.in_stock_count}
          isChecked={filters.inStock}
          onToggle={() => onChange({ ...filters, inStock: !filters.inStock })}
        />
      </FilterSection>

      {facets.brands.length > 0 && (
        <FilterSection title="Brand">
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

      {facets.options.map((facet) => (
        <FilterSection key={facet.name} title={facet.name}>
          <OptionFilter facet={facet} filters={filters} onChange={onChange} />
        </FilterSection>
      ))}
    </Accordion>
  );
}

const VALUES_SHOWN_AT_FIRST = 6;

/** Checkboxes for one option, such as every colour. Long lists start shortened. */
function OptionFilter({
  facet,
  filters,
  onChange,
}: {
  facet: ProductFacets['options'][number];
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
}) {
  const [isShowingAll, setIsShowingAll] = useState(false);

  // Values in use always show, so they can be cleared here.
  const shownValues = facet.values.filter(
    (value, index) =>
      isShowingAll ||
      index < VALUES_SHOWN_AT_FIRST ||
      filters.options.includes(`${facet.name}:${value.value}`),
  );

  return (
    <>
      {shownValues.map((value) => {
        const option = `${facet.name}:${value.value}`;
        return (
          <FilterCheckbox
            key={option}
            label={value.value}
            count={value.count}
            swatchColour={
              facet.name === 'Colour' ? getSwatchColour(value.value) : undefined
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
      {facet.values.length > VALUES_SHOWN_AT_FIRST && (
        <Button
          variant="link"
          size="text"
          aria-expanded={isShowingAll}
          onClick={() => setIsShowingAll(!isShowingAll)}
        >
          {isShowingAll ? 'Show fewer' : `Show all ${facet.values.length}`}
          <span className="sr-only">, {facet.name}</span>
        </Button>
      )}
    </>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={title}>
      <AccordionTrigger>{title}</AccordionTrigger>
      <AccordionContent>{children}</AccordionContent>
    </AccordionItem>
  );
}

function ResultCount({ count }: { count: number }) {
  return (
    <span className="price text-sm text-foreground-muted">
      {count}
      <span className="sr-only"> {count === 1 ? 'product' : 'products'}</span>
    </span>
  );
}

const rowClass =
  'flex min-h-control cursor-pointer items-center gap-3 rounded-md transition-[color,opacity] hover:text-foreground-muted';
// A filter without products stays in its place, so the column does not jump.
const emptyRowClass = 'cursor-default opacity-50 hover:text-foreground';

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
  // A picked filter can always be cleared.
  const isEmpty = count === 0 && !isChecked;

  return (
    <label className={cn(rowClass, isEmpty && emptyRowClass)}>
      <Checkbox
        checked={isChecked}
        disabled={isEmpty}
        onCheckedChange={onToggle}
      />
      {swatchColour !== undefined && (
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded-full border border-border-strong"
          style={{ backgroundColor: swatchColour }}
        />
      )}
      <span className="flex-1">{label}</span>
      <ResultCount count={count} />
    </label>
  );
}

// Radix needs a text value for every radio button, also for "no category".
const ALL_CATEGORIES = 'all';

function CategoryFilter({ filters, facets, onChange }: FilterPanelProps) {
  const selected = facets.categories.find(
    (category) => category.slug === filters.category,
  );
  // Show the subcategories of the open department only.
  const openDepartment = selected?.parent_slug ?? selected?.slug;
  const departments = facets.categories.filter(
    (category) => category.parent_slug === null,
  );

  function selectCategory(value: string) {
    // Brands, sizes and colours rarely carry over to another category, so clear them.
    onChange({
      ...filters,
      category: value === ALL_CATEGORIES ? null : value,
      brands: [],
      options: [],
    });
  }

  return (
    <RadioGroup
      aria-label="Category"
      value={filters.category ?? ALL_CATEGORIES}
      onValueChange={selectCategory}
    >
      <CategoryRadio value={ALL_CATEGORIES} label="All products" />
      {departments.map((department) => (
        <div key={department.slug}>
          <CategoryRadio
            value={department.slug}
            isSelected={department.slug === filters.category}
            label={department.name}
            count={department.count}
          />
          {department.slug === openDepartment && (
            <div className="pl-7">
              {facets.categories
                .filter((category) => category.parent_slug === department.slug)
                .map((category) => (
                  <CategoryRadio
                    key={category.slug}
                    value={category.slug}
                    isSelected={category.slug === filters.category}
                    label={category.name}
                    count={category.count}
                  />
                ))}
            </div>
          )}
        </div>
      ))}
    </RadioGroup>
  );
}

function CategoryRadio({
  value,
  label,
  count,
  isSelected = false,
}: {
  value: string;
  label: string;
  count?: number;
  isSelected?: boolean;
}) {
  const isEmpty = count === 0 && !isSelected;

  return (
    <label className={cn(rowClass, isEmpty && emptyRowClass)}>
      <RadioGroupItem value={value} disabled={isEmpty} />
      <span className="flex-1">{label}</span>
      {count !== undefined && <ResultCount count={count} />}
    </label>
  );
}

function toInputText(rupees: number | null): string {
  return rupees === null ? '' : String(rupees);
}

function readRupees(text: string): number | null {
  return text === '' ? null : Number(text);
}

function formatRupees(rupees: number): string {
  return `₹${rupees.toLocaleString('en-IN')}`;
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

  function applyPrices(minRupees: number | null, maxRupees: number | null) {
    if (minRupees !== null && maxRupees !== null && minRupees > maxRupees) {
      setHasError(true);
      return;
    }
    setHasError(false);
    onChange({ ...filters, minRupees, maxRupees });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    applyPrices(readRupees(minText), readRupees(maxText));
  }

  return (
    <form onSubmit={handleSubmit}>
      {facets.price !== null && (
        <PriceSlider
          lowest={Math.floor(facets.price.min_paise / 100)}
          highest={Math.ceil(facets.price.max_paise / 100)}
          min={readRupees(minText)}
          max={readRupees(maxText)}
          onMove={(min, max) => {
            setMinText(toInputText(min));
            setMaxText(toInputText(max));
          }}
          onRelease={applyPrices}
        />
      )}
      <div className="flex items-end gap-2">
        <label className="flex-1 text-sm">
          Min ₹
          <Input
            inputMode="numeric"
            maxLength={8}
            className="price mt-1.5"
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
          <Input
            inputMode="numeric"
            maxLength={8}
            className="price mt-1.5"
            value={maxText}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(event) =>
              setMaxText(event.target.value.replace(/\D/g, ''))
            }
          />
        </label>
        <Button type="submit" variant="outline" className="px-3">
          Go<span className="sr-only">, apply price range</span>
        </Button>
      </div>
      {hasError && (
        <Alert id={errorId} role="alert" variant="danger" className="mt-2">
          The minimum price is higher than the maximum.
        </Alert>
      )}
    </form>
  );
}

interface PriceSliderProps {
  lowest: number;
  highest: number;
  /** Null when the shopper has not set this end. */
  min: number | null;
  max: number | null;
  onMove: (min: number | null, max: number | null) => void;
  onRelease: (min: number | null, max: number | null) => void;
}

function PriceSlider({
  lowest,
  highest,
  min,
  max,
  onMove,
  onRelease,
}: PriceSliderProps) {
  if (lowest >= highest) {
    return null;
  }

  function clamp(rupees: number): number {
    return Math.min(Math.max(rupees, lowest), highest);
  }

  // A thumb at the very end means "no limit" on that side.
  function toLimits(values: number[]): [number | null, number | null] {
    return [
      values[0] <= lowest ? null : values[0],
      values[1] >= highest ? null : values[1],
    ];
  }

  const start = clamp(min ?? lowest);
  const end = Math.max(start, clamp(max ?? highest));

  return (
    <div className="mb-3">
      <Slider
        min={lowest}
        max={highest}
        step={1}
        value={[start, end]}
        thumbLabels={['Minimum price', 'Maximum price']}
        formatValue={formatRupees}
        onValueChange={(values) => onMove(...toLimits(values))}
        onValueCommit={(values) => onRelease(...toLimits(values))}
      />
      <p className="price flex justify-between text-sm text-foreground-muted">
        <span>{formatRupees(start)}</span>
        <span>{formatRupees(end)}</span>
      </p>
    </div>
  );
}
