import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { HttpClient, HttpEventType } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideFilm,
  LucideTrash2,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import type {
  FinishUpload,
  MediaInput,
  MediaOrder,
  ProductMediaItem,
  UploadRequest,
  UploadTicket,
} from '@eshop/shared-types';
import { firstValueFrom, lastValueFrom, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ConfirmDialog, ConfirmDialogData } from '../ui/confirm-dialog';
import { ErrorNotice } from '../ui/error-notice';
import { StatusBadge } from '../ui/status-badge';
import { BlobUpload } from './blob-upload';
import {
  ACCEPTED_TYPES,
  findFileProblem,
  getMediaKind,
  MAX_MEDIA_PER_PRODUCT,
} from './media-file';
import { captureVideoPoster } from './video-poster';

interface Upload {
  id: number;
  file: File;
  /** From 0 to 100. */
  progress: number;
  status: 'waiting' | 'uploading' | 'failed';
  error: string;
}

/** The photos and videos of a product: upload, describe, sort and delete them. */
@Component({
  selector: 'admin-product-media',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ErrorNotice,
    LucideArrowLeft,
    LucideArrowRight,
    LucideFilm,
    LucideTrash2,
    LucideUpload,
    LucideX,
    MatButtonModule,
    MatInputModule,
    MatProgressBarModule,
    StatusBadge,
  ],
  templateUrl: './product-media.html',
})
export class ProductMedia {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly dialog = inject(MatDialog);
  private readonly blobUpload = inject(BlobUpload);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  readonly productId = input.required<string>();
  readonly productName = input.required<string>();
  readonly media = input.required<ProductMediaItem[]>();

  /** The new list, after every change that the API has saved. */
  readonly changed = output<ProductMediaItem[]>();

  // Changes here at once. Several uploads in a row must not wait for the page to pass it back.
  protected readonly items = linkedSignal(() => this.media());
  protected readonly uploads = signal<Upload[]>([]);
  protected readonly error = signal('');
  protected readonly isDraggingFiles = signal(false);
  protected readonly isReordering = signal(false);

  protected readonly acceptedTypes = ACCEPTED_TYPES;
  protected readonly maxItems = MAX_MEDIA_PER_PRODUCT;
  protected readonly isFull = computed(
    () => this.items().length >= MAX_MEDIA_PER_PRODUCT,
  );

  /** Sorting waits for uploads, because a new file changes the list that is being sorted. */
  protected readonly canReorder = computed(
    () =>
      !this.isReordering() &&
      this.uploads().every((upload) => upload.status === 'failed'),
  );

  private nextUploadId = 1;
  private isUploading = false;

  // ---------- Uploading ----------

  protected chooseFiles(picker: HTMLInputElement): void {
    this.addFiles(Array.from(picker.files ?? []));
    // Otherwise choosing the same file again would do nothing.
    picker.value = '';
  }

  protected dragOver(event: DragEvent): void {
    // Without this the browser would open the dropped file.
    event.preventDefault();
    this.isDraggingFiles.set(true);
  }

