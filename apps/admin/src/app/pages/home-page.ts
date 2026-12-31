import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideDynamicIcon,
  LucideEye,
  LucideEyeOff,
  LucideGripVertical,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';
import type {
  AdminCategory,
  AdminPage,
  PageDraftInput,
  PageSection,
  PreviewLink,
  PublishedVersion,
  PublishRequest,
} from '@eshop/shared-types';
import { firstValueFrom, Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ErrorNotice } from '../ui/error-notice';
import { StatusBadge } from '../ui/status-badge';
import { PagePreview } from './page-preview';
import { SectionDialog, SectionDialogData } from './section-dialog';
import {
  describeSection,
  findSectionProblem,
  getSectionName,
  getSectionType,
  SECTION_TYPES,
  SectionType,
} from './section-types';
import { newSectionValues, toSection } from './section-values';
import { VersionsDialog, VersionsDialogData } from './versions-dialog';

// The API refuses more.
const MAX_SECTIONS = 30;

/**
 * Arranges the sections of the storefront's home page. Every change is saved to a draft at
 * once. Shoppers see it after "Publish".
 */
@Component({
  selector: 'admin-home-page',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    DatePipe,
    ErrorNotice,
    LucideArrowDown,
    LucideArrowUp,
    LucideDynamicIcon,
    LucideEye,
    LucideEyeOff,
    LucideGripVertical,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
    MatButtonModule,
    MatMenuModule,
    MatProgressBarModule,
    PagePreview,
    StatusBadge,
  ],
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly pageUrl = `${this.apiUrl}/admin/pages/home`;
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly page = httpResource<AdminPage>(() => this.pageUrl);
  protected readonly savedPage = computed(() =>
    this.page.hasValue() ? this.page.value() : undefined,
  );
  /** Changes at once, before the API has saved it. */
  protected readonly sections = linkedSignal<PageSection[]>(
    () => this.savedPage()?.sections ?? [],
  );

  private readonly categoryList = httpResource<AdminCategory[]>(
    () => `${this.apiUrl}/admin/categories`,
  );
  private readonly categories = computed(() =>
    this.categoryList.hasValue() ? this.categoryList.value() : [],
  );

  /** A new link after each save, which also makes the preview load again. */
  private readonly previewLink = httpResource<PreviewLink>(() =>
    this.savedPage() === undefined
      ? undefined
      : {
          url: `${this.pageUrl}/preview-link`,
          method: 'POST',
          params: { revision: this.savedPage()?.revision ?? 0 },
        },
  );
  /** The section that changed last. The preview scrolls to it. */
  private readonly changedSectionId = signal<string | null>(null);
  // Keeps the old preview on the screen until the next link arrives, and only then changes.
  protected readonly previewUrl = linkedSignal<
    PreviewLink | undefined,
    string | undefined
  >({
    source: () =>
      this.previewLink.hasValue() ? this.previewLink.value() : undefined,
    computation: (link, previous) =>
      link === undefined
        ? previous?.value
        : untracked(() => this.buildPreviewUrl(link.url)),
  });
  protected readonly previewError = this.previewLink.error;

  protected readonly isSaving = signal(false);
  protected readonly error = signal('');
  protected readonly errorMessage = errorMessage;

  protected readonly sectionTypes = SECTION_TYPES;
  protected readonly isFull = computed(
    () => this.sections().length >= MAX_SECTIONS,
  );
  protected readonly rows = computed(() =>
    this.sections().map((section) => ({
      section,
      name: getSectionName(section),
      description: describeSection(section, this.categories()),
      problem: findSectionProblem(
        section,
        this.savedPage()?.products ?? [],
        this.categories(),
      ),
      type: getSectionType(section.type),
    })),
  );

  protected canAdd(type: SectionType): boolean {
    return (
      !getSectionType(type).isSingle ||
      !this.sections().some((section) => section.type === type)
    );
  }

  protected dropSection(event: CdkDragDrop<PageSection[]>): void {
    void this.move(event.previousIndex, event.currentIndex);
  }

  protected async move(from: number, to: number): Promise<void> {
    if (from === to) {
      return;
    }
    const reordered = [...this.sections()];
    moveItemInArray(reordered, from, to);
    if (await this.saveSections(reordered, reordered[to].id)) {
      this.showMessage(
        `${getSectionName(reordered[to])} is now number ${to + 1} of ${reordered.length}`,
      );
    }
  }

  protected async moveWithButton(
    event: Event,
    from: number,
    to: number,
  ): Promise<void> {
    const button = event.currentTarget as HTMLButtonElement;
    await this.move(from, to);
    // The browser drops the focus when an element moves within the page.
    button.focus();
  }

  protected async toggleVisibility(section: PageSection): Promise<void> {
    const changed = { ...section, is_visible: !section.is_visible };
    await this.saveSections(this.replaceSection(changed), section.id);
  }

  protected async add(type: SectionType): Promise<void> {
    const section = getSectionType(type).hasSettings
      ? await this.openSettings(type, null)
      : toSection(type, newSectionValues(type), crypto.randomUUID(), true);
    if (section === undefined) {
      return;
    }
    if (await this.saveSections([...this.sections(), section], section.id)) {
      this.showMessage(
        `${getSectionName(section)} added at the bottom of the page`,
      );
    }
  }

  protected async edit(section: PageSection): Promise<void> {
    const changed = await this.openSettings(section.type, section);
    if (changed !== undefined) {
      await this.saveSections(this.replaceSection(changed), section.id);
    }
  }

  protected async remove(section: PageSection): Promise<void> {
    const before = this.sections();
    const others = before.filter((item) => item.id !== section.id);
    if (await this.saveSections(others, null)) {
      this.offerUndo(`${getSectionName(section)} removed`, before);
    }
  }

  protected async discardChanges(): Promise<void> {
    const before = this.sections();
    const live = this.savedPage()?.live_sections ?? [];
    if (await this.saveSections(live, null)) {
      this.offerUndo('Changes discarded', before);
    }
  }

  protected async openVersions(): Promise<void> {
    const dialogRef = this.dialog.open<
      VersionsDialog,
      VersionsDialogData,
      PublishedVersion
    >(VersionsDialog, {
      width: '34rem',
      data: {
        versions: this.savedPage()?.versions ?? [],
        canRestore: this.auth.isAdmin(),
      },
    });
    const version = await firstValueFrom(dialogRef.afterClosed());
    if (version === undefined) {
      return;
    }
    const before = this.sections();
    if (await this.saveSections(version.sections, null)) {
      this.offerUndo('Copied into your draft. Publish to show it', before);
    }
  }

  protected async publish(): Promise<void> {
    const body: PublishRequest = { revision: this.savedPage()?.revision ?? 0 };
    const isPublished = await this.send(
      this.http.post<AdminPage>(`${this.pageUrl}/publish`, body),
    );
    if (isPublished) {
      this.showMessage('Published. Shoppers see it from now on');
    }
  }

  protected reload(): void {
    this.error.set('');
    this.page.reload();
  }

  private buildPreviewUrl(url: string): string {
    // The number is only there to make each address a new one.
    const address = `${url}&revision=${this.savedPage()?.revision ?? 0}`;
    const sectionId = this.changedSectionId();
    return sectionId === null ? address : `${address}#section-${sectionId}`;
  }

  private replaceSection(changed: PageSection): PageSection[] {
    return this.sections().map((section) =>
      section.id === changed.id ? changed : section,
    );
  }

  private openSettings(
    type: SectionType,
    section: PageSection | null,
  ): Promise<PageSection | undefined> {
    const dialogRef = this.dialog.open<
      SectionDialog,
      SectionDialogData,
      PageSection
    >(SectionDialog, {
      width: '34rem',
      data: {
        type,
        section,
        products: this.savedPage()?.products ?? [],
        categories: this.categories(),
      },
    });
    return firstValueFrom(dialogRef.afterClosed());
  }

  /** Saves the draft. The list goes back to what it was when the API refuses. */
  private async saveSections(
    sections: PageSection[],
    changedSectionId: string | null,
  ): Promise<boolean> {
    if (this.isSaving()) {
      return false;
    }
    const before = this.sections();
    this.sections.set(sections);
    const body: PageDraftInput = {
      revision: this.savedPage()?.revision ?? 0,
      sections,
    };
    this.changedSectionId.set(changedSectionId);
    const isSaved = await this.send(
      this.http.put<AdminPage>(`${this.pageUrl}/draft`, body),
    );
    if (!isSaved) {
      this.sections.set(before);
    }
    return isSaved;
  }

  private async send(request: Observable<AdminPage>): Promise<boolean> {
    this.error.set('');
    this.isSaving.set(true);
    try {
      this.page.set(await firstValueFrom(request));
      return true;
    } catch (error) {
      this.error.set(errorMessage(error));
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }

  private offerUndo(message: string, before: PageSection[]): void {
    this.snackBar
      .open(message, 'Undo', { duration: 10_000 })
      .onAction()
      .subscribe(() => void this.saveSections(before, null));
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, undefined, { duration: 4000 });
  }
}
