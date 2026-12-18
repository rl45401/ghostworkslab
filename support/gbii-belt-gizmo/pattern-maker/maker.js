// The GBII Belt Gizmo Engineering Studio: its board and lights. The editor is shared
// with the other gizmos: /assets/pattern-maker.js.
import { startPatternMaker, svg } from '/assets/pattern-maker.js?v=2';
import { asSeen, brightness } from '/assets/pattern-model.js?v=1';
import * as model from './pattern.js?v=2';

// Positions come from the circuit board's own drawing. Lights are listed in
// the gizmo's order: top row left to right, then D8-D12 of the bottom five.
const COLORS = { Green: [60, 255, 90], Red: [255, 50, 35], Yellow: [255, 205, 40], Blue: [70, 130, 255], White: [255, 250, 235] };
const LIGHTS = [
  ...[215, 372, 529, 686, 843, 1000, 1150].map((x, i) => ({ x, y: 125, r: 56, name: `Top light ${i + 1}` })),
  { x: 467, y: 1135, r: 31, name: 'Bottom five, lower right', color: 'White' },
  { x: 235, y: 1037, r: 31, name: 'Bottom five, upper left', color: 'Yellow' },
  { x: 235, y: 1142, r: 31, name: 'Bottom five, lower left', color: 'Blue' },
  { x: 352, y: 1039, r: 31, name: 'Bottom five, upper middle', color: 'Red' },
  { x: 352, y: 1142, r: 31, name: 'Bottom five, lower middle', color: 'Green' },
].map((light, i) => ({ ...light, edge: '#5d100c', row: i < 7 ? 'top' : 'bottom', index: i < 7 ? i : i - 7 }));

function board(art) {
  svg('path', { d: 'M291 1250H781V1362H291zM823 1250H1090V1362H823z', fill: '#8a1712' }, art);
  for (let i = 0; i < 15; i++) svg('rect', { x: 296 + i * 32.6, y: 1264, width: 26, height: 93, fill: '#d8ae5c' }, art);
  for (let i = 0; i < 8; i++) svg('rect', { x: 828 + i * 33, y: 1264, width: 26, height: 93, fill: '#d8ae5c' }, art);
  svg('path', { d: 'M69 12H1306V370H1209V1260H167V370H69z', fill: '#c1211b', stroke: '#ea4236', 'stroke-width': 10 }, art);
  svg('path', { d: 'M215 300V480L470 735H560M372 300V420L560 610M686 300V470M843 300V420L815 450V470M1000 300L905 395V560L830 640M467 1000V930L560 840M235 900V790L330 700H470', fill: 'none', stroke: '#c93028', 'stroke-width': 5 }, art);
  const resistor = (x, y) => {
    svg('path', { d: `M${x - 44} ${y}h88`, stroke: '#d5d5d0', 'stroke-width': 5 }, art);
    svg('rect', { x: x - 30, y: y - 12, width: 60, height: 24, rx: 9, fill: '#5f9ac0' }, art);
    for (const [at, fill] of [[-19, '#c33'], [-7, '#c33'], [5, '#222'], [18, '#a87a2e']]) svg('rect', { x: x + at, y: y - 12, width: 5, height: 24, fill }, art);
  };
  [215, 370, 525, 681, 836, 991, 1147].forEach(x => resistor(x, 266));
  [[235, 952], [352, 950], [467, 1039], [235, 1231], [352, 1232]].forEach(([x, y]) => resistor(x, y));
  svg('rect', { x: 572, y: 462, width: 240, height: 520, rx: 20, fill: '#191a1b', stroke: '#2d2f30', 'stroke-width': 5 }, art);
  svg('rect', { x: 655, y: 590, width: 74, height: 100, rx: 6, fill: '#050606' }, art);
  svg('rect', { x: 669, y: 652, width: 46, height: 22, rx: 4, fill: '#d8d3c8' }, art);
  svg('circle', { cx: 682, cy: 612, r: 7, fill: '#ff4a3a' }, art);
  svg('rect', { x: 1108, y: 422, width: 70, height: 70, rx: 6, fill: '#d9d9d4' }, art);
  svg('circle', { cx: 1143, cy: 457, r: 19, fill: '#1c1c1c' }, art);
  svg('circle', { cx: 1043, cy: 1001, r: 29, fill: '#161718', stroke: '#c9c9c4', 'stroke-width': 5 }, art);
  svg('rect', { x: 1008, y: 1106, width: 70, height: 74, rx: 4, fill: '#4c9a4f' }, art);
  for (const x of [1027, 1059]) svg('circle', { cx: x, cy: 1140, r: 11, fill: '#d9d9d4' }, art);
  const label = (x, y, text, size = 22) => { svg('text', { x, y, 'font-size': size, 'text-anchor': 'middle' }, art).textContent = text; };
  label(1143, 528, 'PATTERN');
  label(1043, 1216, 'DAUGHTER BOARD', 20);
  label(1060, 1246, 'GHOSTWORKSLAB.COM', 20);
}

startPatternMaker({
  key: 'gbii-pattern-maker',
  model,
  rows: { top: 'Top row', bottom: 'Bottom five' },
  lights: LIGHTS,
  board,
  choices: { color: Object.keys(COLORS) },
  still: brightness,
  look: (levels, { color }) => asSeen(levels).map((v, i) => ({ rgb: COLORS[LIGHTS[i].color || color], v })),
  mini: {
    box: { top: '0 0 52 20', bottom: '0 0 52 24' },
    spots: { top: LIGHTS.slice(0, 7).map((_, i) => [4 + i * 7.3, 10]), bottom: [[37, 18], [15, 6], [15, 18], [26, 6], [26, 18]] },
    r: { top: 3.1, bottom: 4 },
    fill: v => ({ fill: v ? '#2f7d12' : '#fffdf4', 'fill-opacity': v ? 0.25 + 0.75 * v / 15 : 1, stroke: '#6b6a62', 'stroke-width': 0.8 }),
  },
  describe: v => Math.round(v / 15 * 100) + '%',
  gizmo: { banner: 'Belt Gizmo', needs: '2.1.0' },
});
