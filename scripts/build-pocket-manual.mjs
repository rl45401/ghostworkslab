import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Prints a Nano gizmo's manual (HTML source) to the PDF the site serves.
// macOS with Google Chrome:
//   node scripts/build-pocket-manual.mjs                  RGB Pocket Gizmo
//   node scripts/build-pocket-manual.mjs pocket-gizmo     Single-Color Pocket Gizmo
//   node scripts/build-pocket-manual.mjs gbii-belt-gizmo  GBII Belt Gizmo
const product = process.argv[2] || 'rgb-pocket-gizmo';
if (!['rgb-pocket-gizmo', 'pocket-gizmo', 'gbii-belt-gizmo'].includes(product)) throw new Error('Unknown product: ' + product);
const root = new URL('../', import.meta.url);
const source = new URL(`support/${product}/manual/manual.html`, root);
const output = fileURLToPath(new URL(`support/${product}/${product}-manual.pdf`, root));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
execFileSync(chrome, [
  '--headless', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
  `--print-to-pdf=${output}`, source.href,
], { stdio: 'inherit' });
console.log('Wrote', output);
