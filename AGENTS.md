# Ghostworks Lab Project Notes

- The Etsy shop is now Ghostworks Lab: https://ghostworkslab.etsy.com.
- This replaces the former Pixel and Patchwork shop URL (https://pixelandpatchworkus.etsy.com). Use the new URL for all future website updates.
- If restoring the full website from Git history, replace its old Etsy shop links with the new address before publishing. Keep unrelated third-party Etsy product links intact.
- For Belt Gizmo V2 firmware releases, add the supplied version folder under `support/belt-gizmo-v2/updater/firmware/` and replace only the supplied `manifest.json` and `version.json` in the updater. Keep previous releases and the installer intact. Never edit or re-encode binaries or change offsets. Check version labels and verify deployed files against the originals.
- For RGB Pocket Gizmo firmware releases, add the new `.hex` under `support/rgb-pocket-gizmo/updater/firmware/<version>/` and update `version.json` (version, released, file, bytes, sha256). See `support/rgb-pocket-gizmo/updater/README.md`. Never edit HEX files by hand.
- Standard procedure for any firmware change, either product: a change to a gizmo's behavior is never finished at the sketch. Every change goes all the way through:
  1. Bump the version in the sketch (and its "Changes in" notes), compile, and test on a real gizmo when one is plugged in. Ask the owner to look at anything that is a matter of taste, such as brightness or speed, before publishing.
  2. Release it on the website updater (the release rules above).
  3. Update the manual: every version label, the "What's new" note, and any page the change touches. Rebuild the PDF (`node scripts/build-pocket-manual.mjs` for the Pocket Gizmo) and check nothing spills off a page.
  4. Update the rest of the documentation: the updater page's "New in" line and troubleshooting, the support page's "New in firmware" section and version labels, the updater `README.md` where the process changed, and for the Belt the public source repo.
  5. Build, commit, push to the production branch, and verify the live site serves the new firmware, `version.json` and manual.
- Every page gets the same top bar and inner-page footer from `scripts/site-chrome.mjs`: put `<!-- site-header -->` (and `<!-- site-footer -->`) in a page and the build fills them in. Bar styles live only in `assets/site-header.css`.
- Both firmware updaters share `assets/updater.js` and `assets/updater.css`; each product supplies a small adapter (`belt.js` with self-hosted esptool-js, `pocket.js` with `stk500.js`). Keep the two pages' layout in step.
- The "Try the app" demo on `/belt-gizmo-v2` (served at `/support/belt-gizmo-v2/app/`) is not a copy in the repo: `scripts/build-site.mjs` unpacks the web app from the current Belt firmware image named in `manifest.json`, so a firmware release updates the demo by itself. Away from a real gizmo the app runs its own simulator.
- The Belt Gizmo V2 firmware and app source is public at https://github.com/rl45401/belt-gizmo-v2 (PolyForm Noncommercial 1.0.0), separate from this website repo. When a new Belt firmware ships, push the matching source there too. Never add the retired 1.1.0 firmware, build output or anything from the source project's `_to_delete` folder.
