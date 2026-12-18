// The Engineering Studio page every Nano gizmo shares: the simulated board, the step
// editor, patterns kept in this browser, and sending them to a real gizmo.
// Each gizmo's maker.js calls startPatternMaker() with:
//
//   key       where this browser keeps its patterns
//   model     its pattern.js: STARTERS, toText, fromText, draw, encode, decode, RECORD_SIZE
//   rows      { id: title } for each row that has its own steps
//   lights    [{ x, y, r, name, row, index }] in the order the model draws them
//   board     (art, choices) => draws everything but the lights
//   choices   { select id: [names] }, kept with the patterns (colors, boards)
//   still     (values, choices) => a step's lights in the form model.draw gives
//   look      (levels, choices) => [{ rgb, v, unlit }]: each light's color, how
//             bright it looks (0-1), and its color when off
//   mini      { box, spots: { row: [[x, y]] }, r, fill: (value, choices) => attributes }
//   describe  (value) => words for screen readers
//   brush     () => the value a click gives a light
//   limit     (pattern) => why the gizmo can't hold it, or nothing
//   gizmo     { banner, needs, quiet }, see gizmo-usb.js
//   connected (gizmo, choose) => runs once a gizmo is connected
import { MAX_STEPS, UNIT, NAME_LENGTH, cleanName, length, stepAt } from './pattern-model.js?v=1';
import { Gizmo, GizmoError } from './gizmo-usb.js?v=1';

const $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
export const svg = (tag, attributes, parent) => {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
};
const copyOf = value => JSON.parse(JSON.stringify(value));
const levelBrush = () => Number(document.querySelector('[name=brush]:checked').value);

