// Single-Color Pocket Gizmo (Arduino Nano, ATmega328P, black V1 and white V2
// boards): flashes the release HEX over the Nano's STK500 bootloader, old or
// new. The work is shared with the RGB Pocket Gizmo in /assets/nano-updater.js;
// the page is /assets/updater.js.
import { nanoAdapter } from '/assets/nano-updater.js?v=1';

export const { flash, check } = nanoAdapter({
  name: 'Single-Color Pocket Gizmo',
  banner: /GWL Pocket Gizmo v(\d+\.\d+\.\d+)/,
  older: 'Original firmware (before 2.0.0). The update adds the Frozen Empire Ring, 10 new patterns and room for your own.',
  done: 'The gizmo is restarting. Unplug it from the computer and plug it back into its power source.',
  // This firmware drives D2-D13 as light outputs. On the RGB Pocket Gizmo
  // D2 and D3 are its buttons, so it must never go on that board.
  wrongBoard: {
    banner: /GWL RGB Pocket Gizmo v(\d+\.\d+\.\d+)/,
    message: 'This is an RGB Pocket Gizmo, not a single-color one. Nothing was changed.',
    hint: 'Use the RGB Pocket Gizmo updater at ghostworkslab.com/support/rgb-pocket-gizmo/updater/ instead.',
  },
});
