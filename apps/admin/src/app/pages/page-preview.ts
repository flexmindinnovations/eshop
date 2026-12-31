import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { DomSanitizer } from '@angular/platform-browser';
import {
  LucideExternalLink,
  LucideMonitor,
  LucideSmartphone,
} from '@lucide/angular';

type Screen = 'desktop' | 'phone';

const SCREEN_WIDTHS: Record<Screen, number> = { desktop: 1280, phone: 390 };

/** The draft as shoppers would see it, in the storefront itself. */
@Component({
  selector: 'admin-page-preview',
  imports: [
    LucideExternalLink,
    LucideMonitor,
    LucideSmartphone,
    MatButtonModule,
    MatButtonToggleModule,
  ],
  templateUrl: './page-preview.html',
})
export class PagePreview {
  private readonly sanitizer = inject(DomSanitizer);

  /** An address in the storefront, from the API. A new one loads the preview again. */
  readonly url = input.required<string>();

  protected readonly screen = signal<Screen>('desktop');
  private readonly frameBox =
    viewChild.required<ElementRef<HTMLElement>>('frameBox');
  private readonly boxWidth = signal(0);

  // Safe, because the address comes from our own API and not from the page address or a form.
  protected readonly frameUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.url()),
  );

  protected readonly screenWidth = computed(() => SCREEN_WIDTHS[this.screen()]);
  /** Shrinks the shop to fit, so that it keeps the layout of the chosen screen. */
  protected readonly scale = computed(() =>
    Math.min(1, this.boxWidth() / this.screenWidth()),
  );

  constructor() {
    const observer = new ResizeObserver(([entry]) =>
      this.boxWidth.set(entry.contentRect.width),
    );
    effect(() => observer.observe(this.frameBox().nativeElement));
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}