export function startPatternMaker(config) {
const { key: KEY, model, rows: BANKS, lights: LIGHTS, choices: CHOICES, still, look, mini } = config;
const { STARTERS, toText, fromText, draw } = model;
const brushValue = config.brush || levelBrush;
const FIRST = Object.keys(BANKS)[0];
const stepName = (which, k) => Object.keys(BANKS).length > 1 ? `${BANKS[which]}, step ${k + 1}` : `Step ${k + 1}`;

// ---------------------------------------------------------------- the board
let art;
function drawArt() {
  art.replaceChildren();
  config.board(art, state.choices);
}

function buildBoard() {
  const board = $('board');
  const defs = svg('defs', {}, board);
  art = svg('g', { 'aria-hidden': true }, board);
  drawArt();
  LIGHTS.forEach((light, i) => {
    const { x, y, r, square } = light;
    const glow = svg('radialGradient', { id: 'glow-' + i }, defs);
    light.stops = [[0.25, 0.75], [1, 0]].map(([offset, opacity]) => svg('stop', { offset, 'stop-opacity': opacity }, glow));
    const g = svg('g', { class: 'light', tabindex: 0, role: 'button', 'data-light': i }, board);
    svg('circle', { class: 'ring', cx: x, cy: y, r: r + 13 }, g);
    svg('circle', { cx: x, cy: y, r: Math.max(r, 51), fill: 'none', 'pointer-events': 'all' }, g);   // easier to tap
    if (square) svg('rect', { x: x - r, y: y - r, width: r * 2, height: r * 2, rx: 5, fill: '#e9e7df', stroke: '#8f8d86', 'stroke-width': 3 }, g);
    const lens = square ? r * 0.76 : r;
    light.lens = svg('circle', { cx: x, cy: y, r: lens, stroke: light.edge || '#26262a', 'stroke-width': 4 }, g);
    svg('ellipse', { cx: x - lens * 0.28, cy: y - lens * 0.34, rx: lens * 0.26, ry: lens * 0.17, fill: '#fff', opacity: 0.28 }, g);
    light.glow = svg('circle', { class: 'glow', cx: x, cy: y, r: r * 2.5, fill: `url(#glow-${i})` }, g);
    light.node = g;
  });
}

function paintBoard(levels) {
  look(levels, state.choices).forEach(({ rgb, v, unlit }, i) => {
    const light = LIGHTS[i];
    const off = unlit || rgb.map(c => c * 0.2 + 18);
    light.lens.setAttribute('fill', `rgb(${rgb.map((c, k) => Math.round(off[k] * (1 - v) + c * v))})`);
    light.stops.forEach(stop => stop.setAttribute('stop-color', `rgb(${rgb.map(Math.round)})`));
    light.glow.setAttribute('opacity', v.toFixed(3));
  });
}

// ---------------------------------------------------------------- state
let state = { patterns: [], now: 0, choices: Object.fromEntries(Object.entries(CHOICES).map(([id, names]) => [id, names[0]])) };
let bank = FIRST;
const at = Object.fromEntries(Object.keys(BANKS).map(id => [id, 0]));      // the chosen step in each row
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
    }
    for (const [id, names] of Object.entries(CHOICES)) if (names.includes(saved?.[id])) state.choices[id] = saved[id];
  } catch { state.patterns = []; }
  if (!state.patterns.length) {
    const name = Object.keys(STARTERS)[1];
    state.patterns = [{ name, ...STARTERS[name]() }];
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ patterns: state.patterns.map(toText), now: state.now, ...state.choices })); }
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
  const node = svg('svg', { viewBox: mini.box[which], class: 'mini', 'aria-hidden': true });
  l.forEach((v, i) => svg('circle', { cx: mini.spots[which][i][0], cy: mini.spots[which][i][1], r: mini.r[which], ...mini.fill(v, state.choices) }, node));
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
      button.setAttribute('aria-label', `${stepName(which, k)}, ${s.fade ? 'fade' : 'on/off'}, ${seconds(s.t)}`);
      button.append(miniature(which, s.l), `${s.fade ? 'Fade' : 'On/off'} ${seconds(s.t)}`);
      button.onclick = () => choose(which, k);
      return button;
    }));
    if (p[which].length < MAX_STEPS) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'add';
      add.textContent = '+';
      add.setAttribute('aria-label', Object.keys(BANKS).length > 1 ? `Add a step to the ${BANKS[which].toLowerCase()}` : 'Add a step');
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
  $('step-title').textContent = stepName(bank, k);
  document.querySelector(`[name=fade][value="${s.fade ? 1 : 0}"]`).checked = true;
  if (document.activeElement !== $('seconds')) $('seconds').value = (s.t * UNIT).toFixed(2);
  $('slider').value = toSlider(s.t);
  $('slider').setAttribute('aria-valuetext', seconds(s.t));
  $('fade-hint').textContent = s.fade ? 'Glides to these lights from the step before, over this time.' : 'Switches straight to these lights and holds them for this time.';
  $('copy').disabled = p[bank].length >= MAX_STEPS;
  if ($('copy-turn')) $('copy-turn').disabled = p[bank].length >= MAX_STEPS;
  $('remove').disabled = p[bank].length < 2;
  $('all').disabled = p[bank].length < 2;
  $('left').disabled = k === 0;
  $('right').disabled = k === p[bank].length - 1;
  $('undo').disabled = !undo.length;
  if (document.activeElement !== $('name')) $('name').value = p.name;
  $('play').textContent = playing ? 'Stop' : 'Play';
  if (!playing) $('mode').textContent = `Showing ${stepName(bank, k).replace(/^./, c => c.toLowerCase())}`;
  else $('mode').textContent = 'Playing. Click a light to edit.';

  LIGHTS.forEach(light => {
    const value = p[light.row][at[light.row]].l[light.index];
    light.node.classList.toggle('active', !playing && light.row === bank);
    light.node.setAttribute('aria-label', `${light.name}, step ${at[light.row] + 1}: ${value ? config.describe(value) : 'off'}`);
  });
  if (!playing) paintBoard(still(Object.keys(BANKS).flatMap(which => p[which][at[which]].l), state.choices));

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
    paintBoard(draw(p, t, state.choices));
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
  for (const which of Object.keys(BANKS)) at[which] = 0;
  bank = FIRST;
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

// Makes a change, unless the gizmo couldn't hold the result.
function attempt(change) {
  const before = copyOf(step().l);
  change();
  const trouble = config.limit?.(pattern());
  if (trouble) step().l = before;
  $('brush-hint').textContent = trouble || '';
  return !trouble;
}

function touch(light) {
  if (!stroke) {
    const brush = brushValue();
    bank = light.row;
    stroke = { bank, level: step().l[light.index] === brush ? 0 : brush };
    pause();
    remember();
    if (!attempt(() => { step().l[light.index] = stroke.level; })) { undo.pop(); stroke = null; }
    changed({ list: false });
    return;
  }
  if (light.row !== stroke.bank || step().l[light.index] === stroke.level) return;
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
// These buttons aren't on every gizmo's page.
const tool = (id, run) => { if ($(id)) $(id).onclick = () => { remember(); run(); pause(); changed({ list: false }); }; };
const turned = (l, by) => l.map((_, i) => l[(i - by + l.length) % l.length]);
tool('invert', () => { step().l = step().l.map(v => 15 - v); });
tool('turn-back', () => { step().l = turned(step().l, -1); });
tool('turn-on', () => { step().l = turned(step().l, 1); });
tool('copy-turn', () => { pattern()[bank].splice(at[bank] + 1, 0, { ...copyOf(step()), l: turned(step().l, 1) }); at[bank]++; });
tool('fill', () => { if (!attempt(() => { step().l = step().l.map(() => brushValue()); })) undo.pop(); });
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

// A new row of steps pushes these buttons down. Scroll along with them, so
// clicking one over and over keeps hitting it.
$('stepbox').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const before = button.getBoundingClientRect().top;
  queueMicrotask(() => {
    const moved = button.getBoundingClientRect().top - before;
    if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
  });
}, true);

