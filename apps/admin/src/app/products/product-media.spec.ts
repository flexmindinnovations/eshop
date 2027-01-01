import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { ProductMediaItem } from '@eshop/shared-types';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { BlobUpload } from './blob-upload';
import { ProductMedia } from './product-media';

const PRODUCT_URL = 'http://api.test/admin/products/p1';

function photo(id: string): ProductMediaItem {
  return {
    id,
    kind: 'IMAGE',
    alt_text: '',
    url: `http://api.test/${id}.webp`,
    thumbnail_url: `http://api.test/${id}-small.webp`,
  };
}

describe('ProductMedia', () => {
  let fixture: ComponentFixture<ProductMedia>;
  let backend: HttpTestingController;
  let page: HTMLElement;
  let changes: string[][];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_URL, useValue: 'http://api.test' },
        { provide: AuthService, useValue: { isAdmin: signal(true) } },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductMedia);
    fixture.componentRef.setInput('productId', 'p1');
    fixture.componentRef.setInput('productName', 'Kurta');
    fixture.componentRef.setInput('media', [photo('a'), photo('b')]);
    changes = [];
    fixture.componentInstance.changed.subscribe((items) => {
      changes.push(items.map((item) => item.id));
    });
    await fixture.whenStable();
    page = fixture.nativeElement;
  });

  /** Lets the component handle the answer, which takes a few promises, and then draw. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  function choose(files: File[]): void {
    const picker = page.querySelector<HTMLInputElement>('input[type=file]');
    if (picker === null) {
      throw new Error('There is no file picker');
    }
    Object.defineProperty(picker, 'files', { value: files });
    picker.dispatchEvent(new Event('change'));
  }

  it('uploads several files in order and goes on after one is refused', async () => {
    choose([
      new File(['1'], 'one.png', { type: 'image/png' }),
      new File(['2'], 'two.png', { type: 'image/png' }),
      new File(['3'], 'clip.mov', { type: 'video/quicktime' }),
      new File(['4'], 'three.png', { type: 'image/png' }),
    ]);

    /** The API keeps files in a folder, so it takes them itself. */
    async function askWhere(): Promise<void> {
      backend
        .expectOne(`${PRODUCT_URL}/uploads`)
        .flush({ pathname: null, token: null });
      await settle();
    }

    // expectOne also proves that only one upload runs at a time.
    await askWhere();
    backend.expectOne(`${PRODUCT_URL}/images`).flush(photo('one'));
    await settle();
    await askWhere();
    backend
      .expectOne(`${PRODUCT_URL}/images`)
      .flush(
        { detail: 'The picture is damaged and cannot be read' },
        { status: 415, statusText: 'Unsupported Media Type' },
      );
    await settle();
    await askWhere();
    backend.expectOne(`${PRODUCT_URL}/images`).flush(photo('three'));
    await settle();

    expect(changes.at(-1)).toEqual(['a', 'b', 'one', 'three']);
    const alerts = [...page.querySelectorAll('[role=alert]')];
    expect(alerts).toHaveLength(2);
    expect(alerts[0].textContent).toContain('damaged');
    expect(alerts[1].textContent).toContain('MP4');
  });

  it('sends a file to cloud storage and then tells the API', async () => {
    const send = vi
      .spyOn(TestBed.inject(BlobUpload), 'send')
      .mockResolvedValue();
    const file = new File(['1'], 'one.png', { type: 'image/png' });

    choose([file]);
    backend
      .expectOne(`${PRODUCT_URL}/uploads`)
      .flush({ pathname: 'incoming/p1/x', token: 'one-file-only' });
    await settle();

    expect(send).toHaveBeenCalledWith(
      file,
      'incoming/p1/x',
      'one-file-only',
      expect.any(Function),
    );
    const request = backend.expectOne(`${PRODUCT_URL}/uploads/finish`);
    expect(request.request.body).toEqual({ pathname: 'incoming/p1/x' });
    request.flush(photo('one'));
    await settle();
    expect(changes.at(-1)).toEqual(['a', 'b', 'one']);
  });

  it('puts the order back when the API refuses it', async () => {
    const pictures = () =>
      [...page.querySelectorAll('img')].map((image) => image.src);
    const before = pictures();

    page
      .querySelector<HTMLButtonElement>('[aria-label="Move photo 1 later"]')
      ?.click();
    await settle();
    expect(pictures()).toEqual([...before].reverse());

    const request = backend.expectOne(`${PRODUCT_URL}/media/order`);
    expect(request.request.body).toEqual({ ids: ['b', 'a'] });
    request.flush(
      { detail: 'The photos and videos have changed.' },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();
    expect(pictures()).toEqual(before);
    expect(changes).toEqual([]);
  });
});
