// Fixed per-item U.S. rates from Ecwid's Shipping & Pickup tab, not the store default.
export const products = [
  {
    slug: 'rgb-pocket-gizmo', id: '842159410',
    usShipping: 18,
    summary: 'Light up your parka with the assembled RGB Pocket Gizmo: 16 LEDs, 13 colors, 20 patterns including the Frozen Empire Ring, and room for your own.',
    name: 'RGB Pocket Gizmo', format: 'Fully assembled',
    image: 'rgb-pocket-gizmo.jpeg',
    alt: 'RGB Pocket Gizmo with 16 multicolor LEDs surrounding the Ghostworks Lab logo',
    description: 'The assembled RGB Pocket Gizmo has 16 RGB LEDs, 20 patterns and 13 color choices, including Rainbow. The first pattern is the Frozen Empire Ring. Patterns 11 and 16–20 use their own colors. You can also design your own patterns in the free online Engineering Studio and store up to five on the gizmo.',
    question: 'How do I power the RGB Pocket Gizmo?',
    answer: 'Use the included right-angle USB-C cable with a regulated 5V USB supply. <strong>Battery pack not included.</strong> We highly recommend this <a href="/pocket-battery">TalentCell battery pack</a>. From experience, it fits the red parka’s pocket perfectly. Use its 5V USB port. Some phone power banks switch off at low current. You also supply the jacket and pocket.',
    related: 'pocket-gizmo-kit',
    support: '/support#rgb-pocket-gizmo',
    maker: '/support/rgb-pocket-gizmo/pattern-maker/',
  },
  {
    slug: 'pocket-gizmo-kit', id: '842156678',
    usShipping: 10,
    summary: 'Choose a DIY or assembled single-color Pocket Gizmo with a black V1 or white V2 board, 16 LEDs, 20 patterns including the Frozen Empire Ring, and room for your own.',
    name: 'Single-Color Pocket Gizmo', format: 'DIY kit or fully assembled',
    image: 'pocket-gizmo-v2-white.jpeg',
    alt: 'White V2 single-color Pocket Gizmo with white LEDs',
    caption: 'White V2 board. Choose one board and select your LED color separately.',
    secondary: {
      id: 'black-v1', image: 'pocket-gizmo-v1-black.jpeg',
      alt: 'Black V1 single-color Pocket Gizmo with white LEDs',
      caption: 'Black V1 board. Both board options are shown here with white LEDs.',
    },
    description: 'Choose a DIY kit or a fully assembled Frozen Empire-inspired Pocket Gizmo. Both offer a black V1 or white V2 board, 16 LEDs in one of six colors and 20 patterns, starting with the movie’s Frozen Empire Ring. You can also design your own patterns in the free online Engineering Studio and store up to five on the gizmo.',
    question: 'What changes with assembly?',
    answer: 'With the DIY kit, you solder, wire and test the board. Choose fully assembled and we do that for you. Both include a preprogrammed Arduino Nano, backing plate and controller cover. You supply the costume pocket and mounting hardware.</p><p><strong>Battery pack not included.</strong> We highly recommend this <a href="/pocket-battery">TalentCell battery pack</a>. From experience, it fits the red parka’s pocket perfectly. Use its 5V USB port.',
    related: 'rgb-pocket-gizmo',
    support: '/support#pocket-gizmo',
    maker: '/support/pocket-gizmo/pattern-maker/',
  },
  {
    slug: 'belt-gizmo-assembled', id: '842167811',
    usShipping: 18,
    name: 'Ghostbusters II-Inspired Belt Gizmo', format: 'Fully assembled',
    image: 'gbii-belt-gizmo.jpeg',
    alt: 'Assembled GBII Belt Gizmo with green top LEDs, red boards and black coiled cable',
    summary: 'An assembled, tested Belt Gizmo with two LED banks and 18 paired patterns, plus room for five you design in the free online Engineering Studio.',
    description: 'The assembled Belt Gizmo arrives programmed and tested, with two LED banks and 18 paired patterns. Choose one of five colors for the top seven LEDs. You can also design your own patterns in the free online Engineering Studio and store up to five on the gizmo.',
    question: 'What do I need to mount the Belt Gizmo?',
    answer: 'You supply the belt, holster and mounting hardware. The electronics set includes the main board, daughter board and black coiled cable.</p><p><strong>9V battery not included.</strong> A rechargeable lithium-ion 9V battery is <strong>highly recommended</strong>. See our <a href="/support#batteries">recommended 9V batteries</a>.',
    related: 'belt-gizmo-kit',
    support: '/support#gbii-belt-gizmo',
    maker: '/support/gbii-belt-gizmo/pattern-maker/',
  },
  {
    slug: 'belt-gizmo-kit', id: '842172784',
    usShipping: 18,
    name: 'Ghostbusters II-Inspired Belt Gizmo DIY Kit', format: 'Unassembled electronics',
    image: 'gbii-belt-gizmo.jpeg',
    alt: 'Finished GBII Belt Gizmo with red boards connected by the coiled power cable',
    caption: 'Completed build shown. The DIY kit ships unassembled.',
    summary: 'Build a Belt Gizmo with two LED banks and 18 paired patterns, plus room for five you design in the free online Engineering Studio. DIY electronics kit.',
    description: 'Build a Belt Gizmo with two LED banks and 18 paired patterns. The DIY kit includes a main board, a daughter board and the parts to make the power cable. Once it’s built, you can design your own patterns in the free online Engineering Studio and store up to five on the gizmo.',
    question: 'What skills do I need for the Belt Gizmo kit?',
    answer: 'You solder, wire and test the electronics and build the power cable from the supplied black coiled cord and parts. Programming may also be required. Choose one of five colors for the top seven LEDs. The belt, holster and mounting hardware are not included.</p><p><strong>9V battery not included.</strong> A rechargeable lithium-ion 9V battery is <strong>highly recommended</strong>. See our <a href="/support#batteries">recommended 9V batteries</a>.',
    related: 'belt-gizmo-assembled',
    support: '/support#gbii-belt-gizmo',
    maker: '/support/gbii-belt-gizmo/pattern-maker/',
  },
  {
    slug: 'lifegard-ii-kit', id: '842722303',
    usShipping: 18,
    summary: 'Build a Lifegard II prop with Safe, Armed and Alarm/Test modes. This DIY kit includes electronics only. Supply your own shell and adapt it as needed.',
    name: 'Lifegard II DIY Electronics Kit', format: 'Unassembled electronics',
    image: 'lifegard-ii-modern-2026.jpeg',
    alt: 'Assembled Lifegard II board with a green LED lit, toggle switch, rotary knob and 9V battery',
    caption: 'Assembled example. The DIY kit ships unassembled. The 9V battery shown is not included.',
    secondary: {
      id: 'example-shell', image: 'lifegard-ii-shell-example.jpeg',
      alt: 'Example of a Lifegard II board fitted into an open white shell, not included',
      caption: 'Example installation only. No shell or battery is included. You supply your own shell and may need to modify it to fit the board.',
    },
    description: 'Build a vintage-inspired prop with Safe, Armed and Alarm/Test modes. In Armed mode, the red LED and buzzer activate after the prop stays still for a preset delay. Electronics only. No shell or enclosure included.',
    question: 'Will the electronics fit my shell?',
    answer: 'This kit is for builders. You supply your own shell and may need to modify it to fit the electronics. You also solder, wire and test the board and follow the programming instructions. This is not original hardware or equipment for fire, rescue or life safety.',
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
    const listing = { href, price: Number(offer.price).toFixed(2), stock: Object.hasOwn(stockLabels, stock) ? stock : null };
    // Ecwid's Offer covers the kit. Only add the fixed USD charge shown on the assembly choice.
    if (product.slug === 'pocket-gizmo-kit') {
      const label = html.match(/<label\b[^>]*>\s*Fully assembled\s*([\s\S]*?)<\/label>/i)?.[1];
      const extra = label?.match(/class="option-surcharge__value">\+\$(\d+(?:\.\d{1,2})?)<\/span>/)?.[1];
      listing.assembledPrice = extra ? (Number(offer.price) + Number(extra)).toFixed(2) : null;
      if (!extra) console.warn('No verified Pocket Gizmo assembly surcharge; showing the starting price only.');
    }
    return listing;
  } catch (error) {
    // Keep the shop accessible during an Ecwid outage without fabricating an offer.
    console.warn('No verified offer for ' + product.slug + ': ' + error.message);
    return { href };
  }
}

