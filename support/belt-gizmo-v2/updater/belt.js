// Belt Gizmo V2 (Seeed XIAO ESP32-C6): writes the four images listed in
// manifest.json at their offsets with Espressif's esptool-js, the library ESP
// Web Tools is built on, and checks each one by MD5 after writing. The page
// itself is /assets/updater.js.
//
// Saved patterns and settings live in their own flash area, which this never
// touches unless the visitor ticks Repair (a full erase first).
import { ESPLoader, Transport } from '/assets/esptool/esptool-0.7.1.js';
import { UpdaterError } from '/assets/updater.js';
import { md5 } from './md5.js';

const CHIP = 'ESP32-C6';

async function loadFirmware(release) {
  const response = await fetch('manifest.json', { cache: 'no-store' });
  if (!response.ok) throw new UpdaterError('Couldn’t load the firmware details.', 'Check your internet connection and reload the page.');
  const manifest = await response.json();
  const build = manifest.builds.find(b => b.chipFamily === CHIP);
  if (!build || manifest.version !== release.version) {
    throw new UpdaterError('The firmware details don’t match.', 'Reload the page and try again.');
  }
  const parts = await Promise.all(build.parts.map(async part => {
    const file = await fetch(part.path, { cache: 'no-store' });
    if (!file.ok) throw new UpdaterError('Couldn’t download the firmware.', 'Check your internet connection and reload the page.');
    return { address: part.offset, data: new Uint8Array(await file.arrayBuffer()) };
  }));
  const app = parts.find(part => part.address === 0x10000);
  if (!app || (release.appBytes && app.data.length !== release.appBytes)) {
    throw new UpdaterError('The firmware download was damaged.', 'Reload the page and try again.');
  }
  return { parts, app };
}

// Connect to the controller's ROM bootloader, run `job`, then restart the gizmo.
async function withLoader(port, job) {
  const log = [];
  const terminal = { clean() {}, write(text) { log.push(text); }, writeLine(text) { log.push(text); } };
  const transport = new Transport(port, false);
  const loader = new ESPLoader({ transport, baudrate: 115200, terminal });
  try {
    try {
      await loader.main('default_reset');
    } catch (error) {
      if (/open/i.test(error?.message) || error?.name === 'NetworkError' || error?.name === 'InvalidStateError') throw error;
      console.debug(log.join('\n'));
      throw new UpdaterError('The gizmo didn’t answer.',
        'Unplug it and plug it back in, then try again. If that doesn’t work, hold the tiny B (BOOT) button on the XIAO controller while you plug the cable in, release it, and try again.');
    }
    if (loader.chip?.CHIP_NAME !== CHIP) {
      throw new UpdaterError('That isn’t a Belt Gizmo V2.', `The device you chose is an ${loader.chip?.CHIP_NAME || 'unknown chip'}. Choose the gizmo from the list and try again.`);
    }
    const result = await job(loader);
    await loader.after('hard_reset');
    return result;
  } finally {
    await transport.disconnect().catch(() => {});
  }
}

export async function flash(port, release, { repair, progress }) {
  progress(0, 'Downloading firmware');
  const { parts } = await loadFirmware(release);
  progress(0, 'Connecting to the gizmo');
  return withLoader(port, async loader => {
    if (repair) {
      progress(0, 'Erasing everything (repair)');
      await loader.eraseFlash();
    }
    const sizes = parts.map(part => part.data.length);
    const total = sizes.reduce((a, b) => a + b, 0);
    progress(0, 'Writing and checking firmware');
    await loader.writeFlash({
      fileArray: parts,
      flashSize: 'keep',
      flashMode: 'keep',
      flashFreq: 'keep',
      eraseAll: false,
      compress: true,
      calculateMD5Hash: md5,
      reportProgress: (index, written, size) => {
        const before = sizes.slice(0, index).reduce((a, b) => a + b, 0);
        progress((before + sizes[index] * (size ? written / size : 1)) / total);
      },
    });
    return repair
      ? 'Repair erased your saved patterns and settings. Unplug the USB cable and switch the 9 V board back on, then re-import your backup in SETTINGS → IMPORT JSON and re-enter your pack’s Wi-Fi in the PACK tab.'
      : 'Your saved patterns and settings were kept. Unplug the USB cable and switch the 9 V board back on. The new version shows on the app’s SETTINGS tab.';
  });
}

// The installed app is compared with the release by MD5, computed by the
// controller itself, so no firmware support is needed.
export async function check(port, release) {
  const { app } = await loadFirmware(release);
  return withLoader(port, async loader => {
    const installed = await loader.flashMd5sum(app.address, app.data.length);
    return installed === md5(app.data)
      ? `v${release.version} installed. You're up to date.`
      : `Older or different firmware is installed. Version v${release.version} is available.`;
  });
}
