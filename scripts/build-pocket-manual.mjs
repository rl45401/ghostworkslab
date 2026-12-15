import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Prints the RGB Pocket Gizmo manual (HTML source) to the PDF the site serves.
// macOS with Google Chrome: node scripts/build-pocket-manual.mjs
const root = new URL('../', import.meta.url);
const source = new URL('support/rgb-pocket-gizmo/manual/manual.html', root);
const output = fileURLToPath(new URL('support/rgb-pocket-gizmo/rgb-pocket-gizmo-manual.pdf', root));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
execFileSync(chrome, [
  '--headless', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
  `--print-to-pdf=${output}`, source.href,
], { stdio: 'inherit' });
console.log('Wrote', output);