export function priceText({ price, assembledPrice }) {
  if (!price) return '';
  if (assembledPrice === undefined) return `<strong>$${price} USD</strong>`;
  if (assembledPrice === null) return `From <strong>$${price} USD</strong>`;
  return `DIY kit <strong>$${price}</strong><br>Fully assembled <strong>$${assembledPrice}</strong>`;
}

function productPhoto({ image, alt, caption }, anchor) {
  return `<figure${anchor ? ` id="${anchor}"` : ''}>
          <a href="/assets/${image}" target="_blank" rel="noopener"><img src="/assets/${image}" alt="${alt}"></a>
          ${caption ? `<figcaption>${caption}</figcaption>` : ''}
        </figure>`;
}

export function productPage(product, listing) {
  const { name, format, secondary, description, question, answer, related, support, maker } = product;
  const { href, price, stock } = listing;
  const other = products.find(item => item.slug === related);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}${format === 'Fully assembled' ? ' (Assembled)' : ''} | Ghostworks Lab</title>
  <meta name="description" content="${product.summary || description}">
  <link rel="icon" href="/logo.png">
  <link rel="stylesheet" href="/policy.css">
</head>
<body>
  <!-- site-header -->
  <main class="policy-shell">
    <article class="policy-document product">
      <p class="eyebrow">${format}</p>
      <h1>${name}</h1>
      <p class="about-lede">${description}</p>
      <div class="product-details">
        ${productPhoto(product)}
        <div>
          ${price ? `<p>${priceText(listing)}${stock ? ' · ' + stockLabels[stock] : ''}</p>` : ''}
          <a class="back-link" href="${href}">${price ? 'View in shop' : 'View price and order'}</a>
          <p>Standard U.S. shipping: $${product.usShipping} per item. Allow about two weeks for handling, plus transit time for the service selected at checkout.</p>
          <p>No returns or exchanges for a change of mind. See our <a href="/returns">90-day limited warranty and help with order issues</a>.</p>
          <h2>${question}</h2>
          <p>${answer}</p>
          ${maker ? `<p><a href="${maker}">Try the Engineering Studio</a>. You don’t need a gizmo to design a pattern. Sending it to one takes a USB data cable and a computer with Chrome or Edge.</p>` : ''}
          ${support ? `<p><a href="${support}">Manual and firmware updates</a></p>` : ''}
          ${other ? `<p>Compare: <a href="/${other.slug}">${other.name} (${other.format})</a></p>` : ''}
        </div>
        ${secondary ? productPhoto(secondary, secondary.id) : ''}
      </div>
      <p>Ghostworks Lab makes fan-made props for cosplay and display in Salt Lake City, Utah. Photos show finished examples. DIY kits ship unassembled.</p>
      <a href="/shipping">Shipping and payment</a> · <a href="/returns">Returns and limited warranty</a>
    </article>
  </main>
  <!-- site-footer -->
</body>
</html>`;
}
