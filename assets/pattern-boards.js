// Parts of the simulated boards that both Pocket Gizmos have. Sizes are in
// tenths of a millimeter.
import { svg } from './pattern-maker.js?v=1';

// The Arduino Nano, lying on its side with its USB-C socket to the right.
export function drawNano(art, x, y) {
  const g = svg('g', { transform: `translate(${x} ${y})` }, art);
  svg('rect', { x: 0, y: 0, width: 432, height: 180, rx: 5, fill: '#1c4a70', stroke: '#2f6a98', 'stroke-width': 4 }, g);
  for (let i = 0; i < 15; i++) for (const py of [14, 166]) svg('circle', { cx: 38 + i * 25.4, cy: py, r: 7.5, fill: '#d6d8d4', stroke: '#8e6c2c', 'stroke-width': 3 }, g);
  svg('rect', { x: 208, y: 48, width: 84, height: 84, rx: 4, fill: '#15171a', transform: 'rotate(45 250 90)' }, g);
  svg('rect', { x: 128, y: 58, width: 36, height: 64, rx: 4, fill: '#d5d7d6' }, g);
  svg('rect', { x: 136, y: 74, width: 20, height: 32, rx: 4, fill: '#efe9dc' }, g);
  ['#e9e3d6', '#ff4a3a', '#e9e3d6', '#e9e3d6'].forEach((fill, i) => svg('rect', { x: 84, y: 48 + i * 23, width: 22, height: 12, rx: 2, fill }, g));
  for (let i = 0; i < 6; i++) svg('circle', { cx: 22 + (i % 2) * 24, cy: 64 + (i >> 1) * 26, r: 6, fill: '#c8a24a' }, g);
  svg('rect', { x: 366, y: 45, width: 84, height: 90, rx: 10, fill: '#c3c7ca', stroke: '#8c9194', 'stroke-width': 4 }, g);
}

export function drawButton(art, x, y, name, ink) {
  svg('rect', { x: x - 32, y: y - 32, width: 64, height: 64, rx: 6, fill: '#cfd1cf', stroke: '#85888a', 'stroke-width': 3 }, art);
  svg('circle', { cx: x, cy: y, r: 18, fill: '#1c1c1c' }, art);
  svg('text', { x, y: y + 66, 'font-size': 24, 'text-anchor': 'middle', style: 'fill: ' + ink }, art).textContent = name;
}

export function drawLogo(art, { x, y, size, white }) {
  svg('image', { href: '../updater/logo.png', x: x - size / 2, y: y - size / 2, width: size, height: size, style: `filter: grayscale(1) ${white ? 'contrast(1.2)' : 'brightness(.8)'}`, opacity: white ? 0.85 : 0.75 }, art);
}

// The small pictures on the step buttons: 16 dots in a square.
const spots = [
  ...[0, 1, 2, 3, 4].map(i => [i, 0]), [4, 1], [4, 2], [4, 3],
  ...[4, 3, 2, 1, 0].map(i => [i, 4]), [0, 3], [0, 2], [0, 1],
].map(([x, y]) => [5 + x * 10.5, 5 + y * 10.5]);
export const ringMini = fill => ({ box: { ring: '0 0 52 52' }, spots: { ring: spots }, r: { ring: 3.9 }, fill });
