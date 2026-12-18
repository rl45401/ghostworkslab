// GBII Belt Gizmo patterns: the model the Engineering Studio edits, the record the
// gizmo stores, and the sums that draw it. The record format and drawing must
// match custom.h in the firmware sketch.
//
// The model itself is described in /assets/pattern-model.js. Two rows: 7 lights
// on top and 5 in the cluster, each light's brightness 0-15.
import { MAX_STEPS, putName, getName, toBase64, fromBase64, drawSteps, brightness } from '/assets/pattern-model.js?v=1';

export const RECORD_SIZE = 176;
const MAGIC = 0xb1;
const SIZES = { top: 7, bottom: 5 };
const STARTS = { top: 16, bottom: 96 };

export function encode(pattern) {
  const record = new Uint8Array(RECORD_SIZE);
  record[0] = MAGIC;
  record[1] = pattern.top.length;
  record[2] = pattern.bottom.length;
  putName(record, pattern.name);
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
  const pattern = { name: getName(record) };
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

// A pattern small enough for a link: the record without its unused steps.
export function toText(pattern) {
  const r = encode(pattern);
  const bytes = [...r.slice(0, 16 + r[1] * 5), ...r.slice(96, 96 + r[2] * 5)];
  return toBase64(bytes);
}

export function fromText(text) {
  const bytes = fromBase64(text);
  const [, top, bottom] = bytes;
  if (bytes.length !== 16 + (top + bottom) * 5) throw new Error('Not a pattern');
  const record = new Uint8Array(RECORD_SIZE);
  record.set(bytes.slice(0, 16 + top * 5));
  record.set(bytes.slice(16 + top * 5), 96);
  return decode(record);
}

// The 12 lights' brightness, 0-255, at whole millisecond t, before the current limit.
export const draw = (pattern, t) => [...drawSteps(pattern.top, t, brightness), ...drawSteps(pattern.bottom, t, brightness)];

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
