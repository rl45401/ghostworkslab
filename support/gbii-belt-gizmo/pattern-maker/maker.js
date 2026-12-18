// The GBII Belt Gizmo Pattern Maker page: the simulated board, the step
// editor, patterns kept in this browser, and sending them to a real gizmo.
import { MAX_STEPS, UNIT, NAME_LENGTH, STARTERS, cleanName, toText, fromText, length, stepAt, draw, asSeen } from './pattern.js?v=1';
import { Gizmo, GizmoError } from './gizmo.js?v=1';

const $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attributes, parent) => {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
};
const copyOf = value => JSON.parse(JSON.stringify(value));
const BANKS = { top: 'Top row', bottom: 'Bottom five' };

// ---------------------------------------------------------------- the board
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
].map((light, i) => ({ ...light, bank: i < 7 ? 'top' : 'bottom', index: i < 7 ? i : i - 7 }));

function buildBoard() {
  const board = $('board');
  const defs = svg('defs', {}, board);
  for (const [name, rgb] of Object.entries(COLORS)) {
    const glow = svg('radialGradient', { id: 'glow-' + name }, defs);
    svg('stop', { offset: 0.25, 'stop-color': `rgb(${rgb})`, 'stop-opacity': 0.75 }, glow);
    svg('stop', { offset: 1, 'stop-color': `rgb(${rgb})`, 'stop-opacity': 0 }, glow);
  }
  const art = svg('g', { 'aria-hidden': true }, board);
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

  LIGHTS.forEach((light, i) => {
    const { x, y, r } = light;
    const g = svg('g', { class: 'light', tabindex: 0, role: 'button', 'data-light': i }, board);
    svg('circle', { class: 'ring', cx: x, cy: y, r: r + 13 }, g);
    svg('circle', { cx: x, cy: y, r: Math.max(r, 51), fill: 'none', 'pointer-events': 'all' }, g);   // easier to tap
    light.lens = svg('circle', { cx: x, cy: y, r, stroke: '#5d100c', 'stroke-width': 4 }, g);
    svg('ellipse', { cx: x - r * 0.28, cy: y - r * 0.34, rx: r * 0.26, ry: r * 0.17, fill: '#fff', opacity: 0.28 }, g);
    light.glow = svg('circle', { class: 'glow', cx: x, cy: y, r: r * 2.5 }, g);
    light.node = g;
  });
}

function paintBoard(levels) {
  asSeen(levels).forEach((v, i) => {
    const light = LIGHTS[i];
    const color = light.color || state.color;
    const rgb = COLORS[color].map(c => Math.round(c * 0.2 + (c - c * 0.2) * v + 18 * (1 - v)));
    light.lens.setAttribute('fill', `rgb(${rgb})`);
    light.glow.setAttribute('fill', `url(#glow-${color})`);
    light.glow.setAttribute('opacity', v.toFixed(3));
  });
}

// ---------------------------------------------------------------- state
const KEY = 'gbii-pattern-maker';
let state = { patterns: [], now: 0, color: 'Green' };
let bank = 'top';
const at = { top: 0, bottom: 0 };      // the chosen step in each row
let playing = true;
let startedAt = performance.now();
let undo = [];
let undoTag = '';

const pattern = () => state.patterns[state.now];
const step = () => pattern()[bank][at[bank]];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.patterns?.length) {
      // Through the record format and back, so damaged data can't get in.
      state.patterns = saved.patterns.map(text => fromText(text));
      state.now = Math.min(Math.max(0, saved.now | 0), state.patterns.length - 1);
      if (COLORS[saved.color]) state.color = saved.color;
    }
  } catch { state.patterns = []; }
  if (!state.patterns.length) state.patterns = [{ name: 'Scanner', ...STARTERS.Scanner() }];
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ patterns: state.patterns.map(toText), now: state.now, color: state.color })); }
  catch { say('This browser isn’t letting the page save. Copy the link to keep your pattern.'); }
}

// Call before changing the pattern. Changes with the same tag in a row (such
// as dragging the time slider) undo as one.
function remember(tag = '') {
  if (!tag || tag !== undoTag) undo.push(JSON.stringify(pattern()));
  if (undo.length > 100) undo.shift();
  undoTag = tag;
}

