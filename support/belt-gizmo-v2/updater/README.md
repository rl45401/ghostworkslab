# Belt Gizmo V2 · Web Firmware Updater

This folder is the Belt Gizmo V2 page of the Ghostworks Lab website's firmware updater. Visitors plug in their gizmo, open the page in Chrome or Edge, and click INSTALL FIRMWARE. Nothing is installed on their computer.

The page works the same way as the RGB Pocket Gizmo updater: both use `/assets/updater.js` and `/assets/updater.css`, and the site build adds the site's top bar and footer. `belt.js` writes the four images listed in `manifest.json`, at the offsets listed there, with Espressif's esptool-js (self-hosted at `/assets/esptool/`, the library ESP Web Tools is built on), and checks each one by MD5 (`md5.js`) after writing.

## On the website
The page lives at `support/belt-gizmo-v2/updater/` and must be served over **https://**. `scripts/build-site.mjs` copies `index.html`, `logo.png`, `belt.js`, `md5.js`, `version.json`, `manifest.json` and `firmware/`.

## Publish a new firmware release
1. Bump `FW_VERSION` in `firmware/BeltGizmoV2/config.h`.
2. In Arduino IDE (board XIAO_ESP32C6, Partition Scheme "No OTA (2MB APP/2MB SPIFFS)"), choose **Sketch → Export Compiled Binary**.
3. Run `node tools/make-release.js`. It copies the four flash images into `firmware/<version>/` and rewrites `manifest.json` and `version.json`.
4. Copy the new `firmware/<version>/` folder, `manifest.json` and `version.json` into the site. Nothing else changes. Only the files in the current manifest can be downloaded from the live site.
5. Update the manual, `support/belt-gizmo-v2/belt-gizmo-v2-manual.pdf`: every "Firmware x.y.z" footer and the cover, the "New in" box on the contents page, and every page the change touches. The manual has no editable source: it's a finished PDF, so change its pages' text in place with the same fonts, sizes and spacing (1.2.0 was saved as a PDF incremental update, so the original pages stay intact underneath). Check every page renders and nothing spills off.
6. Update the docs: the "New in" line and troubleshooting on this updater page, the "New in firmware" section and "Manual v…" label on the support page, and push the matching source to the public repo, https://github.com/rl45401/belt-gizmo-v2.
7. Build the site, commit, push to the production branch, and check the live site serves the new `version.json`, firmware and manual.

Every firmware change goes through all of these steps, even a small one.

## Why four images instead of the IDE's .merged.bin
The merged file is padded to the full 4 MB, so it would overwrite the area where the gizmo stores custom patterns and pack settings. Flashing the bootloader, partition table, boot_app0 and app separately leaves that area untouched. The updater only erases the areas it writes. Its "Repair: erase everything first" box (unticked by default) erases the whole chip first, for a gizmo that won't start. "Check my gizmo's version" compares the MD5 of the installed app, computed by the controller, with the current release.

## Don't change the partition scheme between releases
If a future release ever needs a different partition table, warn owners that the update will erase their saved patterns.
