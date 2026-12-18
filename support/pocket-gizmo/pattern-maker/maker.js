// The Single-Color Pocket Gizmo Engineering Studio: its boards and lights. The
// editor is shared with the other gizmos: /assets/pattern-maker.js.
import { startPatternMaker, svg } from '/assets/pattern-maker.js?v=2';
import { drawNano, drawButton, drawLogo, ringMini } from '/assets/pattern-boards.js?v=1';
import { asSeen, brightness } from '/assets/pattern-model.js?v=1';
import * as model from './pattern.js?v=1';

const COLORS = { White: [250, 250, 255], Red: [255, 45, 35], Orange: [255, 130, 25], Yellow: [255, 215, 50], Green: [60, 255, 90], Blue: [65, 125, 255] };
const BLACK = 'Black V1', WHITE = 'White V2';

// Positions from the circuit board's own drawing, in tenths of a millimeter.
const X = [78, 253, 429, 604, 779], Y = [60, 219, 378, 538, 697];
const LIGHTS = [
  ...X.map(x => [x, Y[0]]), ...Y.slice(1, 4).map(y => [X[4], y]),
  ...X.toReversed().map(x => [x, Y[4]]), ...Y.slice(1, 4).toReversed().map(y => [X[0], y]),
].map(([x, y], index) => ({ x, y, r: 33, name: `Light ${index + 1}`, row: 'ring', index }));

function board(art, { 'board-choice': which }) {
  const white = which === WHITE;
  const ink = white ? '#24262a' : '#d9dcdd';
  svg('rect', { x: 3, y: 3, width: 854, height: 1004, rx: 8, fill: white ? '#b4bac1' : '#17191b', stroke: white ? '#d9dde1' : '#34383b', 'stroke-width': 6 }, art);
  // A resistor beside every light.
  const resistor = (x, y, upright) => {
    const g = svg('g', { transform: `translate(${x} ${y})${upright ? ' rotate(90)' : ''}` }, art);
    svg('path', { d: 'M-38 0h76', stroke: '#c9ccca', 'stroke-width': 4 }, g);
    svg('rect', { x: -27, y: -11, width: 54, height: 22, rx: 8, fill: '#3f87ad' }, g);
    for (const [at, fill] of [[-18, '#b9c94a'], [-6, '#222'], [5, '#222'], [16, '#8a4a2a']]) svg('rect', { x: at, y: -11, width: 4, height: 22, fill }, g);
  };
  for (let i = 0; i < 4; i++) {
    resistor((X[i] + X[i + 1]) / 2, Y[0] + 20, true);
    resistor((X[i] + X[i + 1]) / 2, Y[4] + 5, true);
    for (const x of [X[0], X[4]]) resistor(x, (Y[i] + Y[i + 1]) / 2, false);
  }
  drawLogo(art, { x: 429, y: 360, size: 330, white });
  if (white) {
    svg('rect', { x: 42, y: 818, width: 112, height: 92, rx: 5, fill: '#3f9a4d', stroke: '#2b7036', 'stroke-width': 4 }, art);
    for (const x of [72, 124]) svg('circle', { cx: x, cy: 852, r: 16, fill: '#d9d9d4', stroke: '#777', 'stroke-width': 3 }, art);
    drawButton(art, 285, 868, 'PATTERN', ink);
  } else {
    drawButton(art, 104, 878, 'PATTERN', ink);
    svg('rect', { x: 215, y: 815, width: 130, height: 125, fill: 'none', stroke: ink, 'stroke-width': 3 }, art);
    for (const [x, y] of [[262, 850], [300, 876], [262, 902]]) svg('circle', { cx: x, cy: y, r: 9, fill: '#0c0d0e', stroke: '#c9c9c4', 'stroke-width': 4 }, art);
  }
  drawNano(art, 398, 785);
}

startPatternMaker({
  key: 'pocket-pattern-maker',
  model,
  rows: { ring: 'Steps' },
  lights: LIGHTS,
  board,
  choices: { color: Object.keys(COLORS), 'board-choice': [BLACK, WHITE] },
  still: brightness,
  look: (levels, { color }) => asSeen(levels).map(v => ({ rgb: COLORS[color], v })),
  mini: ringMini(v => ({ fill: v ? '#2f7d12' : '#fffdf4', 'fill-opacity': v ? 0.25 + 0.75 * v / 15 : 1, stroke: '#6b6a62', 'stroke-width': 0.8 })),
  describe: v => Math.round(v / 15 * 100) + '%',
  gizmo: { banner: 'Pocket Gizmo', needs: '2.1.0' },
});
