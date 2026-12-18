// GBII Belt Gizmo (Arduino Nano, ATmega328P; not the ESP32 Belt Gizmo V2):
// flashes the release HEX over the Nano's STK500 bootloader, old or new. The
// work is shared with the Pocket Gizmos in /assets/nano-updater.js; the page
// is /assets/updater.js.
import { nanoAdapter } from '/assets/nano-updater.js?v=1';

export const { flash, check } = nanoAdapter({
  name: 'GBII Belt Gizmo',
  banner: /GWL Belt Gizmo v(\d+\.\d+\.\d+)/,
  older: 'Original firmware (before 2.0.0). The update adds 8 new patterns, smooth dimming and room for your own patterns.',
  done: 'The gizmo is restarting. Unplug it from the computer, then switch it on at the daughter board.',
  // This firmware drives D2-D13 as light outputs. Both Pocket Gizmos are
  // wired differently (the RGB one has its buttons on D2 and D3).
  wrongBoard: {
    banner: /GWL (?:RGB )?Pocket Gizmo v(\d+\.\d+\.\d+)/,
    message: 'This is a Pocket Gizmo, not a GBII Belt Gizmo. Nothing was changed.',
    hint: 'Find the right updater for it at ghostworkslab.com/support.',
  },
});
