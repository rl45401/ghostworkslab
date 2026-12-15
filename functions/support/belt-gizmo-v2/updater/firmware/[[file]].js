import manifest from '../../../../../support/belt-gizmo-v2/updater/manifest.json';

// A retired image may still exist in storage. Only serve the current release.
const files = new Set(manifest.builds.flatMap(build =>
  build.parts.map(part => '/support/belt-gizmo-v2/updater/' + part.path)
));

export function onRequest({ request, next }) {
  if (files.has(new URL(request.url).pathname)) return next();
  return new Response('Firmware not found', {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
}
