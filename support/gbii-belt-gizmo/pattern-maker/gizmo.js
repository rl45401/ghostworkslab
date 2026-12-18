// Talks to a GBII Belt Gizmo over USB (Web Serial) to preview, save and read
// patterns. The gizmo's side is "USB" in GWL_Belt_Gizmo_Nano.ino, 2.1.0 on.
import { encode, decode, crc16, RECORD_SIZE } from './pattern.js?v=1';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const hex = (n, digits) => n.toString(16).padStart(digits, '0');
const atLeast = (version, want) => {
  const a = version.split('.').map(Number), b = want.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};

export const NEEDS = '2.1.0';

// kind: 'old' (needs a firmware update), 'wrong' (another gizmo), 'lost', 'busy'
export class GizmoError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

export class Gizmo {
  constructor(port, onClose) {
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
      if (hello && hello[1] !== 'Belt Gizmo') throw new GizmoError('wrong', `This is ${hello[1].startsWith("RGB") ? "an" : "a"} ${hello[1]}, not a GBII Belt Gizmo.`);
      if (!hello || !atLeast(hello[2], NEEDS)) {
        throw new GizmoError('old', hello ? `This gizmo has firmware ${hello[2]}. Your own patterns need ${NEEDS} or newer.`
          : `This gizmo didn’t report its firmware version, so it probably has the original firmware. Your own patterns need ${NEEDS} or newer.`);
      }
      // It answers once its self-test has finished.
      let info;
      for (let i = 0; i < 8 && !info; i++) info = await this.ask('?', 600);
      const parts = info?.slice(1).split(' ');
      if (parts?.length !== 4) throw new GizmoError('lost', 'The gizmo stopped answering.');
      this.version = parts[0];
      this.slots = Number(parts[1]);
      this.builtIn = Number(parts[2]);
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
    try { await this.writer.write(new TextEncoder().encode(line + '\n')); }
    catch { throw new GizmoError('lost', 'The gizmo was unplugged.'); }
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
    for (let at = 0; at < RECORD_SIZE; at += 16) {
      await this.command('D' + hex(at, 2) + [...record.slice(at, at + 16)].map(b => hex(b, 2)).join(''));
    }
    return hex(crc16(record), 4);
  }

  preview(pattern) {
    return this.queue(async () => this.command('P' + await this.send(encode(pattern))));
  }

  save(slot, pattern) {
    return this.queue(async () => {
      const record = encode(pattern);
      await this.command(`S${slot}` + await this.send(record), 4000);
      const stored = await this.load(slot);
      if (!stored || stored.some((b, i) => b !== record[i])) throw new GizmoError('lost', 'The pattern didn’t save properly.');
    });
  }

  async load(slot) {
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
      return record && decode(record);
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