// ---------------------------------------------------------------- my patterns
function setChoice(id, name) {
  if (!CHOICES[id].includes(name)) return;
  state.choices[id] = $(id).value = name;
  drawArt();
  changed({ list: false });
}
for (const [id, names] of Object.entries(CHOICES)) {
  $(id).append(...names.map(name => new Option(name, name)));
  $(id).onchange = event => setChoice(id, event.target.value);
}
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
  const found = new Gizmo(port, { ...config.gizmo, model }, () => {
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
  config.connected?.(gizmo, setChoice);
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

// ---------------------------------------------------------------- the guide
// "New here? Start here", from scripts/studio-guide.mjs. Stays closed once
// someone closes it. The walk shows its steps one at a time while they work.
const GUIDE = 'gwl-studio-guide';
function startGuide() {
  const guide = $('guide');
  if (!guide) return;
  try { if (localStorage.getItem(GUIDE) === 'closed') guide.open = false; } catch { /* stays open */ }
  guide.addEventListener('toggle', () => { try { localStorage.setItem(GUIDE, guide.open ? 'open' : 'closed'); } catch { /* not remembered */ } });

  // Four steps of a ready-made pattern, as the pages of the flip book.
  const { [FIRST]: pages } = STARTERS[Object.keys(STARTERS)[1]]();
  $('flip').replaceChildren(...pages.slice(2, 6).map((s, k) => {
    const page = document.createElement('div');
    page.append(miniature(FIRST, s.l), `Step ${k + 1}`);
    return page;
  }));

  document.addEventListener('click', event => {
    if (!event.target.closest('a[href="#trouble"]')) return;
    event.preventDefault();
    guide.open = $('trouble').open = true;
    $('trouble').scrollIntoView();
    $('trouble').querySelector('summary').focus({ preventScroll: true });
  });

  const stops = [...$('walk').querySelectorAll('[data-at]')];
  const coach = document.createElement('section');
  coach.className = 'coach';
  coach.hidden = true;
  coach.setAttribute('aria-label', 'Walkthrough');
  coach.innerHTML = '<div role="status"><b></b><p></p></div><div class="row"><button class="btn quiet" type="button">Back</button><button class="btn quiet go" type="button">Next</button><button class="btn quiet push" type="button">Close</button></div>';
  document.body.append(coach);
  const [back, next, close] = coach.querySelectorAll('button');
  let stop = 0;
  const unmark = () => document.querySelectorAll('.spot').forEach(node => node.classList.remove('spot'));
  const show = n => {
    stop = n;
    unmark();
    coach.querySelector('b').textContent = `${n + 1} of ${stops.length}`;
    coach.querySelector('p').innerHTML = stops[n].innerHTML;
    back.disabled = !n;
    next.textContent = n === stops.length - 1 ? 'Done' : 'Next';
    const target = document.querySelector(stops[n].dataset.at);
    target.classList.add('spot');
    const { top, bottom, height } = target.getBoundingClientRect();
    const room = innerHeight - coach.offsetHeight;
    if (top < 80 || bottom > room - 10) scrollBy({ top: top - Math.max(80, (room - height) / 2) });
  };
  const end = () => { coach.hidden = true; unmark(); document.body.style.paddingBottom = ''; };
  $('walk-start').onclick = () => {
    $('starter').value = 'Blank';
    $('new').click();
    coach.hidden = false;
    document.body.style.paddingBottom = coach.offsetHeight + 'px';
    show(0);
    next.focus({ preventScroll: true });
  };
  back.onclick = () => show(stop - 1);
  next.onclick = () => { if (stop === stops.length - 1) end(); else show(stop + 1); };
  close.onclick = end;
}

// ---------------------------------------------------------------- start
load();
buildBoard();
for (const id of Object.keys(CHOICES)) $(id).value = state.choices[id];
if (!navigator.serial) $('unsupported').hidden = false;
openLink();
refresh();
render();
startGuide();
requestAnimationFrame(frame);
}
