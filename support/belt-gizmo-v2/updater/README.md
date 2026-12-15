# Belt Gizmo V2 · Web Firmware Updater

This folder is a self-contained page for the Ghostworks Lab website's Support section. Visitors plug in their gizmo, open the page in Chrome or Edge, and click INSTALL FIRMWARE. It uses ESP Web Tools (Web Serial), so there's nothing for them to install.

## Put it on the website
Copy this whole `updater` folder into the site, for example to `support/belt-gizmo-v2/updater/`. The page must be served over **https://** (GitHub Pages already is). Link to it from the Support page.

## Publish a new firmware release
1. Bump `FW_VERSION` in `firmware/BeltGizmoV2/config.h`.
2. In Arduino IDE (board XIAO_ESP32C6, Partition Scheme "No OTA (2MB APP/2MB SPIFFS)"), choose **Sketch → Export Compiled Binary**.
3. Run `node tools/make-release.js`. It copies the four flash images into `firmware/<version>/` and rewrites `manifest.json` and `version.json`.
4. Upload the updated `updater` folder to the site. You can delete old version folders whenever you like.

## Why four images instead of the IDE's .merged.bin
The merged file is padded to the full 4 MB, so it would overwrite the area where the gizmo stores custom patterns and pack settings. Flashing the bootloader, partition table, boot_app0 and app separately leaves that area untouched. The installer asks "Erase device?": leaving it unticked keeps the owner's data, and ticking it is the repair option.

## Don't change the partition scheme between releases
If a future release ever needs a different partition table, warn owners that the update will erase their saved patterns.
