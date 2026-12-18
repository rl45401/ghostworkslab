# RGB Pocket Gizmo · Web Firmware Updater

A self-contained page in the Support section. Visitors plug in their Pocket Gizmo, open the page in Chrome or Edge, and click INSTALL FIRMWARE.

The page works the same way as the Belt Gizmo V2 updater: both use `/assets/updater.js` and `/assets/updater.css`, and the site build adds the site's top bar and footer. `pocket.js` is this product's small part. The Nano flashing code is shared with the Single-Color Pocket Gizmo updater (`../../pocket-gizmo/updater/`): `/assets/nano-updater.js` holds the serial connection, bootloader speeds, retries and support details, and `/assets/stk500.js` the bootloader protocol. A fix there fixes both updaters.

The Pocket Gizmo runs on an Arduino Nano (ATmega328P), not an ESP32, so it can't use esptool. `stk500.js` talks to the Nano's own serial bootloader (the STK500 v1 protocol used by Arduino IDE) over Web Serial:

1. Downloads the HEX named in `version.json` and checks its SHA-256.
2. Restarts the Nano with DTR/RTS and syncs with the bootloader: first at 115200 baud (Optiboot, "new bootloader"), then 58824, then 57600 (older Nanos).
   The older bootloader is nominally 57600 but its 16 MHz clock makes it really 58824. On the Ghostworks test gizmo (FTDI FT232R, older bootloader) 57600 sometimes lost up to 5 bytes per 128-byte reply, while 58824 never lost any.
   If a reply still comes back short or garbled, the updater re-syncs and repeats that step (up to 8 tries), and the read-back check halves its read size (down to 16 bytes) for the rest of the check. Rewriting or re-reading a page is harmless, and the final read-back still catches anything wrong.
3. Checks the chip signature is an ATmega328P/328.
4. Writes every 128-byte flash page, reads every page back to verify, and leaves programming mode so the gizmo restarts.

The bootloader and EEPROM are never touched, so the owner's saved pattern and color survive the update, and an interrupted update can always be re-run.

The page must be served over **https://** (or localhost) for Web Serial.

## Publish a new firmware release
1. Bump `FW_VERSION` in the sketch (`~/Documents/Arduino/GWL_RGB_Pocket_Gizmo_V2`).
2. In Arduino IDE (board **Arduino Nano**), choose **Sketch → Export Compiled Binary**. Use the `.ino.hex` file, **not** `.with_bootloader.hex`.
3. Copy it to `firmware/<version>/RGBPocketGizmo-<version>.hex`.
4. Update `version.json`: `version`, `released`, `file`, `bytes` (program size Arduino reports), and `sha256` (`shasum -a 256 <file>`).
5. Update the "New in…" line and the troubleshooting answers in `index.html`, and the "New in firmware" section and the Firmware and Manual version labels in `/support.html`. The version and date on both pages are also filled in from `version.json`.
6. Update the manual (`../manual/manual.html`): the version in the header, every page footer and the specifications, the "What's new" note, and every page the change touches. Rebuild the PDF (see Manual below) and check nothing spills off a page.
7. Build the site, commit, push, and check the live updater installs the new version and the live manual shows it.

Every firmware change goes through all of these steps. The website, the manual and the support page always describe the firmware the updater installs.

Keep new patterns at the **end** of the pattern table, so saved pattern numbers keep their meaning. If the order has to change (2.1.0 moved the Frozen Empire Ring to pattern 1), bump `EEPROM_MAGIC_VALUE` and translate old numbers in `loadSavedSettings()`, as 2.1.0 does with `fromOldOrder()`.

Only the release named in `version.json` is served. A Cloudflare Pages function (`functions/support/rgb-pocket-gizmo/updater/firmware/[[file]].js`) returns 404 for anything else.

## Firmware version check
Firmware 2.0.0 and later print `GWL RGB Pocket Gizmo v<version>` over USB serial (115200 baud) at startup. The updater's CHECK MY GIZMO'S VERSION button reads that line. Older firmware prints nothing and shows as "older firmware".

## Manual
The manual's source is `../manual/manual.html`. Rebuild the PDF with `node scripts/build-pocket-manual.mjs` (macOS with Google Chrome).

## Engineering Studio
`../pattern-maker/` lets people design patterns and send them to the gizmo (firmware 2.2.0 on). The editor, styles and USB code are shared by the Nano gizmos: `/assets/pattern-maker.js`, `pattern-maker.css`, `pattern-model.js`, `pattern-boards.js` and `gizmo-usb.js`. Here, `pattern.js` holds this gizmo's record format, preview sums and starters, and `maker.js` its board drawing and lights. The record format is described in `custom.h` in the sketch and the USB commands in its `.ino`.

- The preview sums and `drawCustom` in `custom.h` must give the same answer. Change them together.
- Custom patterns live in EEPROM bytes 16-1015 (five 200-byte records). Don't move them or change the format without reading the old one, or updates will lose people's patterns.
- If the app needs newer firmware, raise `needs` in `maker.js`.
- When a module changes, raise its `?v=` wherever it's imported.
- The gizmo can't hear USB while it updates its lights, so it stops updating them for a moment after each byte, and the page sends an empty line before every command (`quiet` in `maker.js`).
