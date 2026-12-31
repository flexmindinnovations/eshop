import type { MediaKind } from '@eshop/shared-types';

export const MAX_MEDIA_PER_PRODUCT = 20;

const MEGABYTE = 1024 * 1024;
// The same limits as apps/api/app/catalog/media_files.py, which has the final say.
const MAX_IMAGE_MEGABYTES = 20;
const MAX_VIDEO_MEGABYTES = 200;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];

/** For the file picker. */
export const ACCEPTED_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',');

export function getMediaKind(file: File): MediaKind | null {
  if (IMAGE_TYPES.includes(file.type)) {
    return 'IMAGE';
  }
  if (VIDEO_TYPES.includes(file.type)) {
    return 'VIDEO';
  }
  return null;
}

/** Why the file cannot be uploaded, or null when it can. */
export function findFileProblem(file: File): string | null {
  const kind = getMediaKind(file);
  if (kind === null) {
    return file.type.startsWith('video/')
      ? 'Use an MP4 or WebM video. Browsers cannot play other formats.'
      : 'Use a JPEG, PNG, WebP or AVIF photo, or an MP4 or WebM video.';
  }
  const limit = kind === 'IMAGE' ? MAX_IMAGE_MEGABYTES : MAX_VIDEO_MEGABYTES;
  if (file.size > limit * MEGABYTE) {
    return `This file is larger than ${limit} MB.`;
  }
  return null;
}
