// RGB Pocket Gizmo (Arduino Nano, ATmega328P): flashes the release HEX over
// the Nano's STK500 bootloader. The page itself is /assets/updater.js.
import { parseHex, Stk500, flashImage, sha256, UpdaterError } from './stk500.js?v=4';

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
      if (left <= 0) {
        const got = this.buffer.slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(' ');
        throw new Error(this.buffer.length ? `timeout (got ${this.buffer.length} of ${count}: ${got})` : 'timeout (no reply)');
      }
      await new Promise(resolve => { this.wake = resolve; setTimeout(resolve, left); });
      this.wake = null;
    }
    return Uint8Array.from(this.buffer.splice(0, count));
  }
  async drain(ms = 15) { await sleep(ms); this.buffer = []; }
  text() { return String.fromCharCode(...this.buffer); }
  // Toggling DTR/RTS restarts the Nano, which starts its bootloader.
  // Optiboot (the "new bootloader") blinks the LED for about 0.4 s before it
  // reads anything, and anything sent meanwhile piles up and gets cut short,
  // so wait that out. It still listens for most of a second afterwards, and
  // the older bootloader waits longer still.
  async reset(settleMs = 450) {
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
    await sleep(250);
    await this.port.setSignals({ dataTerminalReady: true, requestToSend: true });
    await sleep(settleMs);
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

// USB chips Pocket Gizmo controllers use, for the support details.
const CHIPS = { 0x0403: 'FTDI', 0x1a86: 'CH340 (WCH)', 0x10c4: 'CP210x (Silicon Labs)', 0x2341: 'Arduino' };
const hex4 = n => n === undefined ? '?' : n.toString(16).padStart(4, '0');

// A plain-text record of the attempt, so a failed update can be diagnosed
// from what the visitor copies. No personal information goes in it.
function startLog(port, release) {
  const t0 = performance.now();
  const lines = [];
  const note = text => {
    if (lines.length < 400) lines.push(`${((performance.now() - t0) / 1000).toFixed(1)}s ${text}`);
  };
  const info = port.getInfo?.() || {};
  const platform = navigator.userAgentData?.platform || navigator.platform || '?';
  const browser = (navigator.userAgentData?.brands || []).map(b => `${b.brand} ${b.version}`).join(', ') || navigator.userAgent;
  note(`RGB Pocket Gizmo updater, firmware ${release.version}`);
  note(`${platform}; ${browser}`);
  note(`USB ${hex4(info.usbVendorId)}:${hex4(info.usbProductId)} ${CHIPS[info.usbVendorId] || ''}`.trim());
  return { note, text: () => lines.join('\n') };
}

export async function flash(port, release, { progress }) {
  progress(0, 'Downloading firmware');
  const image = await loadFirmware(release);
  const log = startLog(port, release);
  let io;
  let answered = false;
  let failure;
  try {
    // Try each bootloader speed. If the gizmo answers at one but the update
    // keeps dropping out, carry on to the next: a USB chip that can't match
    // one speed exactly may manage another.
    for (const baud of BAUDS) {
      progress(0, answered ? 'Trying again at another speed' : 'Connecting to the gizmo');
      io = new SerialIO(port);
      await io.open(baud);
      await io.reset();
      const stk = new Stk500(io, { log: log.note });
      if (!await stk.sync()) {
        log.note(`No answer at ${baud} baud`);
        await io.close();
        io = null;
        continue;
      }
      answered = true;
      log.note(`Bootloader answered at ${baud} baud`);
      try {
        await flashImage(stk, image, {
          onStage: stage => { log.note(stage); progress(stage === 'Checking what was written' ? 0.5 : 0, stage); },
          onProgress: (part, f) => progress(part === 'write' ? f / 2 : 0.5 + f / 2),
        });
        await io.close();
        io = null;
        return 'The gizmo is restarting. Unplug it from the computer and plug it back into your power bank.';
      } catch (error) {
        log.note(`Stopped at ${baud} baud: ${error.message} (retries ${stk.retries}, restarts ${stk.restarts})`);
        failure = error;
        await io.close().catch(() => {});
        io = null;
        if (error.final || !(error instanceof UpdaterError)) break;
      }
    }
    if (!answered) {
      failure = new UpdaterError('The gizmo didn’t answer.',
        'Unplug it, plug it back in, wait for the startup sweep, then try again. Check you chose the right device, and try another cable or USB port.');
    }
    failure.details = log.text();
    throw failure;
  } catch (error) {
    if (!error.details) {
      log.note(`Error: ${error.message}`);
      error.details = log.text();
    }
    throw error;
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
