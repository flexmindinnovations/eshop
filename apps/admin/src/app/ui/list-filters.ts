import { Component, input, linkedSignal, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type { ListParams } from '../core/list-params';

export interface FilterOption {
  value: string;
  label: string;
}

/** The search box and the one dropdown above every list. */
@Component({
  selector: 'admin-list-filters',
  imports: [MatButtonModule, MatInputModule, MatSelectModule],
  template: `
    <form
      role="search"
      class="flex flex-wrap items-center gap-x-4"
      (submit)="search($event)"
    >
      <mat-form-field class="min-w-64! flex-1">
        <mat-label>{{ searchLabel() }}</mat-label>
        <input
          matInput
          type="search"
          maxlength="200"
          [value]="text()"
          (input)="text.set(searchBox.value)"
          #searchBox
        />
      </mat-form-field>

      <mat-form-field class="w-52">
        <mat-label>{{ filterLabel() }}</mat-label>
        <mat-select
          [value]="filterValue() ?? ''"
          (valueChange)="filter($event)"
        >
          <mat-option value="">All</mat-option>
          @for (option of filterOptions(); track option.value) {
            <mat-option [value]="option.value">{{ option.label }}</mat-option>
          }
        </mat-select>
      </mat-form-field>

      <button matButton="outlined" type="submit" class="mb-5">Search</button>
    </form>
  `,
})
export class ListFilters {
  readonly searchLabel = input.required<string>();
  readonly searchText = input<string>();
  readonly filterLabel = input.required<string>();
  /** The name of the dropdown's parameter in the page address. */
  readonly filterName = input.required<string>();
  readonly filterValue = input<string>();
  readonly filterOptions = input.required<FilterOption[]>();

  readonly changed = output<ListParams>();

  // What is typed so far. Follows the address when that changes.
  protected readonly text = linkedSignal(() => this.searchText() ?? '');

  protected search(event: Event): void {
    event.preventDefault();
    this.emit(this.filterValue());
  }

  protected filter(value: string): void {
    this.emit(value);
  }

  private emit(filterValue: string | undefined): void {
    // No page number: new filters always start at the first page.
    this.changed.emit({
      q: this.text().trim() || undefined,
      [this.filterName()]: filterValue || undefined,
    });
  }
}