  protected dropFiles(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFiles.set(false);
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected dismissUpload(id: number): void {
    this.uploads.update((uploads) =>
      uploads.filter((upload) => upload.id !== id),
    );
  }

  private addFiles(files: File[]): void {
    const added = files.map((file): Upload => {
      const problem = findFileProblem(file);
      return {
        id: this.nextUploadId++,
        file,
        progress: 0,
        status: problem === null ? 'waiting' : 'failed',
        error: problem ?? '',
      };
    });
    this.uploads.update((uploads) => [...uploads, ...added]);
    void this.uploadWaitingFiles();
  }

  /** One at a time, so that the files keep the order in which they were chosen. */
  private async uploadWaitingFiles(): Promise<void> {
    if (this.isUploading) {
      return;
    }
    this.isUploading = true;
    let savedCount = 0;
    let next = this.findWaitingUpload();
    while (next !== undefined) {
      const { id, file } = next;
      this.changeUpload(id, { status: 'uploading' });
      try {
        const item = await this.uploadFile(id, file);
        this.setItems([...this.items(), item]);
        this.dismissUpload(id);
        savedCount += 1;
      } catch (error) {
        const message =
          error instanceof UnplayableVideoError
            ? error.message
            : errorMessage(error);
        this.changeUpload(id, { status: 'failed', error: message });
      }
      next = this.findWaitingUpload();
    }
    this.isUploading = false;
    if (savedCount > 0) {
      this.showMessage(
        savedCount === 1 ? '1 file uploaded' : `${savedCount} files uploaded`,
      );
    }
  }

  private async uploadFile(id: number, file: File): Promise<ProductMediaItem> {
    const productUrl = `${this.apiUrl}/admin/products/${this.productId()}`;
    const isImage = getMediaKind(file) === 'IMAGE';
    if (isImage) {
      return this.storeFile(id, productUrl, 'images', file);
    }

    // Before the upload, so that a video nobody can play is not sent at all.
    const poster = await captureVideoPoster(file);
    if (poster === null) {
      throw new UnplayableVideoError();
    }
    const video = await this.storeFile(id, productUrl, 'videos', file);
    try {
      return await firstValueFrom(
        this.http.put<ProductMediaItem>(
          `${this.apiUrl}/admin/media/${video.id}/poster`,
          poster,
        ),
      );
    } catch {
      // The video itself is saved and works without its still picture.
      return video;
    }
  }

  /** Straight to cloud storage where there is one, otherwise through the API. */
  private async storeFile(
    id: number,
    productUrl: string,
    endpoint: 'images' | 'videos',
    file: File,
  ): Promise<ProductMediaItem> {
    const wanted: UploadRequest = { content_type: file.type };
    const { pathname, token } = await firstValueFrom(
      this.http.post<UploadTicket>(`${productUrl}/uploads`, wanted),
    );
    if (pathname === null || token === null) {
      return this.sendFile(id, `${productUrl}/${endpoint}`, file);
    }
    await this.blobUpload.send(file, pathname, token, (progress) =>
      this.changeUpload(id, { progress }),
    );
    const sent: FinishUpload = { pathname };
    return firstValueFrom(
      this.http.post<ProductMediaItem>(`${productUrl}/uploads/finish`, sent),
    );
  }

  private async sendFile(
    id: number,
    url: string,
    file: File,
  ): Promise<ProductMediaItem> {
    const lastEvent = await lastValueFrom(
      this.http
        .post<ProductMediaItem>(url, file, {
          observe: 'events',
          reportUploadProgress: true,
        })
        .pipe(
          tap((event) => {
            if (event.type === HttpEventType.UploadProgress) {
              const progress = Math.round((100 * event.loaded) / file.size);
              this.changeUpload(id, { progress });
            }
          }),
        ),
    );
    if (lastEvent.type !== HttpEventType.Response || lastEvent.body === null) {
      throw new Error('The upload ended without an answer');
    }
    return lastEvent.body;
  }

  private findWaitingUpload(): Upload | undefined {
    return this.uploads().find((upload) => upload.status === 'waiting');
  }

  private changeUpload(id: number, change: Partial<Upload>): void {
    this.uploads.update((uploads) =>
      uploads.map((upload) =>
        upload.id === id ? { ...upload, ...change } : upload,
      ),
    );
  }

  // ---------- Changing what is there ----------

  protected dropItem(event: CdkDragDrop<ProductMediaItem[]>): void {
    void this.move(event.previousIndex, event.currentIndex);
  }

  protected async move(from: number, to: number): Promise<void> {
    if (from === to || !this.canReorder()) {
      return;
    }
    const before = this.items();
    const reordered = [...before];
    moveItemInArray(reordered, from, to);
    // Shown at once. Put back if the API refuses.
    this.items.set(reordered);
    this.error.set('');
    this.isReordering.set(true);
    try {
      const order: MediaOrder = { ids: reordered.map((item) => item.id) };
      const saved = await firstValueFrom(
        this.http.put<ProductMediaItem[]>(
          `${this.apiUrl}/admin/products/${this.productId()}/media/order`,
          order,
        ),
      );
      this.setItems(saved);
      this.showMessage(`Moved to position ${to + 1} of ${saved.length}`);
    } catch (error) {
      this.items.set(before);
      this.error.set(errorMessage(error));
    } finally {
      this.isReordering.set(false);
    }
  }

  protected async saveAltText(
    item: ProductMediaItem,
    text: string,
  ): Promise<void> {
    if (text.trim() === item.alt_text) {
      return;
    }
    this.error.set('');
    try {
      const data: MediaInput = { alt_text: text };
      const saved = await firstValueFrom(
        this.http.put<ProductMediaItem>(
          `${this.apiUrl}/admin/media/${item.id}`,
          data,
        ),
      );
      this.setItems(
        this.items().map((current) =>
          current.id === saved.id ? saved : current,
        ),
      );
      this.showMessage('Description saved');
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected async remove(item: ProductMediaItem): Promise<void> {
    const kind = item.kind === 'IMAGE' ? 'photo' : 'video';
    const dialogRef = this.dialog.open<
      ConfirmDialog,
      ConfirmDialogData,
      boolean
    >(ConfirmDialog, {
      data: {
        title: `Delete this ${kind}?`,
        message: 'Shoppers will no longer see it. This cannot be undone.',
        confirmLabel: 'Delete',
        cancelLabel: 'Keep',
      },
    });
    if ((await firstValueFrom(dialogRef.afterClosed())) !== true) {
      return;
    }
    this.error.set('');
    try {
      await firstValueFrom(
        this.http.delete<void>(`${this.apiUrl}/admin/media/${item.id}`),
      );
      this.setItems(this.items().filter((current) => current.id !== item.id));
      this.showMessage(kind === 'photo' ? 'Photo deleted' : 'Video deleted');
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private setItems(items: ProductMediaItem[]): void {
    this.items.set(items);
    this.changed.emit(items);
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, undefined, { duration: 4000 });
  }
}

class UnplayableVideoError extends Error {
  constructor() {
    super(
      'This video cannot be played in a browser. Save it as MP4 (H.264) and try again.',
    );
  }
}
