// The site's top bar, shared by every page. Source pages hold the marker
// <!-- site-header --> and the build swaps in this header, its stylesheet and
// the seasonal script, so the bar can never drift between pages.

export const HEADER_MARKER = '<!-- site-header -->';

const links = [
  ['shop', '/#shop', 'Shop'],
  ['pocket-rgb', '/#pocket-rgb', 'RGB Pocket'],
  ['pocket', '/#pocket', 'Pocket Gizmo'],
  ['belt', '/#belt', 'Belt'],
  ['lifegard-ii', '/#lifegard-ii', 'Lifegard II'],
  ['gallery', '/#gallery', 'Gallery'],
  ['support', '/support', 'Support'],
  ['about', '/about', 'About'],
  ['cart', '/#!/cart', 'Cart'],
];

// Which top-bar item a page belongs to.
export function sectionFor(slug) {
  if (!slug) return 'home';
  if (slug === 'support' || slug.startsWith('support/')) return 'support';
  if (slug === 'about') return 'about';
  if (slug === 'belt-gizmo-v2') return 'belt';
  return {
    'rgb-pocket-gizmo': 'pocket-rgb',
    'pocket-gizmo-kit': 'pocket',
    'belt-gizmo-assembled': 'belt',
    'belt-gizmo-kit': 'belt',
    'lifegard-ii-kit': 'lifegard-ii',
  }[slug] || null;
}

export function siteHeader(current) {
  const items = links.map(([key, href, label]) =>
    `        <a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('\n');
  // The logo and the word Home are one link, so either one goes home.
  return `<header class="site-header">
    <nav class="nav" aria-label="Primary navigation">
      <a class="home-link" href="/"${current === 'home' ? ' aria-current="page"' : ''}><img src="/logo.png" alt="Ghostworks Lab" width="36" height="36"><span>Home</span></a>
      <div class="nav-links">
${items}
      </div>
    </nav>
  </header>`;
}

export const footerCredit = '<img class="footer-credit" src="/assets/harsh-media-logo.jpg" alt="Harsh Media logo" width="72" height="72" loading="lazy">';

// The home page has its own seasonal footer around the same credit.
export const FOOTER_MARKER = '<!-- site-footer -->';
export const siteFooter = `<footer class="policy-footer">
    <div class="policy-footer-inner">
      <nav aria-label="Footer">
        <a href="/about">About</a>
        <a href="/support">Support</a>
        <a href="/shipping">Shipping &amp; Payment</a>
        <a href="/returns">Returns &amp; Warranty</a>
        <a href="/privacy">Privacy</a>
        <a href="/#shop">Shop direct</a>
        <a href="mailto:charlie@ghostworkslab.com">Email</a>
      </nav>
      <span>Ghostworks Lab · Salt Lake City, Utah</span>
      ${footerCredit}
    </div>
  </footer>`;

// Put the shared header (and footer, where marked) into a page. Throws if the page has no marker, so a
// new page can't ship without the bar.
export function withSiteHeader(html, slug) {
  if (!html.includes(HEADER_MARKER)) throw new Error('No site header marker in ' + (slug || 'home'));
  const head = [
    '<link rel="stylesheet" href="/assets/site-header.css?v=2">',
    '<script src="/assets/seasonal.js?v=5" defer></script>',
  ].filter(tag => !html.includes(tag.match(/="\/([^"?]+)/)[1])); // already linked, e.g. by the home page
  return html
    .replace(HEADER_MARKER, () => siteHeader(sectionFor(slug)))
    .replace('<!-- footer-credit -->', () => footerCredit)
    .replace(FOOTER_MARKER, () => siteFooter)
    .replace('</head>', () => head.map(tag => '  ' + tag + '\n').join('') + '</head>');
}