function changed({ list = true } = {}) {
  save();
  render(list);
  sendLive();
}

const say = text => { $('mine-status').textContent = text; };

// ---------------------------------------------------------------- drawing
function miniature(which, l) {
  const spots = which === 'top' ? l.map((_, i) => [4 + i * 7.3, 10]) : [[37, 18], [15, 6], [15, 18], [26, 6], [26, 18]];
  const node = svg('svg', { viewBox: which === 'top' ? '0 0 52 20' : '0 0 52 24', 'aria-hidden': true });
  l.forEach((v, i) => svg('circle', { cx: spots[i][0], cy: spots[i][1], r: which === 'top' ? 3.1 : 4, fill: v ? '#2f7d12' : '#fffdf4', 'fill-opacity': v ? 0.25 + 0.75 * v / 15 : 1, stroke: '#6b6a62', 'stroke-width': 0.8 }, node));
  return node;
}

const seconds = units => (units * UNIT).toFixed(2).replace(/0$/, '') + ' s';

function render(list = true) {
  const p = pattern();
  for (const which of Object.keys(BANKS)) {
    at[which] = Math.min(at[which], p[which].length - 1);
    const section = document.querySelector(`[data-bank=${which}]`);
    const steps = section.querySelector('.steps');
    section.querySelector('.len').textContent = `${p[which].length} of ${MAX_STEPS} steps, repeats every ${seconds(length(p[which]))}`;
    const focused = steps.contains(document.activeElement);
    steps.replaceChildren(...p[which].map((s, k) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'step';
      button.setAttribute('aria-pressed', which === bank && k === at[which]);
      button.setAttribute('aria-label', `${BANKS[which]}, step ${k + 1}, ${s.fade ? 'fade' : 'on/off'}, ${seconds(s.t)}`);
      button.append(miniature(which, s.l), `${s.fade ? 'Fade' : 'On/off'} ${seconds(s.t)}`);
      button.onclick = () => choose(which, k);
      return button;
    }));
    if (p[which].length < MAX_STEPS) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'add';
      add.textContent = '+';
      add.setAttribute('aria-label', `Add a step to the ${BANKS[which].toLowerCase()}`);
      add.onclick = () => {
        remember();
        const last = p[which].at(-1);
        p[which].push({ l: last.l.map(() => 0), t: last.t, fade: last.fade });
        bank = which;
        at[which] = p[which].length - 1;
        pause();
        changed();
      };
      steps.append(add);
    }
    if (focused) steps.children[at[which]]?.focus();
  }

  const s = step();
  const k = at[bank];
  $('step-title').textContent = `${BANKS[bank]}, step ${k + 1}`;
  document.querySelector(`[name=fade][value="${s.fade ? 1 : 0}"]`).checked = true;
  if (document.activeElement !== $('seconds')) $('seconds').value = (s.t * UNIT).toFixed(2);
  $('slider').value = toSlider(s.t);
  $('slider').setAttribute('aria-valuetext', seconds(s.t));
  $('fade-hint').textContent = s.fade ? 'Glides to these lights from the step before, over this time.' : 'Switches straight to these lights and holds them for this time.';
  $('copy').disabled = p[bank].length >= MAX_STEPS;
  $('remove').disabled = p[bank].length < 2;
  $('all').disabled = p[bank].length < 2;
  $('left').disabled = k === 0;
  $('right').disabled = k === p[bank].length - 1;
  $('undo').disabled = !undo.length;
  if (document.activeElement !== $('name')) $('name').value = p.name;
  $('play').textContent = playing ? 'Stop' : 'Play';
  if (!playing) $('mode').textContent = `Showing ${BANKS[bank].toLowerCase()}, step ${k + 1}`;
  else $('mode').textContent = 'Playing. Click a light to edit.';

  LIGHTS.forEach(light => {
    const value = p[light.bank][at[light.bank]].l[light.index];
    light.node.classList.toggle('active', !playing && light.bank === bank);
    light.node.setAttribute('aria-label', `${light.name}, step ${at[light.bank] + 1}: ${value ? Math.round(value / 15 * 100) + '%' : 'off'}`);
  });
  if (!playing) paintBoard([...p.top[at.top].l, ...p.bottom[at.bottom].l].map(v => v * 17));

  if (list) {
    $('mine').replaceChildren(...state.patterns.map((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.name || 'Untitled';
      button.setAttribute('aria-pressed', i === state.now);
      button.onclick = () => open(i);
      return button;
    }));
    renderSlots();
  }
}

