// Talks to a Nano-based gizmo over USB (Web Serial) to preview, save and read
// patterns. The gizmo's side is the "USB" section of each firmware sketch.
import { crc16 } from './pattern-model.js?v=1';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const hex = (n, digits) => n.toString(16).padStart(digits, '0');
const atLeast = (version, want) => {
  const have = version.split('.').map(Number), least = want.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (have[i] !== least[i]) return have[i] > least[i];
  return true;
};

// What each gizmo calls itself as it starts, and what we call it.
const NAMES = { 'Belt Gizmo': 'GBII Belt Gizmo', 'Pocket Gizmo': 'single-color Pocket Gizmo', 'RGB Pocket Gizmo': 'RGB Pocket Gizmo' };
const a = name => (/^RGB/.test(name) ? 'an ' : 'a ') + name;

// kind: 'old' (needs a firmware update), 'wrong' (another gizmo), 'lost', 'busy'
export class GizmoError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

// spec: { banner, needs, model, quiet }
//   banner  what this gizmo calls itself
//   needs   the first firmware with the USB commands
//   model   its pattern.js
//   quiet   send an empty line first, so the gizmo stops updating its lights
//           and can hear the command (the RGB gizmo is deaf while it does)
export class Gizmo {
  constructor(port, spec, onClose) {
    this.spec = spec;
    this.port = port;
    this.onClose = onClose;
    this.text = '';
    this.turn = Promise.resolve();
  }

  async connect() {
    try { await this.port.open({ baudRate: 115200 }); }
    catch { throw new GizmoError('busy', 'Couldn’t open the USB connection.'); }
    this.open = true;
    this.reader = this.port.readable.getReader();
    this.writer = this.port.writable.getWriter();
    this.pumping = this.pump();
    try {
      // Restart the gizmo, then wait for the line it prints as it starts. The
      // older Nano bootloader sits for a couple of seconds first.
      await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
      await sleep(250);
      this.text = '';
      await this.port.setSignals({ dataTerminalReady: true, requestToSend: true });
      const hello = await this.find(/GWL ([\w ]+?) v(\d+\.\d+\.\d+)/, 6000);
      const { banner, needs } = this.spec;
      if (hello && hello[1] !== banner) throw new GizmoError('wrong', `This is ${a(NAMES[hello[1]] || hello[1])}, not ${a(NAMES[banner])}.`);
      if (!hello || !atLeast(hello[2], needs)) {
        throw new GizmoError('old', hello ? `This gizmo has firmware ${hello[2]}. Your own patterns need ${needs} or newer.`
          : `This gizmo didn’t report its firmware version, so it probably has older firmware. Your own patterns need ${needs} or newer.`);
      }
      // It answers once its self-test has finished.
      let info;
      for (let i = 0; i < 8 && !info; i++) info = await this.ask('?', 600);
      const parts = info?.slice(1).split(' ');
      await sleep(60);   // let answers to the earlier tries pass
      if (!(parts?.length >= 4)) throw new GizmoError('lost', 'The gizmo stopped answering.');
      this.version = parts[0];
      this.slots = Number(parts[1]);
      this.builtIn = Number(parts[2]);
      this.color = Number(parts[4]);   // RGB only
    } catch (error) {
      await this.close();
      throw error;
    }
  }

  async pump() {
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { value, done } = await this.reader.read();
        if (done) break;
        this.text += decoder.decode(value, { stream: true });
        this.wake?.();
      }
    } catch { /* unplugged */ }
    if (this.open) this.close();
  }

  // Waits for text matching `pattern`.
  async find(pattern, ms) {
    const until = Date.now() + ms;
    for (;;) {
      const found = this.text.match(pattern);
      const left = until - Date.now();
      if (found) return found;
      if (left <= 0 || !this.open) return null;
      await new Promise(resolve => { this.wake = resolve; setTimeout(resolve, left); });
    }
  }

  // One command, one answer. Null if none came.
  async ask(line, ms = 1500) {
    if (!this.open) throw new GizmoError('lost', 'The gizmo was unplugged.');
    this.text = '';
    try {
      if (this.spec.quiet) {
        await this.writer.write(new TextEncoder().encode('\n'));
        await sleep(8);
      }
      await this.writer.write(new TextEncoder().encode(line + '\n'));
    } catch { throw new GizmoError('lost', 'The gizmo was unplugged.'); }
    return (await this.find(/^([=!].*?)\r?\n/m, ms))?.[1] ?? null;
  }

  // The same, tried again if the cable garbled it. Every command is safe to repeat.
  async command(line, ms) {
    for (let tries = 0; tries < 4; tries++) {
      const answer = await this.ask(line, ms);
      if (answer?.[0] === '=') return answer.slice(1);
      try { await this.writer.write(new TextEncoder().encode('\n')); } catch {}   // end any half-received line
      await sleep(60);
    }
    throw new GizmoError('lost', 'The gizmo didn’t answer properly.');
  }

  // Runs jobs one at a time, so a live preview can't cut into a save.
  queue(job) {
    const run = this.turn.then(job);
    this.turn = run.catch(() => {});
    return run;
  }

  async send(record) {
    for (let at = 0; at < record.length; at += 16) {
      await this.command('D' + hex(at, 2) + [...record.slice(at, at + 16)].map(b => hex(b, 2)).join(''));
    }
    return hex(crc16(record), 4);
  }

  preview(pattern) {
    return this.queue(async () => this.command('P' + await this.send(this.spec.model.encode(pattern))));
  }

  save(slot, pattern) {
    return this.queue(async () => {
      const record = this.spec.model.encode(pattern);
      await this.command(`S${slot}` + await this.send(record), 4000);
      const stored = await this.load(slot);
      if (!stored || stored.some((b, i) => b !== record[i])) throw new GizmoError('lost', 'The pattern didn’t save properly.');
    });
  }

  async load(slot) {
    const { RECORD_SIZE } = this.spec.model;
    for (let tries = 0; tries < 3; tries++) {
      const text = await this.command('R' + slot);
      if (text === '-') return null;
      const bytes = Uint8Array.from(text.match(/../g) || [], pair => parseInt(pair, 16));
      const record = bytes.slice(0, RECORD_SIZE);
      if (bytes.length === RECORD_SIZE + 2 && crc16(record) === (bytes[RECORD_SIZE] << 8 | bytes[RECORD_SIZE + 1])) return record;
    }
    throw new GizmoError('lost', 'The gizmo didn’t answer properly.');
  }

  read(slot) {
    return this.queue(async () => {
      const record = await this.load(slot);
      return record && this.spec.model.decode(record);
    });
  }

  erase(slot) { return this.queue(() => this.command('E' + slot)); }

  async close() {
    if (!this.open) return;
    this.open = false;
    this.wake?.();
    try { await this.reader.cancel(); } catch {}
    await this.pumping;
    try { this.reader.releaseLock(); } catch {}
    try { this.writer.releaseLock(); } catch {}
    try { await this.port.close(); } catch {}
    this.onClose?.();
  }
}
