// What the Engineering Studios' patterns have in common. Each gizmo's own format,
// drawing sums and starters are in its pattern.js, which must match custom.h
// in its firmware sketch.
//
// A pattern: { name, <row>: [step] }. A step: { l, t, fade }
//   l     each light's value: a brightness 0-15, or a color on the RGB gizmo
//   t     how long it lasts, in 20 ms units, 1-255
//   fade  glide here from the step before, instead of switching

export const MAX_STEPS = 16;
export const NAME_LENGTH = 12;
export const UNIT = 0.02;          // seconds

// Plain ASCII only: accents come off, curly quotes go straight.
export const cleanName = name => String(name).normalize('NFD').replace(/[\u2018\u2019]/g, "'")
  .replace(/[^ -~]/g, '').slice(0, NAME_LENGTH);

// The name sits at bytes 4-15 of every record.
export const putName = (record, name) => [...cleanName(name)].forEach((c, i) => { record[4 + i] = c.charCodeAt(0); });
export const getName = record => cleanName(String.fromCharCode(...record.slice(4, 16)).replace(/\0.*$/s, ''));

// CRC-16/CCITT-FALSE, as in custom.h.
export function crc16(bytes) {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? crc << 1 ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

// Bytes to and from text that fits in a link.
export const toBase64 = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const fromBase64 = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

export const length = steps => steps.reduce((sum, step) => sum + step.t, 0);   // in units

// Which step is on at time t (ms), and how far into it.
export function stepAt(steps, t) {
  t %= length(steps) * 20;
  let k = 0;
  while (t >= steps[k].t * 20) t -= steps[k++].t * 20;
  return { k, into: t };
}

// A list of steps at time t. `levels` turns a step's lights into numbers 0-255.
export function drawSteps(steps, t, levels) {
  const { k, into } = stepAt(steps, t);
  const now = levels(steps[k].l);
  if (!steps[k].fade) return now;
  const before = levels(steps[(k || steps.length) - 1].l);
  const f = Math.floor(into * 255 / (steps[k].t * 20));
  return now.map((b, i) => before[i] + Math.trunc((b - before[i]) * f / 255));
}

// Single-color lights: a brightness of 0-15 each.
export const brightness = l => l.map(v => v * 17);

// Those gizmos never draw more than 9 lights' worth of current, so very bright
// moments come out a little dimmer. Returns how bright each light looks, 0-1.
export function asSeen(levels) {
  const duty = levels.map(v => v ? Math.max(1, Math.round(128 * (v / 255) ** 2.2)) : 0);
  const total = duty.reduce((a, b) => a + b, 0);
  const scale = total > 1152 ? 1152 / total : 1;
  return duty.map(d => (Math.floor(d * scale) / 128) ** (1 / 2.2));
}
