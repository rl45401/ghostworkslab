export const products = [
  {
    slug: 'rgb-pocket-gizmo', id: '842159410',
    name: 'RGB Pocket Gizmo', format: 'Fully assembled',
    image: 'rgb-pocket-gizmo-main.jpeg',
    description: 'This Frozen Empire-inspired Pocket Gizmo comes programmed and tested. Change the colors of 16 RGB LEDs and choose from 15 animations.',
    question: 'How do I power the RGB Pocket Gizmo?',
    answer: 'Use the included right-angle USB-C cable with a regulated 5V supply. Some phone power banks switch off at low current. You supply the jacket and pocket.',
    related: 'pocket-gizmo-kit',
    support: '/support#rgb-pocket-gizmo',
  },
  {
    slug: 'pocket-gizmo-kit', id: '842156678',
    name: 'Pocket Gizmo DIY Kit', format: 'Unassembled electronics',
    image: 'pocket-gizmo-white-board.jpeg',
    description: 'Build a Frozen Empire-inspired Pocket Gizmo with a black V1 or white V2 board. Choose one of six LED colors and cycle through 10 patterns.',
    question: 'Is the Pocket Gizmo kit ready to install?',
    answer: 'No. You solder and wire the board, then install the firmware as instructed. Check the listing for power accessories. Plan to supply your tools, costume pocket and mounting hardware.',
    related: 'rgb-pocket-gizmo',
  },
  {
    slug: 'belt-gizmo-assembled', id: '842167811',
    name: 'Ghostbusters II-Inspired Belt Gizmo', format: 'Fully assembled',
    image: 'ghostbusters-ii-inspired-belt-gizmo-main.jpeg',
    description: 'The assembled Belt Gizmo arrives programmed and tested, with two LED banks and 10 paired patterns. Choose the color of the top seven LEDs.',
    question: 'What do I need to mount the Belt Gizmo?',
    answer: 'You supply the belt, holster and mounting hardware. The electronics set includes the main board, daughter board and black coiled cable.',
    related: 'belt-gizmo-kit',
  },
  {
    slug: 'belt-gizmo-kit', id: '842172784',
    name: 'Ghostbusters II-Inspired Belt Gizmo DIY Kit', format: 'Unassembled electronics',
    image: 'ghostbusters-ii-inspired-belt-gizmo-main.jpeg',
    description: 'Build a Belt Gizmo with 10 paired light patterns. The DIY kit includes a main board, a daughter board and a black coiled cable.',
    question: 'What skills do I need for the Belt Gizmo kit?',
    answer: 'You solder, wire and test the electronics. Programming may also be required. Choose the color of the top seven LEDs when ordering. The belt, holster and mounting hardware are not included.',
    related: 'belt-gizmo-assembled',
  },
  {
    slug: 'lifegard-ii-kit', id: '842722303',
    name: 'Lifegard II DIY Electronics Kit', format: 'Unassembled electronics',
    image: 'lifegard-ii-assembled-1.jpg',
    description: 'Build a vintage motion alarm-inspired prop with motion-triggered lights and sound. The Lifegard II DIY kit includes electronics only, with no shell or enclosure.',
    question: 'Will the electronics fit my shell?',
    answer: 'Fit depends on your enclosure. You solder, wire and test the board, follow the programming instructions and adapt your shell as needed. This is not original hardware or equipment for fire, rescue or life safety.',
  },
];

const stockLabels = {
  InStock: 'In stock', OutOfStock: 'Out of stock', PreOrder: 'Preorder',
  BackOrder: 'Backorder', LimitedAvailability: 'Limited availability',
  Discontinued: 'Discontinued', SoldOut: 'Sold out',
};

export async function listingFor(product, home) {
  const link = [...home.matchAll(/href="(#!\/([^"]+)\/p\/(\d+))"/g)]
    .find(match => match[3] === product.id);
  if (!link) throw new Error('Missing Ecwid link for ' + product.name);
  const href = '/' + link[1];

  // Ecwid publishes its own Offer on the public store page. Read it at build
  // time so the HTML and Google markup agree without running storefront JS.
  const url = 'https://store137811008.company.site/products/' + link[2].toLowerCase();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Ecwid HTTP ' + response.status);
    const html = await response.text();
    const data = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gis)]
      .map(match => JSON.parse(match[1]))
      .find(item => item['@type'] === 'Product');
    const offer = data?.offers;
    if (!html.includes('/products/' + product.id + '/') || offer?.['@type'] !== 'Offer' ||
        offer.priceCurrency !== 'USD' || !/^\d+(\.\d{1,2})?$/.test(offer.price)) {
      throw new Error('Unverified product or USD price');
    }
    const stock = offer.availability?.split('/').pop();
    return { href, price: Number(offer.price).toFixed(2), stock: Object.hasOwn(stockLabels, stock) ? stock : null };
  } catch (error) {
    // Keep the shop accessible during an Ecwid outage without fabricating an offer.
    console.warn('No verified offer for ' + product.slug + ': ' + error.message);
    return { href };
  }
}

export function productPage(product, listing) {
  const { name, format, image, description, question, answer, related, support } = product;
  const { href, price, stock } = listing;
  const other = products.find(item => item.slug === related);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}${format === 'Fully assembled' ? ' (Assembled)' : ''} | Ghostworks Lab</title>
  <meta name="description" content="${description}">
  <link rel="icon" href="/logo.png">
  <link rel="stylesheet" href="/policy.css">
</head>
<body>
  <header class="policy-header">
    <nav class="policy-nav">
      <a class="policy-brand" href="/"><img src="/logo.png" alt="">Ghostworks Lab</a>
      <a class="back-link" href="/#shop">Shop all gear</a>
    </nav>
  </header>
  <main class="policy-shell">
    <article class="policy-document product">
      <p class="eyebrow">${format}</p>
      <h1>${name}</h1>
      <p class="about-lede">${description}</p>
      <div class="product-details">
        <img src="/assets/${image}" alt="${name} (finished example)">
        <div>
          ${price ? `<p><strong>$${price} USD</strong>${stock ? ' · ' + stockLabels[stock] : ''}</p>` : ''}
          <a class="back-link" href="${href}">${price ? 'View in shop' : 'View price and order'}</a>
          <h2>${question}</h2>
          <p>${answer}</p>
          ${support ? `<p><a href="${support}">Manual and firmware updates</a></p>` : ''}
          ${other ? `<p>Compare: <a href="/${other.slug}">${other.name} (${other.format})</a></p>` : ''}
        </div>
      </div>
      <p>Ghostworks Lab makes fan-made props for cosplay and display in Salt Lake City, Utah. Photos show finished examples. DIY kits ship unassembled.</p>
      <a href="/shipping">Shipping and payment</a> · <a href="/returns">Returns and limited warranty</a>
    </article>
  </main>
  <footer class="policy-footer"><div class="policy-footer-inner">
    <a href="/about">About Ghostworks Lab</a><a href="/privacy">Privacy</a><a href="mailto:Charlie@ghostworkslab.com">Email the lab</a>
  </div></footer>
</body>
</html>`;
}
