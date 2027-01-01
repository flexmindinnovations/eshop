import { Injectable } from '@angular/core';

// Larger files go in parts, which are sent again on their own if the connection drops.
const MULTIPART_FROM_BYTES = 8 * 1024 * 1024;

/** Sends a file straight to cloud storage, past the API and its limit on the size of a request. */
@Injectable({ providedIn: 'root' })
export class BlobUpload {
  async send(
    file: File,
    pathname: string,
    token: string,
    onProgress: (percentage: number) => void,
  ): Promise<void> {
    // Loaded on the first upload, so that it does not slow down the other pages.
    const { put } = await import('@vercel/blob/client');
    await put(pathname, file, {
      access: 'public',
      token,
      contentType: file.type,
      multipart: file.size > MULTIPART_FROM_BYTES,
      onUploadProgress: ({ percentage }) => onProgress(Math.round(percentage)),
    });
  }
}
