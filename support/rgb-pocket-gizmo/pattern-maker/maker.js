// The RGB Pocket Gizmo Engineering Studio: its board, lights and colors. The editor
// is shared with the other gizmos: /assets/pattern-maker.js.
import { startPatternMaker, svg } from '/assets/pattern-maker.js?v=2';
import { drawNano, drawButton, drawLogo, ringMini } from '/assets/pattern-boards.js?v=1';
import * as model from './pattern.js?v=1';
const { COLORS, LEVELS, BUTTON, MAX_COLORS, still, palette, to565 } = model;

// Positions from the circuit board's own drawing, in tenths of a millimeter.
const TOP = [107, 267, 427, 587, 760], BOTTOM = [107, 270, 433, 597, 760];
const LIGHTS = [
  ...TOP.map(x => [x, 82]), [760, 236], [760, 389], [760, 543],
  ...BOTTOM.toReversed().map(x => [x, 703]), [107, 546], [107, 393], [107, 239],
].map(([x, y], index) => ({ x, y, r: 34, square: true, name: `Light ${index + 1}`, row: 'ring', index }));

function board(art) {
  svg('rect', { x: 3, y: 3, width: 854, height: 1004, rx: 8, fill: '#17191b', stroke: '#34383b', 'stroke-width': 6 }, art);
  for (const [x, y] of [[36, 36], [36, 974]]) svg('circle', { cx: x, cy: y, r: 17, fill: '#050606', stroke: '#4a4f52', 'stroke-width': 4 }, art);
  svg('path', { d: 'M107 82H760V703H107z', fill: 'none', stroke: '#25292c', 'stroke-width': 8 }, art);
  svg('circle', { cx: 187, cy: 140, r: 41, fill: '#b9bdc0', stroke: '#72777a', 'stroke-width': 5 }, art);
  svg('path', { d: 'M152 119A41 41 0 0 1 222 119z', fill: '#3a3340' }, art);
  drawLogo(art, { x: 433, y: 390, size: 350 });
  drawButton(art, 114, 868, 'PATTERN', '#d9dcdd');
  drawButton(art, 286, 868, 'COLOR', '#d9dcdd');
  drawNano(art, 410, 800);
}

// What the eye sees: the lights' numbers are power, and eyes are much more
// sensitive to changes in dim light than in bright light.
const seen = c => (c / 255) ** (1 / 2.2);
const look = levels => LIGHTS.map((_, i) => {
  const [r, g, b] = levels.slice(i * 3, i * 3 + 3).map(seen);
  const v = Math.max(r, g, b);
  return { rgb: v ? [r, g, b].map(c => c / v * 255) : [0, 0, 0], v, unlit: [52, 50, 44] };
});
const css = (value, choices) => `rgb(${still([value], choices).map(c => Math.round(seen(c) * 255))})`;

// ---------------------------------------------------------------- colors
const swatches = document.getElementById('swatches');
const custom = document.getElementById('custom');
const add = (value, name, background) => {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'hue', value });
  const chip = document.createElement('span');
  chip.style.background = background;
  label.title = name;
  input.setAttribute('aria-label', name);
  label.append(input, chip);
  swatches.insertBefore(label, swatches.querySelector('.own'));
  return input;
};
for (const [name, rgb] of Object.entries(COLORS)) if (rgb) add(name, name, css(to565(rgb)));
swatches.querySelector('[value=Green]').checked = true;
custom.onpointerdown = custom.onfocus = custom.oninput = () => { document.getElementById('custom-hue').checked = true; };
// A color picker's numbers are for screens; turn them into power for the light.
const picked = () => custom.value.match(/\w\w/g).map(h => 255 * (parseInt(h, 16) / 255) ** 2.2);

function brush() {
  const level = Number(document.querySelector('[name=brush]:checked').value);
  const hue = document.querySelector('[name=hue]:checked').value;
  if (!level) return 0;
  if (hue === 'button') return BUTTON + level;
  const rgb = hue === 'custom' ? picked() : COLORS[hue];
  return to565(rgb.map(c => c * LEVELS[level] / 255));
}

startPatternMaker({
  key: 'rgb-pocket-pattern-maker',
  model,
  rows: { ring: 'Steps' },
  lights: LIGHTS,
  board,
  choices: { button: Object.keys(COLORS) },
  still,
  look,
  mini: ringMini((v, choices) => ({ fill: v ? css(v, choices) : '#3b3d3c' })),
  describe: v => v > BUTTON ? `COLOR button’s color, ${['', 'dim', 'medium', 'full'][v - BUTTON]}` : `color ${css(v, {})}`,
  brush,
  limit: pattern => palette(pattern).length > MAX_COLORS
    ? `A pattern can use ${MAX_COLORS} colors, counting each brightness as one. Reuse one, or use the COLOR button’s color.` : '',
  gizmo: { banner: 'RGB Pocket Gizmo', needs: '2.2.0', quiet: true },
  // Show the COLOR button's color the gizmo is set to now.
  connected: (gizmo, choose) => { const name = Object.keys(COLORS)[gizmo.color]; if (name) choose('button', name); },
});
