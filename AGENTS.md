# Ghostworks Lab Project Notes

- The Etsy shop is now Ghostworks Lab: https://ghostworkslab.etsy.com.
- This replaces the former Pixel and Patchwork shop URL (https://pixelandpatchworkus.etsy.com). Use the new URL for all future website updates.
- If restoring the full website from Git history, replace its old Etsy shop links with the new address before publishing. Keep unrelated third-party Etsy product links intact.
- For Belt Gizmo V2 firmware releases, add the supplied version folder under `support/belt-gizmo-v2/updater/firmware/` and replace only the supplied `manifest.json` and `version.json` in the updater. Keep previous releases and the installer intact. Never edit or re-encode binaries or change offsets. Check version labels and verify deployed files against the originals.
- For RGB Pocket Gizmo firmware releases, add the new `.hex` under `support/rgb-pocket-gizmo/updater/firmware/<version>/` and update `version.json` (version, released, file, bytes, sha256). See `support/rgb-pocket-gizmo/updater/README.md`. Never edit HEX files by hand.
