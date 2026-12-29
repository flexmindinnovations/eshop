'use client';

import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FocusEvent } from 'react';
import type { ProductCard } from '@eshop/shared-types';
import { fetchSuggestions } from '../catalog/api';
import { buildProductsHref } from '../catalog/product-filters';
import { ProductPrice } from '../catalog/product-price';
import { ProductVisual } from '../catalog/product-visual';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import type { Department } from './department';

const TYPING_PAUSE_MS = 200;
// Radix needs a text value for every choice, also for "no category".
const EVERYWHERE = 'all';

const suggestionClass =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 data-[selected=true]:bg-primary-subtle data-[selected=true]:text-on-primary-subtle';

/** Product search with a department choice and suggestions while typing. */
export function SearchBox({ departments }: { departments: Department[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [scope, setScope] = useState(EVERYWHERE);
  const [isListOpen, setIsListOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<ProductCard[]>([]);

  const search = text.trim();
  const category = scope === EVERYWHERE ? null : scope;

  useEffect(() => {
    if (search === '') {
      return;
    }
    const request = new AbortController();
    // Wait for a pause, so not every key press asks the API.
    const timer = setTimeout(async () => {
      try {
        setSuggestions(
          await fetchSuggestions(search, category, request.signal),
        );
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
  }, [search, category]);

  function goTo(href: string) {
    setIsListOpen(false);
    inputRef.current?.blur();
    router.push(href);
  }

  function searchAll() {
    if (search === '') {
      inputRef.current?.focus();
      return;
    }
    goTo(buildProductsHref({ search, category }));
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
      <div className="flex h-12 rounded-lg border-2 border-primary bg-surface-raised">
        <Select value={scope} onValueChange={setScope}>
          <SelectTrigger
            aria-label="Search in"
            className="hidden h-full max-w-40 rounded-r-none rounded-l-md border-0 border-r border-border bg-surface-sunken text-sm md:flex"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EVERYWHERE}>All departments</SelectItem>
            {departments.map((department) => (
              <SelectItem
                key={department.category.slug}
                value={department.category.slug}
              >
                {department.category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
          className="min-w-0 flex-1 rounded-md bg-transparent px-3 placeholder:text-foreground-muted"
        />
        <Button
          size="icon"
          aria-label="Search"
          className="-my-0.5 -mr-0.5 h-12 w-14 rounded-l-none"
          onClick={searchAll}
        >
          <Search aria-hidden="true" className="size-5" />
        </Button>
      </div>

      <Command.List
        label="Suggestions"
        hidden={!isListVisible}
        className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-xl border border-border bg-surface-raised p-2 text-foreground shadow-xl"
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
              className="size-11 shrink-0 rounded-md"
            />
            <span className="min-w-0 flex-1 truncate">{product.name}</span>
            <ProductPrice
              pricePaise={product.price_paise}
              compareAtPricePaise={null}
              isLowest={product.has_price_range}
            />
          </Command.Item>
        ))}
      </Command.List>
    </Command>
  );
}
