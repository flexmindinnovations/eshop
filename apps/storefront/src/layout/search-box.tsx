'use client';

import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  Suspense,
  use,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FocusEvent,
} from 'react';
import type { ProductCard } from '@eshop/shared-types';
import { fetchSuggestions } from '../catalog/api';
import { buildProductsHref } from '../catalog/product-filters';
import { ProductPrice } from '../catalog/product-price';
import { ProductVisual } from '../catalog/product-visual';
import { cn } from '../core/cn';
import { useReportPending } from '../core/pending-navigation';
import { Button } from '../ui/button';
import { NAVIGATION_TYPE } from '../ui/page-transition';
import type { Department } from './department';

const TYPING_PAUSE_MS = 200;

const suggestionClass =
  'flex min-h-control cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 data-[selected=true]:bg-primary-subtle data-[selected=true]:text-on-primary-subtle';

/** Product search. Suggests products while typing, and searching in one department only. */
export function SearchBox({
  departments,
}: {
  departments: Promise<Department[]>;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [isListOpen, setIsListOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<ProductCard[]>([]);

  const [isPending, startTransition] = useTransition();
  useReportPending(isPending);

  const search = text.trim();

  useEffect(() => {
    if (search === '') {
      return;
    }
    const request = new AbortController();
    // Wait for a pause, so not every key press asks the API.
    const timer = setTimeout(async () => {
      try {
        setSuggestions(await fetchSuggestions(search, request.signal));
      } catch {
        // Suggestions are optional. Searching still works without them.
        if (!request.signal.aborted) {
          setSuggestions([]);
        }
      }
    }, TYPING_PAUSE_MS);

    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [search]);

  function goTo(href: string) {
    setIsListOpen(false);
    inputRef.current?.blur();
    startTransition(() =>
      router.push(href, { transitionTypes: [NAVIGATION_TYPE] }),
    );
  }

  function searchAll() {
    if (search === '') {
      inputRef.current?.focus();
      return;
    }
    goTo(buildProductsHref({ search }));
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsListOpen(false);
    }
  }

  const isListVisible = isListOpen && search !== '';

  return (
    <Command
      role="search"
      // The API already matched the products, so cmdk must not filter them again.
      shouldFilter={false}
      label="Search products"
      className="relative w-full"
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setIsListOpen(false);
        }
        // Without the list there is no highlighted suggestion, so search for the text.
        if (
          event.key === 'Enter' &&
          !isListVisible &&
          event.target === inputRef.current
        ) {
          event.preventDefault();
          searchAll();
        }
      }}
    >
      <div className="flex h-control items-center rounded-full bg-surface-sunken outline-offset-2 has-[input:focus-visible]:outline-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search"
          onClick={searchAll}
        >
          <Search aria-hidden="true" className="size-5" />
        </Button>
        <Command.Input
          ref={inputRef}
          value={text}
          onValueChange={(value) => {
            setText(value);
            setIsListOpen(true);
          }}
          onFocus={() => setIsListOpen(true)}
          maxLength={200}
          enterKeyHint="search"
          aria-expanded={isListVisible}
          placeholder="Search for products and brands"
          className="h-full min-w-0 flex-1 rounded-full bg-transparent pr-4 pl-1 pointer-coarse:text-lg focus-visible:shadow-none focus-visible:outline-none placeholder:text-foreground-muted"
        />
      </div>

      <Command.List
        label="Suggestions"
        hidden={!isListVisible}
        className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-border bg-surface-raised p-2 text-foreground shadow-xl"
      >
        {/* First, so that Enter searches for the text as typed. */}
        <Command.Item
          value="search-for-text"
          className={suggestionClass}
          onSelect={searchAll}
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">Search for “{search}”</span>
        </Command.Item>
        {suggestions.map((product) => (
          <Command.Item
            key={product.slug}
            value={product.slug}
            className={suggestionClass}
            onSelect={() => goTo(`/products/${product.slug}`)}
          >
            <ProductVisual
              productSlug={product.slug}
              imageUrl={product.image_url}
              colour={product.colours[0]}
              className="size-10 shrink-0 rounded-lg"
            />
            <span className="min-w-0 flex-1 truncate">{product.name}</span>
            <ProductPrice
              pricePaise={product.price_paise}
              compareAtPricePaise={null}
              isLowest={product.has_price_range}
            />
          </Command.Item>
        ))}
        <Suspense fallback={null}>
          <DepartmentSuggestions
            departments={departments}
            search={search}
            onChoose={goTo}
          />
        </Suspense>
      </Command.List>
    </Command>
  );
}

/** Links that search for the same text in one department only. */
function DepartmentSuggestions({
  departments,
  search,
  onChoose,
}: {
  departments: Promise<Department[]>;
  search: string;
  onChoose: (href: string) => void;
}) {
  return (
    <>
      {use(departments).map(({ category }) => (
        <Command.Item
          key={category.slug}
          value={`in-${category.slug}`}
          className={cn(suggestionClass, 'text-foreground-muted')}
          onSelect={() =>
            onChoose(buildProductsHref({ search, category: category.slug }))
          }
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">
            “{search}” in {category.name}
          </span>
        </Command.Item>
      ))}
    </>
  );
}
