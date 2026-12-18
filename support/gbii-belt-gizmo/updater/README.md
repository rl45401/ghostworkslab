# GBII Belt Gizmo · Web Firmware Updater

For the Ghostbusters II-inspired Belt Gizmo with an **Arduino Nano**: 12 single-color LEDs, one PATTERN button, 9 V daughter board. It is not the Belt Gizmo V2 (ESP32, Wi-Fi), which has its own updater. Main boards with a screw terminal ("VER. V1") and with a round power jack ("VER. V2") have the same LED, resistor and button wiring and run the same firmware.

The page works the same way as the Pocket Gizmo updaters: `/assets/updater.js` and `/assets/updater.css` for the page, `/assets/nano-updater.js` and `/assets/stk500.js` for flashing. `belt.js` is this product's small part. See `../../rgb-pocket-gizmo/updater/README.md` for how the flashing works.

**Both Nano bootloaders are supported** with one HEX: the newer Optiboot (115200) is tried first, then the older one (58824, then 57600). The bootloader and EEPROM are never touched, so the saved pattern survives.

Before writing, the updater restarts the gizmo and reads its startup line. It stops if it finds RGB or single-color Pocket Gizmo firmware. Firmware older than 2.0.0 prints nothing.

The page must be served over **https://** (or localhost) for Web Serial.

## Firmware source
`~/Documents/Arduino/GWL_Belt_Gizmo_Nano` (board **Arduino Nano**, processor **ATmega328P**; no libraries). `patterns.h` holds the patterns. The original 10-pattern sketch, `GWL_Belt_Gizmo`, is kept as it was.

## Publish a new firmware release
1. Bump `FW_VERSION` and the "Changes in" notes in the sketch. Compile, and test on a real gizmo.
2. Export with `arduino-cli compile --fqbn arduino:avr:nano:cpu=atmega328 --output-dir build`. Use the `.ino.hex` file, **not** `.with_bootloader.hex`.
3. Copy it to `firmware/<version>/GBIIBeltGizmo-<version>.hex`.
4. Update `version.json`: `version`, `released`, `file`, `bytes` (program size Arduino reports), and `sha256` (`shasum -a 256 <file>`).
5. Update the "New in" line and troubleshooting in `index.html`, and the `#gbii-belt-gizmo` section of `/support.html`.
6. Update the manual (`../manual/manual.html`), rebuild it with `node scripts/build-pocket-manual.mjs gbii-belt-gizmo`, and check nothing spills off a page.
7. Build the site, commit, push, and check the live updater and manual.

## Engineering Studio
`../pattern-maker/` lets people design patterns and send them to the gizmo (firmware 2.1.0 on). The editor, styles and USB code are shared with the Pocket Gizmos: `/assets/pattern-maker.js`, `pattern-maker.css`, `pattern-model.js` and `gizmo-usb.js`. Here, `pattern.js` holds the record format and starters, and `maker.js` the board drawing and lights. The record format is described in `custom.h` in the sketch and the commands in its `.ino`.

- `drawSteps` in `/assets/pattern-model.js` and in `custom.h` must give the same answer. Change them together.
- Custom patterns live in EEPROM bytes 16-895 (five 176-byte records). Don't move them or change the format without reading the old one, or updates will lose people's patterns.
- If the app needs newer firmware, raise `needs` in `maker.js`.
- When a module changes, raise its `?v=` wherever it's imported.

Keep new built-in patterns at the **end** of `PATTERNS[]` in `patterns.h`, so saved pattern numbers keep their meaning.

Only the release named in `version.json` is served (`functions/support/gbii-belt-gizmo/updater/firmware/[[file]].js`).
