// RGB Pocket Gizmo patterns: the record the gizmo stores and the sums that
// draw it. The record format and drawing must match custom.h in the firmware
// sketch.
//
// The model itself is described in /assets/pattern-model.js. One row, `ring`:
// 16 lights, clockwise from the top-left corner. Each light is a color:
//   0                off
//   1-0xffff         RGB565, as sent to the light
//   BUTTON + 1..3    whatever the COLOR button is set to: dim, medium, full
import { MAX_STEPS, putName, getName, toBase64, fromBase64, drawSteps } from '/assets/pattern-model.js?v=1';

export const RECORD_SIZE = 200;
export const MAX_COLORS = 12;
export const BUTTON = 0x10000;
const MAGIC = 0xb3, PALETTE = 16, START = 40, SIZE = 10;

export const to565 = ([r, g, b]) => Math.round(r * 31 / 255) << 11 | Math.round(g * 63 / 255) << 5 | Math.round(b * 31 / 255);
export const from565 = v => {
  const r = v >> 11, g = v >> 5 & 63, b = v & 31;
  return [r << 3 | r >> 2, g << 2 | g >> 4, b << 3 | b >> 2];
};

// The pattern's own colors, in the order they first appear.
export const palette = pattern => [...new Set(pattern.ring.flatMap(step => step.l))].filter(v => v && v < BUTTON);

export function encode(pattern) {
  const record = new Uint8Array(RECORD_SIZE);
  const colors = palette(pattern);
  if (colors.length > MAX_COLORS) throw new Error('Too many colors');
  record[0] = MAGIC;
  record[1] = pattern.ring.length;
  putName(record, pattern.name);
  colors.forEach((v, i) => { record[PALETTE + i * 2] = v & 255; record[PALETTE + i * 2 + 1] = v >> 8; });
  pattern.ring.forEach((step, k) => {
    const at = START + k * SIZE;
    step.l.forEach((v, i) => {
      const n = !v ? 0 : v >= BUTTON ? 12 + v - BUTTON : 1 + colors.indexOf(v);
      record[at + (i >> 1)] |= i & 1 ? n << 4 : n;
    });
    record[at + 8] = step.fade ? 1 : 0;
    record[at + 9] = step.t;
  });
  return record;
}

export function decode(record) {
  const count = record[1];
  if (record.length !== RECORD_SIZE || record[0] !== MAGIC || count < 1 || count > MAX_STEPS) throw new Error('Not a pattern');
  const value = n => !n ? 0 : n > 12 ? BUTTON + n - 12 : record[PALETTE + n * 2 - 2] | record[PALETTE + n * 2 - 1] << 8;
  return {
    name: getName(record),
    ring: Array.from({ length: count }, (_, k) => {
      const s = record.subarray(START + k * SIZE);
      return {
        l: Array.from({ length: 16 }, (_, i) => value(i & 1 ? s[i >> 1] >> 4 : s[i >> 1] & 15)),
        t: Math.max(1, s[9]),
        fade: !!(s[8] & 1),
      };
    }),
  };
}

// A pattern small enough for a link: the record without its unused steps.
export const toText = pattern => toBase64(encode(pattern).slice(0, START + pattern.ring.length * SIZE));
export function fromText(text) {
  const bytes = fromBase64(text);
  if (bytes.length !== START + bytes[1] * SIZE || bytes.length > RECORD_SIZE) throw new Error('Not a pattern');
  const record = new Uint8Array(RECORD_SIZE);
  record.set(bytes);
  return decode(record);
}

// The COLOR button's choices, as in the firmware. Rainbow has no fixed color.
export const COLORS = {
  'White': [255, 255, 255], 'Red': [255, 0, 0], 'Orange': [255, 165, 0], 'Yellow': [255, 255, 0], 'Green': [0, 255, 0],
  'Blue': [0, 0, 255], 'Purple': [128, 0, 255], 'Cyan': [0, 255, 255], 'Magenta': [255, 0, 255], 'Ice Blue': [64, 160, 255],
  'Gold': [255, 215, 0], 'Deep Pink': [255, 20, 147], 'Rainbow': null,
};
export const LEVELS = [0, 26, 90, 255];   // off, dim, medium, full

function rainbow(hue) {
  const at = (hue & 31) << 3, third = at * 86 >> 8, two = at * 171 >> 8;
  return [
    [255 - third, third, 0], [171, 85 + third, 0], [171 - two, 170 + third, 0], [0, 255 - third, third],
    [0, 171 - two, 85 + two], [third, 0, 255 - third], [85 + third, 0, 171 - third], [170 + third, 0, 85 - third],
  ][hue >> 5];
}

