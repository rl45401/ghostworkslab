// RGB Pocket Gizmo (Arduino Nano, ATmega328P): flashes the release HEX over
// the Nano's STK500 bootloader. The page itself is /assets/updater.js.
import { parseHex, Stk500, flashImage, sha256, UpdaterError } from './stk500.js?v=2';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
// Newer Optiboot bootloader first. The older Nano bootloader is nominally
// 57600 but really runs at 58824 (16 MHz clock), and some USB chips drop
// bytes unless they match it exactly, so try its true speed first.
const BAUDS = [115200, 58824, 57600];

// Web Serial wrapped in the small read/write interface the updater core expects.
class SerialIO {
  constructor(port) { this.port = port; this.buffer = []; this.wake = null; }
  async open(baudRate) {
    await this.port.open({ baudRate });
    this.reader = this.port.readable.getReader();
    this.writer = this.port.writable.getWriter();
    this.pumping = this.pump();
  }
  async pump() {
    try {
      for (;;) {
        const { value, done } = await this.reader.read();
        if (done) break;
        for (const b of value) this.buffer.push(b);
        this.wake?.();
      }
    } catch { /* port closed or unplugged */ }
  }
  write(bytes) { return this.writer.write(bytes); }
  async read(count, timeout) {
    const until = Date.now() + timeout;
    while (this.buffer.length < count) {
      const left = until - Date.now();
      if (left <= 0) throw new Error('timeout');
      await new Promise(resolve => { this.wake = resolve; setTimeout(resolve, left); });
      this.wake = null;
    }
    return Uint8Array.from(this.buffer.splice(0, count));
  }
  async drain() { await sleep(15); this.buffer = []; }
  text() { return String.fromCharCode(...this.buffer); }
  // Toggling DTR/RTS restarts the Nano, which starts its bootloader.
  async reset() {
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
    await sleep(250);
    await this.port.setSignals({ dataTerminalReady: true, requestToSend: true });
    await sleep(50);
    this.buffer = [];
  }
  async close() {
    try { await this.reader.cancel(); } catch {}
    await this.pumping;
    this.reader.releaseLock();
    this.writer.releaseLock();
    await this.port.close();
  }
}

async function loadFirmware(release) {
  const response = await fetch(release.file, { cache: 'no-store' });
  if (!response.ok) throw new UpdaterError('Couldn’t download the firmware.', 'Check your internet connection and reload the page.');
  const text = await response.text();
  if (release.sha256 && await sha256(text) !== release.sha256) {
    throw new UpdaterError('The firmware download was damaged.', 'Reload the page and try again.');
  }
  return parseHex(text);
}

export async function flash(port, release, { progress }) {
  progress(0, 'Downloading firmware');
  const image = await loadFirmware(release);
  let io;
  try {
    let stk;
    for (const baud of BAUDS) {
      progress(0, 'Connecting to the gizmo');
      io = new SerialIO(port);
      await io.open(baud);
      await io.reset();
      stk = new Stk500(io);
      if (await stk.sync()) break;
      await io.close();
      io = null;
      stk = null;
    }
    if (!stk) {
      throw new UpdaterError('The gizmo didn’t answer.',
        'Unplug it, plug it back in, wait for the startup sweep, then try again. Check you chose the right device, and try another cable or USB port.');
    }
    await flashImage(stk, image, {
      onStage: stage => progress(stage === 'Checking what was written' ? 0.5 : 0, stage),
      onProgress: (part, f) => progress(part === 'write' ? f / 2 : 0.5 + f / 2),
    });
    await io.close();
    io = null;
    return 'The gizmo is restarting. Unplug it from the computer and plug it back into your power bank.';
  } finally {
    if (io) await io.close().catch(() => {});
  }
}

// Firmware 2.0.0 and later print their version over USB when they start.
export async function check(port, release) {
  const io = new SerialIO(port);
  try {
    await io.open(115200);
    await io.reset();
    let found;
    const until = Date.now() + 4000;
    while (!found && Date.now() < until) {
      await sleep(100);
      found = io.text().match(/GWL RGB Pocket Gizmo v(\d+\.\d+\.\d+)/);
    }
    if (!found) return 'Older firmware (before 2.0.0). The update adds the Frozen Empire Ring.';
    if (found[1] === release.version) return `v${found[1]} installed. You're up to date.`;
    return `v${found[1]} installed. Version v${release.version} is available.`;
  } finally {
    await io.close().catch(() => {});
  }
}
