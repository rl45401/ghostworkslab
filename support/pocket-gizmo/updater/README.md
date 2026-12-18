# Single-Color Pocket Gizmo · Web Firmware Updater

For the single-color Pocket Gizmo: 16 plain LEDs of one color and one PATTERN button, on the black V1 or the white V2 board. Both boards run the same firmware. Visitors plug the Nano into a computer, open the page in Chrome or Edge, and click INSTALL FIRMWARE.

The page works the same way as the other updaters: it uses `/assets/updater.js` and `/assets/updater.css`, and the site build adds the top bar and footer. `pocket.js` is this product's small part. The Nano flashing code is shared with the RGB Pocket Gizmo: `/assets/nano-updater.js` (serial connection, bootloader speeds, retries, support details) and `/assets/stk500.js` (the Nano bootloader protocol). See `../../rgb-pocket-gizmo/updater/README.md` for how the flashing works: Optiboot ("new bootloader", 115200) and the older bootloader (58824/57600) are both handled, and the bootloader and EEPROM are never touched.

Before writing anything, this updater restarts the gizmo and reads its startup line. If it says `GWL RGB Pocket Gizmo`, it stops: this firmware drives D2 and D3 as light outputs, and on the RGB board those are the buttons. Firmware older than RGB 2.0.0 prints nothing, so the page also tells visitors which updater to use.

The page must be served over **https://** (or localhost) for Web Serial.

## Firmware source
`~/Documents/Arduino/GWL_Pocket_Gizmo_Single_Color` (board **Arduino Nano**, processor **ATmega328P**; no libraries). `patterns.h` holds the patterns; `extras/preview.cpp` runs them on a computer to preview them. The original 10-pattern sketches (`Pocket_Gizmo_Thru_Hole_V1`, `Pocket_Gizmo_Thru_Hole_V2_White`) are kept as they were.

## Publish a new firmware release
1. Bump `FW_VERSION` and the "Changes in" notes in the sketch. Compile, and test on a real gizmo. Ask the owner to look at anything that's a matter of taste (brightness, speed).
2. In Arduino IDE choose **Sketch → Export Compiled Binary** (or `arduino-cli compile --fqbn arduino:avr:nano:cpu=atmega328 --output-dir build`). Use the `.ino.hex` file, **not** `.with_bootloader.hex`. One HEX fits both bootloaders.
3. Copy it to `firmware/<version>/PocketGizmo-<version>.hex`.
4. Update `version.json`: `version`, `released`, `file`, `bytes` (program size Arduino reports), and `sha256` (`shasum -a 256 <file>`).
5. Update the "New in…" line and the troubleshooting answers in `index.html`, and the "New in firmware" section and the Firmware and Manual version labels in the `#pocket-gizmo` section of `/support.html`.
6. Update the manual (`../manual/manual.html`): the version on the cover, the "What's new" note, every page footer, the specifications, and every page the change touches. Rebuild the PDF with `node scripts/build-pocket-manual.mjs pocket-gizmo` and check nothing spills off a page.
7. Build the site, commit, push, and check the live updater serves the new version and the live manual shows it.

Every firmware change goes through all of these steps, even a small one.

Keep new patterns at the **end** of the pattern table in `patterns.h`, so saved pattern numbers keep their meaning. If the order has to change, bump `EEPROM_MAGIC_VALUE` and translate old numbers in `loadSavedPattern()`, as 2.0.0 does with `fromOriginalOrder()` for the original firmware (magic 42 on V1, 43 on V2).

Only the release named in `version.json` is served. A Cloudflare Pages function (`functions/support/pocket-gizmo/updater/firmware/[[file]].js`) returns 404 for anything else.

## Firmware version check
Firmware 2.0.0 and later print `GWL Pocket Gizmo v<version>` over USB serial (115200 baud) at startup. The updater's CHECK MY GIZMO'S VERSION button reads that line. The original firmware prints nothing and shows as "original firmware".

## Engineering Studio
`../pattern-maker/` lets people design patterns and send them to the gizmo (firmware 2.1.0 on). The editor, styles and USB code are shared by the Nano gizmos: `/assets/pattern-maker.js`, `pattern-maker.css`, `pattern-model.js`, `pattern-boards.js` and `gizmo-usb.js`. Here, `pattern.js` holds this gizmo's record format, preview sums and starters, and `maker.js` its board drawing and lights. The record format is described in `custom.h` in the sketch and the USB commands in its `.ino`.

- The preview sums and `drawCustom` in `custom.h` must give the same answer. Change them together.
- Custom patterns live in EEPROM bytes 16-895 (five 176-byte records). Don't move them or change the format without reading the old one, or updates will lose people's patterns.
- If the app needs newer firmware, raise `needs` in `maker.js`.
- When a module changes, raise its `?v=` wherever it's imported.
