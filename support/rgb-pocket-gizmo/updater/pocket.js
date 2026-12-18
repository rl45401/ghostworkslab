// RGB Pocket Gizmo (Arduino Nano, ATmega328P): flashes the release HEX over
// the Nano's STK500 bootloader. The work is shared with the single-color
// Pocket Gizmo in /assets/nano-updater.js; the page is /assets/updater.js.
import { nanoAdapter } from '/assets/nano-updater.js?v=1';

export const { flash, check } = nanoAdapter({
  name: 'RGB Pocket Gizmo',
  banner: /GWL RGB Pocket Gizmo v(\d+\.\d+\.\d+)/,
  older: 'Older firmware (before 2.0.0). The update adds the Frozen Empire Ring and room for your own patterns.',
  done: 'The gizmo is restarting. Unplug it from the computer and plug it back into your power bank.',
});
