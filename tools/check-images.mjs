// Every picture in the repository must be WebP. CI runs this with `pnpm check:images`.
// Drawings in SVG are fine. So is favicon.ico, because not every browser takes a WebP one.
import { execFileSync } from 'node:child_process';

const OTHER_FORMATS = /\.(png|jpe?g|gif|avif|bmp|tiff?|heic)$/i;

// -z keeps names with spaces or special characters whole.
const output = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
const wrongFiles = output
  .split('\0')
  .filter((name) => OTHER_FORMATS.test(name));

if (wrongFiles.length > 0) {
  console.error('Save these pictures as WebP instead:');
  for (const name of wrongFiles) {
    console.error(`  ${name}`);
  }
  process.exit(1);
}
console.log('Every picture is WebP.');
