import { httpResource } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { LucideArrowUp, LucideX } from '@lucide/angular';
import type { AdminProductList, PageProduct } from '@eshop/shared-types';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ErrorNotice } from '../ui/error-notice';

const SUGGESTION_COUNT = 8;
const TYPING_PAUSE_MS = 250;

/** Finds products that are on sale and keeps the chosen ones in order. */
@Component({
  selector: 'admin-product-picker',
  imports: [
    ErrorNotice,
    LucideArrowUp,
    LucideX,
    MatAutocompleteModule,
    MatButtonModule,
    MatInputModule,
  ],
  templateUrl: './product-picker.html',
})
export class ProductPicker {
  private readonly apiUrl = inject(API_URL);
  private readonly injector = inject(Injector);

  readonly listLabel = input.required<string>();
  readonly searchLabel = input.required<string>();
  readonly max = input.required<number>();
  readonly products = model.required<PageProduct[]>();

  protected readonly text = signal('');
  private readonly search = signal('');
  private readonly searchBox =
    viewChild<ElementRef<HTMLInputElement>>('searchBox');

  protected readonly errorMessage = errorMessage;
  protected readonly isFull = computed(
    () => this.products().length >= this.max(),
  );

  protected readonly results = httpResource<AdminProductList>(() => ({
    url: `${this.apiUrl}/admin/products`,
    params: {
      status: 'ACTIVE',
      page_size: SUGGESTION_COUNT,
      ...(this.search() === '' ? {} : { q: this.search() }),
    },
  }));

  protected readonly suggestions = computed(() => {
    if (!this.results.hasValue()) {
      return [];
    }
    const chosen = this.products().map((product) => product.slug);
    return this.results
      .value()
      .items.filter((product) => !chosen.includes(product.slug));
  });

  constructor() {
    // Asks the API only when the typing pauses.
    effect((onCleanup) => {
      const text = this.text().trim();
      const timer = setTimeout(() => this.search.set(text), TYPING_PAUSE_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected choose(event: MatAutocompleteSelectedEvent): void {
    const product = this.suggestions().find(
      (item) => item.slug === event.option.value,
    );
    this.text.set('');
    const searchBox = this.searchBox()?.nativeElement;
    if (searchBox !== undefined) {
      searchBox.value = '';
    }
    if (product !== undefined) {
      const { slug, name, image_url } = product;
      this.products.update((products) => [
        ...products,
        { slug, name, image_url, is_on_sale: true },
      ]);
    }
  }

  protected remove(slug: string): void {
    this.products.update((products) =>
      products.filter((product) => product.slug !== slug),
    );
  }

  protected moveUp(event: Event, index: number): void {
    const button = event.currentTarget as HTMLButtonElement;
    this.products.update((products) => {
      const reordered = [...products];
      [reordered[index - 1], reordered[index]] = [
        reordered[index],
        reordered[index - 1],
      ];
      return reordered;
    });
    // The browser drops the focus when an element moves within the page.
    afterNextRender(() => button.focus(), { injector: this.injector });
  }
}
