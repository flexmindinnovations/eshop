import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    render(
      <ProductGallery
        productSlug="kurta"
        productName="Kurta"
        media={[photo, video]}
      />,
    );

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

  it('plays a video from its own button and then shows the controls', () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue();
    render(
      <ProductGallery
        productSlug="kurta"
        productName="Kurta"
        media={[video]}
      />,
    );
    const player = screen.getByLabelText<HTMLVideoElement>(
      'The kurta worn on a walk',
    );
    expect(player.controls).toBe(false);

    fireEvent.click(
      screen.getByRole('button', { name: 'Play The kurta worn on a walk' }),
    );
    expect(play).toHaveBeenCalledOnce();
    expect(player.controls).toBe(true);
    expect(document.activeElement).toBe(player);
  });

  it('has no buttons for a single photo', () => {
    render(
      <ProductGallery
        productSlug="kurta"
        productName="Kurta"
        media={[photo]}
      />,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