// A step's lights as red, green, blue, 0-255, one after another.
export const still = (l, { button } = {}, t = 0) => l.flatMap((v, i) => {
  if (v < BUTTON) return from565(v);
  const color = COLORS[button] || rainbow(Math.floor(t / 16) + i * 16 & 255);
  return color.map(c => Math.floor(c * LEVELS[v - BUTTON] / 255));
});

// The same at whole millisecond t, as sent to the lights.
export const draw = (pattern, t, choices) => drawSteps(pattern.ring, t, l => still(l, choices, t));

// ---------------------------------------------------------------- starters
// Each letter is a color in `key`; a dot is off. Clockwise: 5 along the top, 3
// down the right side, 5 back along the bottom, 3 up the left side.
const shade = (rgb, level) => to565(rgb.map(c => c * level / 255));
const B = { X: BUTTON + 3, x: BUTTON + 2, o: BUTTON + 1 };
const maker = key => (text, t, fade = false) => ({ l: [...text].map(c => c === '.' ? 0 : key[c]), t, fade });
const turn = (text, by) => text.slice(-by % 16 || 16) + text.slice(0, -by % 16 || 16);
const around = (step, text, t, count = 16, by = 1) => Array.from({ length: count }, (_, k) => step(turn(text, k * by), t));

const SLIME = [40, 255, 10];
export const STARTERS = {
  'Blank': () => ({ ring: [maker({})('................', 25)] }),
  'Slime comet': () => ({ ring: around(maker({ A: to565(SLIME), B: shade(SLIME, 130), C: shade(SLIME, 60), D: shade(SLIME, 22), E: shade(SLIME, 9) }), 'A.........EDDCCB', 4) }),
  'My color': () => ({ ring: around(maker(B), 'X............oox', 4) }),
  'Dark spot': () => ({ ring: around(maker(B), '.xxxxxxxxxxxxxxo', 4) }),
  'Color wheel': () => ({ ring: around(maker({ a: to565([255, 0, 0]), b: to565([255, 90, 0]), c: to565([200, 200, 0]), d: to565([0, 255, 0]), e: to565([0, 200, 160]), f: to565([0, 60, 255]), g: to565([110, 0, 255]), h: to565([255, 0, 110]) }), 'aabbccddeeffgghh', 6) }),
  'Ecto lights': () => {
    const s = maker({ b: to565([0, 40, 255]), w: to565([255, 255, 255]) });
    return { ring: [s('bbb..........bbb', 10), s('................', 4), s('bbb..........bbb', 10), s('................', 4), s('...bbbbbbb......', 10), s('................', 4), s('...bbbbbbb......', 10), s('................', 4), s('w...w...w...w...', 5), s('................', 8)] };
  },
  'Proton beam': () => {
    const s = maker({ r: to565([255, 40, 0]), o: to565([255, 110, 0]), b: to565([20, 80, 255]), w: to565([160, 190, 255]), d: shade([255, 40, 0], 40) });
    return { ring: ['rodbwrdorodbwrdo', 'drodbwrdorodbwrd', 'orwrodbdrorwdobr', 'bdorwrodbdrorwdo', 'wbrdorodwbrdorod', 'dwbrdorodwbrdoro'].map(x => s(x, 4)) };
  },
  'Containment': () => {
    const s = maker({ R: to565([255, 0, 0]), r: shade([255, 0, 0], 12), g: shade([0, 255, 0], 120) });
    return { ring: [s('RRRRRRRRRRRRRRRR', 20, true), s('rrrrrrrrrrrrrrrr', 20, true), s('RRRRRRRRRRRRRRRR', 20, true), s('rrrrrrrrrrrrrrrr', 20, true), s('gggggggggggggggg', 40, true), s('gggggggggggggggg', 40), s('rrrrrrrrrrrrrrrr', 30, true)] };
  },
  'Mood slime': () => {
    const s = maker({ p: to565([255, 10, 90]), q: shade([255, 10, 90], 60), v: to565([130, 0, 200]) });
    return { ring: [s('pqvqpqvqpqvqpqvq', 45, true), s('qvqpqvqpqvqpqvqp', 45, true), s('vqpqvqpqvqpqvqpq', 45, true), s('qpqvqpqvqpqvqpqv', 45, true)] };
  },
};
