import release from '../../../../../support/rgb-pocket-gizmo/updater/version.json';

// A retired image may still exist in storage. Only serve the current release.
const current = '/support/rgb-pocket-gizmo/updater/' + release.file;

export function onRequest({ request, next }) {
  if (new URL(request.url).pathname === current) return next();
  return new Response('Firmware not found', {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
}
