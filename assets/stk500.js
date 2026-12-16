// Ghostworks Lab · Pocket Gizmo web updaters (RGB and single-color) core.
// Talks to the Arduino Nano's serial bootloader (Optiboot or the older
// ATmegaBOOT) with the STK500 v1 protocol. Transport-agnostic: `io` provides
// write(Uint8Array), read(count, timeoutMs) and drain().

const STK = {
  OK: 0x10, INSYNC: 0x14, EOP: 0x20,
  GET_SYNC: 0x30, ENTER_PROGMODE: 0x50, LEAVE_PROGMODE: 0x51,
  LOAD_ADDRESS: 0x55, PROG_PAGE: 0x64, READ_PAGE: 0x74, READ_SIGN: 0x75,
};

export const NANO = {
  pageSize: 128,
  // Room left by the older 2 KB bootloader; Optiboot leaves more, but this is the safe limit.
  maxBytes: 30720,
  signatures: ['1e950f', '1e9514'], // ATmega328P, ATmega328
};

export class UpdaterError extends Error {
  constructor(message, hint, { final = false } = {}) { super(message); this.hint = hint; this.final = final; }
}

function dropout(error) {
  if (error instanceof UpdaterError) return error;
  return new UpdaterError('The connection to the gizmo kept dropping out.',
    'Plug the gizmo straight into the computer, not a hub, dock or adapter, using a short USB data cable. Then reload the page and try again. Nothing is harmed: an interrupted update can always be run again.');
}

