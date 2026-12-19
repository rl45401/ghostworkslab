import { createHash } from 'node:crypto';
import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { products, productPage, listingFor, priceText } from './products.mjs';
import { footerCredit, withSiteHeader } from './site-chrome.mjs';
import { withStudioGuide } from './studio-guide.mjs';

// Cloudflare Pages: run node scripts/build-site.mjs and publish dist.
const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const origin = 'https://ghostworkslab.com';
await mkdir(output, { recursive: true });
for (const name of ['policy.css', 'logo.png', 'favicon.ico', 'assets']) {
  await cp(new URL(name, root), new URL(name, output), { recursive: true });
}

// Keep the standalone installer paths intact and the release README out of dist.
const support = 'support/belt-gizmo-v2/';
const manual = support + 'belt-gizmo-v2-manual.pdf';
// Retired firmware must not survive a rebuild of an existing output directory.
await rm(new URL(support + 'updater/firmware/', output), { recursive: true, force: true });
for (const item of ['index.html', 'logo.png', 'belt.js', 'md5.js', 'version.json', 'manifest.json', 'firmware']) {
  const path = support + 'updater/' + item;
  await cp(new URL(path, root), new URL(path, output), { recursive: true });
}
// RGB Pocket Gizmo: Web Serial updater (HEX firmware) and manual. The manual's
// HTML source and the updater README stay out of dist.
const pocket = 'support/rgb-pocket-gizmo/';
const pocketManual = pocket + 'rgb-pocket-gizmo-manual.pdf';
await rm(new URL(pocket + 'updater/firmware/', output), { recursive: true, force: true });
for (const item of ['index.html', 'logo.png', 'pocket.js', 'version.json', 'firmware']) {
  const path = pocket + 'updater/' + item;
  await cp(new URL(path, root), new URL(path, output), { recursive: true });
}
// Single-Color Pocket Gizmo (black V1 / white V2 boards): same kind of
// updater and manual. The Nano updater code both use lives in /assets.
const single = 'support/pocket-gizmo/';
const singleManual = single + 'pocket-gizmo-manual.pdf';
await rm(new URL(single + 'updater/firmware/', output), { recursive: true, force: true });
for (const item of ['index.html', 'logo.png', 'pocket.js', 'version.json', 'firmware']) {
  const path = single + 'updater/' + item;
  await cp(new URL(path, root), new URL(path, output), { recursive: true });
}
// GBII Belt Gizmo (the Arduino Nano one, not the V2): also on the shared Nano updater.
const gbii = 'support/gbii-belt-gizmo/';
const gbiiManual = gbii + 'gbii-belt-gizmo-manual.pdf';
await rm(new URL(gbii + 'updater/firmware/', output), { recursive: true, force: true });
for (const item of ['index.html', 'logo.png', 'belt.js', 'version.json', 'firmware']) {
  const path = gbii + 'updater/' + item;
  await cp(new URL(path, root), new URL(path, output), { recursive: true });
}
// Engineering Studios for the Nano gizmos: design patterns, simulate them, send them
// over USB. The editor they share is in /assets (pattern-*.js, gizmo-usb.js).
const makerPaths = [pocket, single, gbii].map(path => path + 'pattern-maker/');
for (const path of makerPaths) {
  await rm(new URL(path, output), { recursive: true, force: true });
  await cp(new URL(path, root), new URL(path, output), { recursive: true });
}

// Belt Gizmo V2 app demo: the exact web app built into the current release,
// unpacked from its firmware image, so the demo always matches what customers
// get. Away from a real gizmo the app runs its own built-in simulator.
const demo = support + 'app/index.html';
{
  const { builds } = JSON.parse(await readFile(new URL(support + 'updater/manifest.json', root), 'utf8'));
  const image = builds[0].parts.find(part => !/(bootloader|partitions|boot_app0)\.bin$/.test(part.path));
  const bin = await readFile(new URL(support + 'updater/' + image.path, root));
  const gzip = Buffer.from([0x1f, 0x8b, 0x08]);
  const apps = [];
  for (let at = bin.indexOf(gzip); at >= 0; at = bin.indexOf(gzip, at + 1)) {
    let html;
    try { html = gunzipSync(bin.subarray(at)); } catch { continue; }
    if (html.includes('SIMULATED PROTON PACK')) apps.push(html);
  }
  if (apps.length !== 1) throw new Error(`Expected one web app in ${image.path}, found ${apps.length}`);
  await mkdir(new URL(support + 'app/', output), { recursive: true });
  // The embedded demo already has a footer on its parent product page.
  const demoFooter = `<footer id="demo-credit" hidden style="text-align:center;padding:28px 0">
    ${footerCredit}
  </footer>
  <script>if (window.self === window.top) document.getElementById('demo-credit').hidden = false;</script>`;
  await writeFile(new URL(demo, output), apps[0].toString('utf8').replace('</body>', () => demoFooter + '\n</body>'));
}

