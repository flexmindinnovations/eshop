const LONGEST_SIDE = 1280;
const TIMEOUT_MS = 15_000;

/**
 * Takes a still picture from the start of a video. Returns null when this browser cannot play
 * the video, in which case shoppers may not be able to either.
 */
export async function captureVideoPoster(file: File): Promise<Blob | null> {
  const video = document.createElement('video');
  const address = URL.createObjectURL(file);
  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = address;
    await waitForEvent(video, 'loadeddata');

    // The very first frame is often black.
    const seeked = waitForEvent(video, 'seeked');
    video.currentTime = Math.min(1, video.duration / 2);
    await seeked;

    const scale = Math.min(
      1,
      LONGEST_SIDE / Math.max(video.videoWidth, video.videoHeight),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas
      .getContext('2d')
      ?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>((resolve) => {
      // A browser that cannot write WebP gives a PNG. The API turns that into WebP.
      canvas.toBlob(resolve, 'image/webp', 0.9);
    });
  } catch {
    return null;
  } finally {
    // Stops the video from holding on to the file.
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(address);
  }
}

function waitForEvent(video: HTMLVideoElement, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('The video took too long to load')),
      TIMEOUT_MS,
    );
    video.addEventListener(
      name,
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    video.addEventListener(
      'error',
      () => {
        clearTimeout(timer);
        reject(new Error('The video cannot be played'));
      },
      { once: true },
    );
  });
}
