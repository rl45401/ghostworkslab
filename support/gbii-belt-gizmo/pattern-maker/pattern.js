// GBII Belt Gizmo patterns: the model the Pattern Maker edits, the record the
// gizmo stores, and the sums that draw it. The record format and drawing must
// match custom.h in the firmware sketch.
//
// A pattern: { name, top: [step], bottom: [step] }. A step: { l, t, fade }
//   l     brightness of each light, 0-15 (7 for the top row, 5 for the cluster)
//   t     how long it lasts, in 20 ms units, 1-255
//   fade  glide here from the step before, instead of switching

export const RECORD_SIZE = 176;
export const MAX_STEPS = 16;
export const NAME_LENGTH = 12;
export const UNIT = 0.02;          // seconds
const MAGIC = 0xb1;
const SIZES = { top: 7, bottom: 5 };
const STARTS = { top: 16, bottom: 96 };

// Plain ASCII only: accents come off, curly quotes go straight.
export const cleanName = name => String(name).normalize('NFD').replace(/[\u2018\u2019]/g, "'")
  .replace(/[^ -~]/g, '').slice(0, NAME_LENGTH);

export function encode(pattern) {
  const record = new Uint8Array(RECORD_SIZE);
  record[0] = MAGIC;
  record[1] = pattern.top.length;
  record[2] = pattern.bottom.length;
  [...cleanName(pattern.name)].forEach((c, i) => { record[4 + i] = c.charCodeAt(0); });
  for (const bank of ['top', 'bottom']) {
    pattern[bank].forEach((step, k) => {
      const at = STARTS[bank] + k * 5;
      step.l.forEach((v, i) => { record[at + (i >> 1)] |= i & 1 ? v << 4 : v; });
      if (step.fade) record[at + 3] |= 0x10;
      record[at + 4] = step.t;
    });
  }
  return record;
}

export function decode(record) {
  const counts = { top: record[1], bottom: record[2] };
  if (record.length !== RECORD_SIZE || record[0] !== MAGIC
    || Object.values(counts).some(n => n < 1 || n > MAX_STEPS)) throw new Error('Not a pattern');
  const name = cleanName(String.fromCharCode(...record.slice(4, 16)).replace(/\0.*$/s, ''));
  const pattern = { name };
  for (const bank of ['top', 'bottom']) {
    pattern[bank] = Array.from({ length: counts[bank] }, (_, k) => {
      const s = record.subarray(STARTS[bank] + k * 5);
      return {
        l: Array.from({ length: SIZES[bank] }, (_, i) => i & 1 ? s[i >> 1] >> 4 : s[i >> 1] & 15),
        t: Math.max(1, s[4]),
        fade: !!(s[3] & 0x10),
      };
    });
  }
  return pattern;
}