// The updaters share the site's top bar and footer.
const updaterPaths = [support, pocket, single, gbii].map(path => path + 'updater/');
for (const path of [...updaterPaths, ...makerPaths]) {
  const page = path + 'index.html';
  let html = await readFile(new URL(page, root), 'utf8');
  if (makerPaths.includes(path)) html = withStudioGuide(html, path.split('/')[1]);
  await writeFile(new URL(page, output), withSiteHeader(html, path)
    .replace('</head>', `  <link rel="canonical" href="${origin}/${path}">\n</head>`));
}

// Give each PDF revision a fresh URL, even if the firmware version hasn't changed.
const revisions = new Map();
for (const [pdf, alias] of [[manual, 'assets/manuals/belt-gizmo-v2.pdf'], [pocketManual, 'assets/manuals/rgb-pocket-gizmo.pdf'], [singleManual, 'assets/manuals/pocket-gizmo.pdf'], [gbiiManual, 'assets/manuals/gbii-belt-gizmo.pdf']]) {
  const digest = createHash('sha256').update(await readFile(new URL(pdf, root))).digest('hex').slice(0, 12);
  const revision = pdf.replace('.pdf', `-${digest}.pdf`);
  for (const path of [revision, pdf, alias]) {
    await cp(new URL(pdf, root), new URL(path, output));
  }
  revisions.set(pdf, revision);
}

const save = (file, text) => writeFile(new URL(file, output), text);
await save('_headers', [manual, 'assets/manuals/belt-gizmo-v2.pdf', pocketManual, 'assets/manuals/rgb-pocket-gizmo.pdf', singleManual, 'assets/manuals/pocket-gizmo.pdf', gbiiManual, 'assets/manuals/gbii-belt-gizmo.pdf'].map(path =>
  `/${path}\n  Cache-Control: no-cache, must-revalidate\n`
).concat(`/${support}app/*\n  Cache-Control: no-cache, must-revalidate\n  X-Robots-Tag: noindex\n`).join('\n'));
// The battery pack the Pocket Gizmo manuals recommend. Their printed QR codes
// point here, so if the product changes, change only this link.
await save('_redirects', '/pocket-battery https://a.co/d/05Fyj1LA 302\n');
const home = await readFile(new URL('index.html', root), 'utf8');
const pages = new Map([['', home]]);
for (const slug of ['about', 'privacy', 'shipping', 'returns', 'support', 'belt-gizmo-v2']) {
  pages.set(slug, await readFile(new URL(slug + '.html', root), 'utf8'));
}
const listings = new Map();
for (const product of products) {
  await access(new URL('assets/' + product.image, root));
  if (product.secondary) await access(new URL('assets/' + product.secondary.image, root));
  if (!home.includes(`href="/${product.slug}"`)) throw new Error('Unlinked: ' + product.slug);
  const listing = await listingFor(product, home);
  listings.set(product.slug, listing);
  pages.set(product.slug, productPage(product, listing));
}
pages.set('', home.replace(/<!-- price:([\w-]+)(?:,([\w-]+))? -->/g, (_, slug, assembledSlug) => {
  const listing = listings.get(slug);
  const assembled = assembledSlug && listings.get(assembledSlug);
  if (assembledSlug && !assembled.price) return '';
  const prices = priceText(assembled ? { ...listing, assembledPrice: assembled.price } : listing);
  return prices ? `<p>${prices}</p>` : '';
}));

const lab = {
  '@type': 'OnlineStore', '@id': origin + '/#lab', name: 'Ghostworks Lab',
  url: origin + '/', logo: origin + '/logo.png',
  address: { '@type': 'PostalAddress', addressLocality: 'Salt Lake City', addressRegion: 'UT', addressCountry: 'US' },
  sameAs: ['https://ghostworkslab.etsy.com', 'https://www.facebook.com/profile.php?id=61590886284562'],
};
const site = {
  '@type': 'WebSite', '@id': origin + '/#website', name: lab.name, url: lab.url,
  publisher: { '@id': lab['@id'] },
};

