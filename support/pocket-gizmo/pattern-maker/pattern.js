// Single-Color Pocket Gizmo patterns: the record the gizmo stores and the sums
// that draw it. The record format and drawing must match custom.h in the
// firmware sketch.
//
// The model itself is described in /assets/pattern-model.js. One row, `ring`:
// 16 lights, clockwise from the top-left corner, each light's brightness 0-15.
import { MAX_STEPS, putName, getName, toBase64, fromBase64, drawSteps, brightness } from '/assets/pattern-model.js?v=1';

export const RECORD_SIZE = 176;
const MAGIC = 0xb2, START = 16, SIZE = 10;

export function encode(pattern) {
  const record = new Uint8Array(RECORD_SIZE);
  record[0] = MAGIC;
  record[1] = pattern.ring.length;
  putName(record, pattern.name);
  pattern.ring.forEach((step, k) => {
    const at = START + k * SIZE;
    step.l.forEach((v, i) => { record[at + (i >> 1)] |= i & 1 ? v << 4 : v; });
    record[at + 8] = step.fade ? 1 : 0;
    record[at + 9] = step.t;
  });
  return record;
}

export function decode(record) {
  const count = record[1];
  if (record.length !== RECORD_SIZE || record[0] !== MAGIC || count < 1 || count > MAX_STEPS) throw new Error('Not a pattern');
  return {
    name: getName(record),
    ring: Array.from({ length: count }, (_, k) => {
      const s = record.subarray(START + k * SIZE);
      return {
        l: Array.from({ length: 16 }, (_, i) => i & 1 ? s[i >> 1] >> 4 : s[i >> 1] & 15),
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

// The 16 lights' brightness, 0-255, at whole millisecond t, before the current limit.
export const draw = (pattern, t) => drawSteps(pattern.ring, t, brightness);

// ---------------------------------------------------------------- starters
// Lights as hex digits, clockwise: 5 along the top, 3 down the right side,
// 5 back along the bottom, 3 up the left side.
const step = (text, t, fade = false) => ({ l: [...text].map(c => parseInt(c, 16)), t, fade });
const turn = (text, by) => text.slice(-by % 16 || 16) + text.slice(0, -by % 16 || 16);
const around = (text, t, count = 16, by = 1, fade = false) => Array.from({ length: count }, (_, k) => step(turn(text, k * by), t, fade));

export const STARTERS = {
  'Blank': () => ({ ring: [step('0000000000000000', 25)] }),
  'Comet': () => ({ ring: around('f000000000012469', 4) }),
  'Dark spot': () => ({ ring: around('0bbbbbbbbbbbbbb6', 4) }),
  'Breathe': () => ({ ring: [step('ffffffffffffffff', 70, true), step('1111111111111111', 70, true)] }),
  'Two by two': () => ({ ring: around('ff000000ff000000', 5, 8) }),
  'Wipe down': () => ({ ring: [
    step('fffff00000000000', 8), step('ffffff000000000f', 8), step('fffffff0000000ff', 8),
    step('ffffffff00000fff', 8), step('ffffffffffffffff', 20), step('0000000000000000', 25, true),
  ] }),
  'Heartbeat': () => ({ ring: [step('ffffffffffffffff', 5, true), step('2222222222222222', 9, true), step('ffffffffffffffff', 5, true), step('1111111111111111', 40, true)] }),
  'Corners': () => ({ ring: [step('f000f000f000f000', 12, true), step('00f000f000f000f0', 12, true)] }),
  'Twinkle': () => ({ ring: [
    step('f003008100f02005', 9, true), step('20f0010f3001080f', 9, true), step('0810f3000f200010', 9, true),
    step('10002f08100f0f30', 9, true), step('03f00010f8002001', 9, true), step('0f0180f00010f002', 9, true),
  ] }),
};
