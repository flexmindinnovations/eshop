import { findFileProblem, getMediaKind } from './media-file';

function fileOf(type: string, megabytes: number): File {
  const file = new File(['x'], 'file', { type });
  Object.defineProperty(file, 'size', { value: megabytes * 1024 * 1024 });
  return file;
}

describe('media files', () => {
  it('tells photos and videos apart', () => {
    expect(getMediaKind(fileOf('image/png', 1))).toBe('IMAGE');
    expect(getMediaKind(fileOf('video/mp4', 1))).toBe('VIDEO');
    expect(getMediaKind(fileOf('image/svg+xml', 1))).toBeNull();
  });

  it('explains why a file is refused', () => {
    expect(findFileProblem(fileOf('image/jpeg', 20))).toBeNull();
    expect(findFileProblem(fileOf('image/jpeg', 21))).toContain('20 MB');
    expect(findFileProblem(fileOf('video/webm', 200))).toBeNull();
    expect(findFileProblem(fileOf('video/webm', 201))).toContain('200 MB');
    expect(findFileProblem(fileOf('video/quicktime', 1))).toContain('MP4');
    expect(findFileProblem(fileOf('application/pdf', 1))).toContain('JPEG');
  });
});