// Parse Intel HEX into a flat image starting at address 0.
export function parseHex(text) {
  const bytes = new Map();
  let base = 0;
  let sawEnd = false;
  let top = 0;
  for (const [n, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    if (line[0] !== ':' || line.length < 11 || line.length % 2 === 0) throw new Error(`Bad HEX line ${n + 1}`);
    const rec = [];
    for (let i = 1; i < line.length; i += 2) rec.push(parseInt(line.slice(i, i + 2), 16));
    if (rec.some(Number.isNaN)) throw new Error(`Bad HEX line ${n + 1}`);
    const [len, hi, lo, type] = rec;
    if (rec.length !== len + 5) throw new Error(`Bad HEX length on line ${n + 1}`);
    if ((rec.reduce((a, b) => a + b, 0) & 0xff) !== 0) throw new Error(`Bad HEX checksum on line ${n + 1}`);
    const data = rec.slice(4, 4 + len);
    if (type === 0) {
      const at = base + (hi << 8 | lo);
      data.forEach((b, i) => bytes.set(at + i, b));
      top = Math.max(top, at + len);
    } else if (type === 1) {
      sawEnd = true;
      break;
    } else if (type === 2) {
      base = (data[0] << 8 | data[1]) << 4;
    } else if (type === 4) {
      base = (data[0] << 8 | data[1]) << 16;
    } // types 3 and 5 (start address) are not used by AVR bootloaders
  }
  if (!sawEnd) throw new Error('HEX file is incomplete');
  const image = new Uint8Array(top).fill(0xff);
  for (const [at, b] of bytes) image[at] = b;
  return image;
}

export class Stk500 {
  constructor(io, { log = () => {} } = {}) {
    this.io = io;
    this.log = log;
    this.retries = 0;
    this.readSize = NANO.pageSize; // shrinks if long replies keep losing bytes
    this.restarts = 0;    // restarts into the bootloader, for the log
    this.stuck = 0;       // restarts since the last step that worked
    this.where = '';      // what's being done, for the log
  }

  // Older Nano bootloaders, or a marginal USB link, can lose the odd byte of
  // a reply. Writing or reading a page again is harmless, so on a short or
  // garbled reply: drop what's left, re-sync with the bootloader, try again.
  // Both bootloaders give up and start the gizmo's program when a command
  // arrives garbled (Optiboot within 16 ms, the older one after 5 bad bytes),
  // so if re-syncing fails, restart the gizmo into its bootloader and carry on
  // from the same page.
  async retry(step, attempts = 8, onRetry = () => {}) {
    for (let attempt = 1; ; attempt++) {
      try {
        const result = await step();
        this.stuck = 0;
        return result;
      } catch (error) {
        if (attempt >= attempts) throw dropout(error);
        this.retries++;
        this.log(`Retrying ${this.where} after: ${error.message}`);
        onRetry(error);
        await this.io.drain();
        if (!await this.sync(1500) && !await this.restart()) throw dropout(error);
      }
    }
  }

  // Gives up after 8 restarts in a row that don't get the update moving again.
  // Each restart waits a different time before saying hello, in case a
  // bootloader starts up slower or faster than expected.
  async restart() {
    const settle = [450, 650, 300];
    while (this.io.reset && this.stuck < 8) {
      const wait = settle[this.stuck % settle.length];
      this.stuck++;
      this.restarts++;
      this.log(`Restarting the gizmo into its bootloader (wait ${wait} ms)`);
      await this.io.reset(wait);
      if (!await this.sync()) continue;
      try {
        await this.command([STK.ENTER_PROGMODE]);
        return true;
      } catch { /* garbled again: restart again */ }
    }
    return false;
  }

  async command(bytes, replyLength = 0, timeout = 1000) {
    await this.io.write(Uint8Array.from([...bytes, STK.EOP]));
    const reply = await this.io.read(replyLength + 2, timeout);
    if (reply[0] !== STK.INSYNC || reply[reply.length - 1] !== STK.OK) {
      throw new UpdaterError('The gizmo stopped answering during the update.',
        'Unplug it, plug it back in, reload the page and try again.');
    }
    return reply.slice(1, 1 + replyLength);
  }

  // Say hello until the bootloader answers. One hello at a time, with time
  // for a slow USB link to answer: if hellos pile up while the bootloader
  // isn't reading, it can be left holding half of one, and Optiboot quits as
  // soon as the next command doesn't fit (see SerialIO.reset in nano-updater.js).
  async sync(windowMs = 2000) {
    const until = Date.now() + windowMs;
    while (Date.now() < until) {
      await this.io.drain();
      await this.io.write(Uint8Array.of(STK.GET_SYNC, STK.EOP));
      try {
        const reply = await this.io.read(2, 300);
        if (reply[0] === STK.INSYNC && reply[1] === STK.OK) {
          await this.io.drain(60); // any late answer to an earlier hello
          return true;
        }
      } catch { /* no answer yet */ }
    }
    return false;
  }

  async signature() {
    this.where = 'signature';
    const sig = await this.retry(() => this.command([STK.READ_SIGN], 3));
    return [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async loadAddress(byteAddress) {
    const word = byteAddress >> 1;
    await this.command([STK.LOAD_ADDRESS, word & 0xff, word >> 8]);
  }

  async write(image, { pageSize = NANO.pageSize, onProgress = () => {} } = {}) {
    const pages = Math.ceil(image.length / pageSize);
    await this.retry(() => this.command([STK.ENTER_PROGMODE]));
    for (let p = 0; p < pages; p++) {
      const page = new Uint8Array(pageSize).fill(0xff);
      page.set(image.subarray(p * pageSize, (p + 1) * pageSize));
      this.where = `write page ${p + 1}/${pages}`;
      await this.retry(async () => {
        await this.loadAddress(p * pageSize);
        await this.command([STK.PROG_PAGE, 0, pageSize, 0x46, ...page], 0, 2000);
      });
      onProgress((p + 1) / pages);
    }
  }

  async verify(image, { pageSize = NANO.pageSize, onProgress = () => {} } = {}) {
    const pages = Math.ceil(image.length / pageSize);
    // Short reads survive a lossy link far better than long ones, so a read
    // that comes back short halves the read size (down to 16 bytes) from then on.
    const shrink = () => { this.readSize = Math.max(16, this.readSize / 2); };
    for (let p = 0; p < pages; p++) {
      const pageEnd = Math.min((p + 1) * pageSize, image.length);
      for (let at = p * pageSize; at < pageEnd;) {
        const start = at;
        this.where = `check page ${p + 1}/${pages}`;
        await this.retry(async () => {
          const expected = image.subarray(start, Math.min(start + this.readSize, pageEnd));
          await this.loadAddress(start);
          const got = await this.command([STK.READ_PAGE, 0, expected.length, 0x46], expected.length, 250);
          // A mismatch is re-read too, in case the reply was garbled on the way back.
          for (let i = 0; i < expected.length; i++) {
            if (got[i] !== expected[i]) {
              throw new UpdaterError(`Check failed at byte ${start + i}.`,
                'Run the update again. If it keeps failing, try another USB cable or port.');
            }
          }
          at = start + expected.length;
        }, 8, shrink);
      }
      onProgress((p + 1) / pages);
    }
  }

  async finish() {
    await this.command([STK.LEAVE_PROGMODE]);
  }
}

// Flash a HEX image: check the chip, write, read back, restart.
export async function flashImage(stk, image, { onStage = () => {}, onProgress = () => {} } = {}) {
  if (image.length > NANO.maxBytes) throw new UpdaterError('This firmware is too large for the gizmo.', '', { final: true });
  onStage('Checking the controller');
  const sig = await stk.signature();
  if (!NANO.signatures.includes(sig)) {
    throw new UpdaterError(`This doesn't look like a Pocket Gizmo controller (chip ${sig}).`,
      'Make sure you picked the right device in the list.', { final: true });
  }
  onStage('Writing firmware');
  await stk.write(image, { onProgress: f => onProgress('write', f) });
  onStage('Checking what was written');
  await stk.verify(image, { onProgress: f => onProgress('verify', f) });
  // Everything is written and checked. If the goodbye gets lost, the
  // bootloader starts the new firmware on its own anyway.
  await stk.finish().catch(() => {});
}

export async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}