function frame(now) {
  if (playing) {
    const p = pattern();
    const t = Math.max(0, Math.floor(now - startedAt));
    paintBoard(draw(p, t));
    for (const which of Object.keys(BANKS)) {
      const { k } = stepAt(p[which], t);
      document.querySelectorAll(`[data-bank=${which}] .step`).forEach((node, i) => node.classList.toggle('on', i === k));
    }
  }
  requestAnimationFrame(frame);
}

function play() { playing = true; startedAt = performance.now(); }
function pause() { playing = false; }

function choose(which, k) {
  bank = which;
  at[which] = k;
  undoTag = '';
  pause();
  render(false);
}

function open(i) {
  state.now = i;
  undo = [];
  undoTag = '';
  at.top = at.bottom = 0;
  bank = 'top';
  play();
  changed();
}

function add(item) {
  state.patterns.push(item);
  open(state.patterns.length - 1);
}

// ---------------------------------------------------------------- editing
// Press a light to set it, and drag across others to set them the same.
let stroke = null;
const lightAt = event => LIGHTS[document.elementFromPoint(event.clientX, event.clientY)?.closest?.('.light')?.dataset.light];

function touch(light) {
  const brush = Number(document.querySelector('[name=brush]:checked').value);
  if (!stroke) {
    bank = light.bank;
    const was = step().l[light.index];
    stroke = { bank, level: was === brush ? 0 : brush };
    remember();
    pause();
  }
  if (light.bank !== stroke.bank) return;
  if (step().l[light.index] === stroke.level) return;
  step().l[light.index] = stroke.level;
  changed({ list: false });
}