// CRC-16/CCITT-FALSE, as in custom.h.
export function crc16(bytes) {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? crc << 1 ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

// A pattern small enough for a link: the record without its unused steps.
export function toText(pattern) {
  const r = encode(pattern);
  const bytes = [...r.slice(0, 16 + r[1] * 5), ...r.slice(96, 96 + r[2] * 5)];
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function fromText(text) {
  const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const [, top, bottom] = bytes;
  if (bytes.length !== 16 + (top + bottom) * 5) throw new Error('Not a pattern');
  const record = new Uint8Array(RECORD_SIZE);
  record.set(bytes.slice(0, 16 + top * 5));
  record.set(bytes.slice(16 + top * 5), 96);
  return decode(record);
}

export const length = steps => steps.reduce((sum, step) => sum + step.t, 0);   // in units

// Which step is on at time t (ms), and how far into it.
export function stepAt(steps, t) {
  t %= length(steps) * 20;
  let k = 0;
  while (t >= steps[k].t * 20) t -= steps[k++].t * 20;
  return { k, into: t };
}

function drawSteps(steps, t) {
  const { k, into } = stepAt(steps, t);
  const now = steps[k];
  if (!now.fade) return now.l.map(v => v * 17);
  const before = steps[(k || steps.length) - 1];
  const f = Math.floor(into * 255 / (now.t * 20));
  return now.l.map((v, i) => {
    const a = before.l[i] * 17;
    return a + Math.trunc((v * 17 - a) * f / 255);
  });
}

// The 12 lights' brightness, 0-255, at whole millisecond t, before the current limit.
export const draw = (pattern, t) => [...drawSteps(pattern.top, t), ...drawSteps(pattern.bottom, t)];

// The gizmo never draws more than 9 lights' worth of current, so very bright
// moments come out a little dimmer. Returns how bright each light looks, 0-1.
export function asSeen(levels) {
  const duty = levels.map(v => v ? Math.max(1, Math.round(128 * (v / 255) ** 2.2)) : 0);
  const total = duty.reduce((a, b) => a + b, 0);
  const scale = total > 1152 ? 1152 / total : 1;
  return duty.map(d => (Math.floor(d * scale) / 128) ** (1 / 2.2));
}

// ---------------------------------------------------------------- starters
const top = (text, t, fade = false) => ({ l: [...text].map(c => parseInt(c, 16)), t, fade });
// Cluster as it looks on the board, "UL UM / LL LM LR", in the gizmo's order.
const low = (text, t, fade = false) => {
  const [ul, um, ll, lm, lr] = [...text.replace('/', '')].map(c => parseInt(c, 16));
  return { l: [lr, ul, ll, um, lm], t, fade };
};

export const STARTERS = {
  'Blank': () => ({ top: [top('0000000', 25)], bottom: [low('00/000', 25)] }),
  'Scanner': () => ({
    top: ['f500000', '5f50000', '05f5000', '005f500', '0005f50', '00005f5', '000005f', '00005f5', '0005f50', '005f500', '05f5000', '5f50000'].map(s => top(s, 5)),
    bottom: [low('ff/fff', 30, true), low('22/222', 30, true)],
  }),
  'Breathe': () => ({
    top: [top('fffffff', 60, true), top('1111111', 60, true)],
    bottom: [low('11/111', 60, true), low('ff/fff', 60, true)],
  }),
  'Chase': () => ({
    top: ['f000000', '0f00000', '00f0000', '000f000', '0000f00', '00000f0', '000000f'].map(s => top(s, 6)),
    bottom: ['f0/000', '0f/000', '00/00f', '00/0f0', '00/f00'].map(s => low(s, 10)),
  }),
  'Fill up': () => ({
    top: ['f000000', 'ff00000', 'fff0000', 'ffff000', 'fffff00', 'ffffff0', 'fffffff'].map(s => top(s, 8)).concat(top('0000000', 14), top('fffffff', 8), top('0000000', 25, true)),
    bottom: [low('ff/fff', 12), low('00/000', 12)],
  }),
  'Wig-wag': () => ({
    top: [top('fff0000', 15), top('0000fff', 15)],
    bottom: [low('ff/000', 15), low('00/fff', 15)],
  }),
  'Heartbeat': () => ({
    top: [top('05fff50', 6, true), top('0000000', 10, true), top('5fffff5', 6, true), top('0000000', 35, true)],
    bottom: [low('ff/ff5', 6, true), low('00/000', 10, true), low('ff/fff', 6, true), low('00/000', 35, true)],
  }),
  'Trap doors': () => ({
    top: ['000f000', '00fff00', '0fffff0', 'fffffff'].map(s => top(s, 8)).concat(top('fffffff', 25), ...['0fffff0', '00fff00', '000f000', '0000000'].map(s => top(s, 6)), top('0000000', 20)),
    bottom: [low('88/880', 10, true), low('33/330', 10, true), low('88/880', 10, true), low('00/00f', 20), low('00/000', 20)],
  }),
};
