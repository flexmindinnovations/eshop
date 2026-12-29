import { cleanup, render, screen } from '@testing-library/react';
import type { ProductMediaItem } from '@eshop/shared-types';
import { ProductGallery } from './product-gallery';

const photo: ProductMediaItem = {
  id: 'photo',
  kind: 'IMAGE',
  alt_text: '',
  url: 'http://api.test/photo.webp',
  thumbnail_url: 'http://api.test/photo-small.webp',
};
const video: ProductMediaItem = {
  id: 'video',
  kind: 'VIDEO',
  alt_text: 'The kurta worn on a walk',
  url: 'http://api.test/video.mp4',
  thumbnail_url: 'http://api.test/video-small.webp',
};

beforeEach(() => {
  // jsdom has neither of these, and Embla needs both.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  class FakeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal('ResizeObserver', FakeObserver);
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ProductGallery', () => {
  it('describes every photo and video, with a fallback when nobody wrote a text', () => {
    render(<ProductGallery productName="Kurta" media={[photo, video]} />);

    expect(screen.getByAltText('Kurta, photo 1')).toBeTruthy();
    expect(screen.getByLabelText('The kurta worn on a walk').tagName).toBe(
      'VIDEO',
    );
    expect(
      screen
        .getByRole('button', { name: 'Show photo 1 of 2' })
        .getAttribute('aria-current'),
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Show video 2 of 2' }),
    ).toBeTruthy();
  });

  it('has no buttons for a single photo', () => {
    render(<ProductGallery productName="Kurta" media={[photo]} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
