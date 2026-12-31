import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AdminPage, PageSection } from '@eshop/shared-types';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { HomePage } from './home-page';

const PAGE_URL = 'http://api.test/admin/pages/home';

const HERO: PageSection = { id: 'hero', is_visible: true, type: 'hero' };
const TILES: PageSection = {
  id: 'tiles',
  is_visible: true,
  type: 'category_tiles',
  title: 'Categories',
};

function pageWith(sections: PageSection[], revision: number): AdminPage {
  return {
    revision,
    sections,
    has_unpublished_changes: revision > 0,
    updated_at: null,
    updated_by: null,
    live_sections: [HERO, TILES],
    versions: [],
    products: [],
  };
}

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let backend: HttpTestingController;
  let page: HTMLElement;
  const isAdmin = signal(true);

  beforeEach(async () => {
    isAdmin.set(true);
    // jsdom has none, and the preview measures its width with it.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: API_URL, useValue: 'http://api.test' },
        { provide: AuthService, useValue: { isAdmin } },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(HomePage);
    page = fixture.nativeElement;
    TestBed.tick();
    backend.expectOne(PAGE_URL).flush(pageWith([HERO, TILES], 0));
    backend.expectOne('http://api.test/admin/categories').flush([]);
    await settle();
  });

  afterEach(() => vi.unstubAllGlobals());

  /** Lets the component handle the answer and draw. The preview link may still be loading. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  function sectionNames(): string[] {
    return [...page.querySelectorAll('li h3')].map(
      (heading) => heading.textContent?.trim() ?? '',
    );
  }

  function click(label: string): void {
    const button = [...page.querySelectorAll('button')].find(
      (item) =>
        item.getAttribute('aria-label') === label ||
        item.textContent?.trim() === label,
    );
    if (button === undefined) {
      throw new Error(`There is no button "${label}"`);
    }
    button.click();
  }

  it('saves a move to the draft, and publishes that draft', async () => {
    click('Move Categories up');
    await settle();
    expect(sectionNames()).toEqual(['Categories', 'Banner']);

    const save = backend.expectOne(`${PAGE_URL}/draft`);
    expect(save.request.body).toEqual({ revision: 0, sections: [TILES, HERO] });
    save.flush(pageWith([TILES, HERO], 1));
    await settle();

    click('Publish');
    const publish = backend.expectOne(`${PAGE_URL}/publish`);
    expect(publish.request.body).toEqual({ revision: 1 });
  });

  it('puts the list back when a colleague was first', async () => {
    click('Hide Banner');
    backend
      .expectOne(`${PAGE_URL}/draft`)
      .flush(
        { detail: 'Someone else has changed this page' },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();

    expect(sectionNames()).toEqual(['Banner', 'Categories']);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Someone else',
    );
  });

  it('has nothing to change for staff who are not an admin', async () => {
    isAdmin.set(false);
    await settle();

    expect(sectionNames()).toEqual(['Banner', 'Categories']);
    expect(page.querySelector('li button')).toBeNull();
    expect(page.textContent).not.toContain('Publish');
  });
});