for (const [slug, source] of pages) {
  const url = origin + '/' + slug;
  const product = products.find(item => item.slug === slug);
  // Pages with their own share picture; everything else uses the product photo or the logo.
  const pageImages = { 'belt-gizmo-v2': 'assets/v2/still-green.jpg' };
  const image = product ? origin + '/assets/' + product.image : pageImages[slug] ? origin + '/' + pageImages[slug] : lab.logo;
  const title = source.match(/<title>([^<]+)<\/title>/)[1];
  const description = source.match(/name="description" content="([^"]+)"/)[1];
  const page = {
    '@type': slug === 'about' ? 'AboutPage' : 'WebPage', url,
    name: title.replaceAll('&amp;', '&'), description: description.replaceAll('&amp;', '&'),
    isPartOf: { '@id': site['@id'] },
  };
  if (!slug) {
    page.mainEntity = {
      '@type': 'ItemList', itemListElement: products.map((item, i) => ({
        '@type': 'ListItem', position: i + 1, url: origin + '/' + item.slug, name: item.name,
      })),
    };
  } else if (product) {
    const { price, stock } = listings.get(slug);
    if (price) {
      page.mainEntity = {
        '@type': 'Product', name: product.name, url, image, description: product.description,
        brand: { '@type': 'Brand', name: lab.name },
        manufacturer: { '@id': lab['@id'] },
        offers: {
          '@type': 'Offer', url, price, priceCurrency: 'USD',
          availability: stock ? 'https://schema.org/' + stock : undefined,
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
            shippingRate: { '@type': 'MonetaryAmount', value: product.usShipping, currency: 'USD' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              // About two working weeks before dispatch. Transit depends on checkout.
              handlingTime: { '@type': 'QuantitativeValue', minValue: 10, maxValue: 10, unitCode: 'DAY' },
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy', applicableCountry: 'US',
            returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
            merchantReturnLink: origin + '/returns',
          },
          seller: { '@id': lab['@id'] },
        },
      };
    }
    page.breadcrumb = {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: lab.name, item: lab.url },
        { '@type': 'ListItem', position: 2, name: product.name, item: url },
      ],
    };
  }
  const schema = JSON.stringify({ '@context': 'https://schema.org', '@graph': [lab, site, page] }).replaceAll('<', '\\u003c');
  const metadata = `  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Ghostworks Lab">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="${product || pageImages[slug] ? 'summary_large_image' : 'summary'}">
  <script type="application/ld+json">${schema}</script>`;
  // Cloudflare Pages redirects .html requests to extensionless paths.
  const html = withSiteHeader(source, slug).replace(/  <link rel="canonical"[^>]*>\n/, '')
    .replaceAll(`href="/${manual}"`, `href="/${revisions.get(manual)}"`)
    .replaceAll(`href="/${pocketManual}"`, `href="/${revisions.get(pocketManual)}"`)
    .replaceAll(`href="/${singleManual}"`, `href="/${revisions.get(singleManual)}"`)
    .replaceAll(`href="/${gbiiManual}"`, `href="/${revisions.get(gbiiManual)}"`)
    .replaceAll('href="index.html', 'href="/')
    .replace(/href="(about|privacy|shipping|returns)\.html/g, 'href="/$1')
    .replace('</head>', () => metadata + '\n</head>');
  await save((slug || 'index') + '.html', html);
}

const entries = [...pages.keys(), ...updaterPaths, ...makerPaths].map(slug => `  <url><loc>${origin}/${slug}</loc></url>`);
await save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`);
// Cloudflare rewrites mailto links to this internal endpoint until its decoder runs.
await save('robots.txt', `User-agent: *\nAllow: /\nDisallow: /cdn-cgi/l/email-protection\n\nSitemap: ${origin}/sitemap.xml\n`);
await save('404.html', withSiteHeader(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | Ghostworks Lab</title><link rel="stylesheet" href="/policy.css"></head>
<body>
  <!-- site-header -->
<main class="policy-shell"><div class="policy-document">
<p class="eyebrow">Ghostworks Lab · 404</p><h1>Page not found</h1>
<p>That page has vanished. <a href="/">Return to the workshop</a> or <a href="/#shop">shop all gear</a>.</p>
</div></main>
  <!-- site-footer -->
</body></html>`, '404'));