$('board').addEventListener('pointerdown', event => {
  const light = lightAt(event);
  if (!light || event.button) return;
  event.preventDefault();
  stroke = null;
  touch(light);
});
addEventListener('pointermove', event => {
  const light = stroke && lightAt(event);
  if (light) touch(light);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { stroke = null; });
$('board').addEventListener('keydown', event => {
  const light = LIGHTS[event.target.closest?.('.light')?.dataset.light];
  if (!light || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.preventDefault();
  touch(light);
  stroke = null;
});

// The slider gives short times more room than long ones.
const MIN = 2, MAX = 255;
const toSlider = t => Math.round(100 * Math.log(Math.max(t, MIN) / MIN) / Math.log(MAX / MIN));
const fromSlider = v => Math.round(MIN * (MAX / MIN) ** (v / 100));
function setTime(t, tag) {
  if (!Number.isFinite(t)) return;
  remember(tag + bank + at[bank]);
  step().t = Math.min(MAX, Math.max(MIN, Math.round(t)));
  changed({ list: false });
}
$('slider').oninput = event => setTime(fromSlider(event.target.value), 'time');
$('seconds').oninput = event => { if (event.target.value) setTime(event.target.value / UNIT, 'time'); };
$('seconds').onchange = event => { event.target.value = (step().t * UNIT).toFixed(2); };
document.querySelectorAll('[name=fade]').forEach(radio => {
  radio.onchange = () => { remember(); step().fade = radio.value === '1'; changed({ list: false }); };
});

$('play').onclick = () => { if (playing) pause(); else play(); document.querySelectorAll('.step.on').forEach(n => n.classList.remove('on')); render(false); };
$('copy').onclick = () => { remember(); pattern()[bank].splice(at[bank] + 1, 0, copyOf(step())); at[bank]++; pause(); changed({ list: false }); };
$('remove').onclick = () => { remember(); pattern()[bank].splice(at[bank], 1); at[bank] = Math.max(0, at[bank] - 1); changed({ list: false }); };
$('invert').onclick = () => { remember(); step().l = step().l.map(v => 15 - v); pause(); changed({ list: false }); };
$('all').onclick = () => { remember(); const { t, fade } = step(); pattern()[bank].forEach(s => Object.assign(s, { t, fade })); changed({ list: false }); };
const move = by => { remember(); const steps = pattern()[bank]; const [s] = steps.splice(at[bank], 1); at[bank] += by; steps.splice(at[bank], 0, s); changed({ list: false }); };
$('left').onclick = () => move(-1);
$('right').onclick = () => move(1);
$('undo').onclick = () => { state.patterns[state.now] = JSON.parse(undo.pop()); undoTag = ''; changed(); };
$('name').oninput = event => {
  remember('name');
  const clean = cleanName(event.target.value);
  if (clean !== event.target.value) event.target.value = clean;
  pattern().name = clean;
  changed();
};

// ---------------------------------------------------------------- my patterns
$('color').append(...Object.keys(COLORS).map(name => new Option(name, name)));
$('color').onchange = event => { state.color = event.target.value; changed({ list: false }); };
$('starter').append(...Object.keys(STARTERS).map(name => new Option(name, name)));
$('new').onclick = () => {
  const starter = $('starter').value;
  let name = starter === 'Blank' ? 'My pattern' : starter;
  for (let n = 2; state.patterns.some(p => p.name === name); n++) name = `${(starter === 'Blank' ? 'My pattern' : starter).slice(0, NAME_LENGTH - 1 - String(n).length)} ${n}`;
  add({ name, ...STARTERS[starter]() });
  if (starter === 'Blank') { pause(); render(); }
  say(`Started “${name}”.`);
  $('board').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
$('share').onclick = async () => {
  const link = location.origin + location.pathname + '#p=' + toText(pattern());
  try { await navigator.clipboard.writeText(link); say('Link copied. Anyone who opens it gets their own copy of this pattern.'); }
  catch { prompt('Copy this link:', link); }
};
$('delete').onclick = () => {
  const { name } = pattern();
  if (!confirm(`Delete “${name || 'Untitled'}” from this browser? This can’t be undone. Patterns already on your gizmo stay there.`)) return;
  state.patterns.splice(state.now, 1);
  if (!state.patterns.length) state.patterns = [{ name: 'My pattern', ...STARTERS.Blank() }];
  open(Math.max(0, state.now - 1));
  say(`Deleted “${name || 'Untitled'}”.`);
};

function openLink() {
  const text = location.hash.match(/^#p=([\w-]+)$/)?.[1];
  if (!text) return;
  history.replaceState(null, '', location.pathname);
  try {
    const item = fromText(text);
    const have = state.patterns.findIndex(p => toText(p) === toText(item));
    if (have >= 0) open(have); else add(item);
    say(`Opened “${item.name || 'Untitled'}” from a link.`);
  } catch { say('That pattern link is damaged or incomplete.'); }
}
addEventListener('hashchange', openLink);

// ---------------------------------------------------------------- the gizmo
let gizmo = null;
let onBoard = [];                        // what each slot holds, or null
let busy = false;
let liveTimer;

function result(text) { $('sent').hidden = !text; $('sent').textContent = text || ''; }

function problem(error) {
  const box = $('error');
  box.hidden = !error;
  if (!error) return;
  console.error(error);
  const bold = document.createElement('b');
  bold.textContent = error instanceof GizmoError ? error.message : 'Something went wrong.';
  box.replaceChildren(bold, ' ');
  if (error.kind === 'old') {
    const link = document.createElement('a');
    link.href = '../updater/';
    link.textContent = 'Open the firmware updater';
    box.append(link, ', then come back. Your patterns here are saved.');
  } else if (error.kind === 'wrong') {
    box.append('Nothing was changed.');
  } else if (error.kind === 'busy') {
    box.append('Another program or tab may be using it. Close Arduino IDE and other gizmo tabs, unplug the gizmo, plug it back in and try again.');
  } else {
    box.append('Check the cable, unplug the gizmo, plug it back in and connect again.');
  }
}

async function work(job) {
  if (busy) return;
  busy = true;
  clearTimeout(liveTimer);
  problem(null);
  result('');
  refresh();
  try { await job(); } catch (error) { problem(error); }
  busy = false;
  refresh();
}

function refresh() {
  $('offline').hidden = !!gizmo;
  $('online').hidden = !gizmo;
  $('connect').disabled = busy || !navigator.serial;
  $('connect').textContent = busy && !gizmo ? 'Connecting…' : 'Connect';
  $('disconnect').disabled = busy;
  renderSlots();
}

function renderSlots() {
  if (!gizmo) return;
  $('slots').replaceChildren(...onBoard.map((item, slot) => {
    const row = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = `${gizmo.builtIn + slot + 1}. ${item ? item.name || 'Untitled' : 'Empty'}`;
    if (!item) name.className = 'empty';
    const button = (text, run, disabled) => {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'btn quiet';
      node.textContent = text;
      node.disabled = busy || !!disabled;
      node.onclick = run;
      node.setAttribute('aria-label', `${text}, place ${gizmo.builtIn + slot + 1}`);
      return node;
    };
    const mine = pattern();
    const same = item && toText(item) === toText(mine);
    row.append(name, button(same ? 'Saved' : `Save “${mine.name || 'Untitled'}” here`, () => work(async () => {
      if (item && !confirm(`Replace “${item.name || 'Untitled'}” on the gizmo with “${mine.name || 'Untitled'}”?`)) return;
      const copy = copyOf(mine);
      await gizmo.save(slot, copy);
      onBoard[slot] = copy;
      result(`“${copy.name || 'Untitled'}” is on your gizmo as pattern ${gizmo.builtIn + slot + 1}, and playing now.`);
    }), same));
    if (item) {
      row.append(
        button('Open', () => {
          const have = state.patterns.findIndex(p => toText(p) === toText(item));
          if (have >= 0) open(have); else add(copyOf(item));
          say(`Opened “${item.name || 'Untitled'}” from the gizmo.`);
        }),
        button('Remove', () => work(async () => {
          if (!confirm(`Remove “${item.name || 'Untitled'}” from the gizmo?`)) return;
          await gizmo.erase(slot);
          onBoard[slot] = null;
          result(`Removed “${item.name || 'Untitled'}” from the gizmo.`);
        })),
      );
    }
    return row;
  }));
}

$('connect').onclick = () => work(async () => {
  let port;
  try { port = await navigator.serial.requestPort(); }
  catch (error) { if (error.name === 'NotFoundError') return; throw error; }   // closed the list
  const found = new Gizmo(port, () => {
    if (gizmo !== found) return;
    gizmo = null;
    $('live').checked = false;
    if (!leaving) problem(new GizmoError('lost', 'The gizmo was disconnected.'));
    refresh();
  });
  await found.connect();
  const slots = [];
  try { for (let slot = 0; slot < found.slots; slot++) slots.push(await found.read(slot)); }
  catch (error) { await found.close(); throw error; }
  if (!found.open) throw new GizmoError('lost', 'The gizmo was disconnected.');
  gizmo = found;
  onBoard = slots;
  $('who').textContent = `Connected, firmware ${gizmo.version}`;
});

let leaving = false;
$('disconnect').onclick = () => work(async () => {
  leaving = true;
  await gizmo?.close();
  leaving = false;
  result('Disconnected. You can unplug the gizmo.');
});

// Live preview: plays on the gizmo without saving. Waits for a pause in the
// editing so it isn't restarted on every click.
function sendLive() {
  clearTimeout(liveTimer);
  if (!gizmo || !$('live').checked) return;
  liveTimer = setTimeout(() => {
    if (!gizmo || busy) return;
    gizmo.preview(copyOf(pattern())).catch(problem);
  }, 350);
}
$('live').onchange = sendLive;

// ---------------------------------------------------------------- start
buildBoard();
load();
$('color').value = state.color;
if (!navigator.serial) $('unsupported').hidden = false;
openLink();
refresh();
render();
requestAnimationFrame(frame);
