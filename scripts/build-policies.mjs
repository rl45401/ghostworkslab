import { readFile, writeFile } from "node:fs/promises";

const policies = [
  {
    source: "policies/shipping.txt",
    output: "shipping.html",
    slug: "shipping",
    label: "Shipping & Payment",
    headings: [
      "Order Processing Time", "Shipping Origin", "Shipping Options", "Shipping Costs",
      "Delivery Times", "Address Accuracy", "Lost Packages", "Damaged Packages", "Returns",
      "Cancellations", "Payment Options", "Payment Security",
      "Sales Tax", "Customs, Duties, and Import Fees", "Contact Information"
    ]
  },
  {
    source: "policies/privacy.txt",
    output: "privacy.html",
    slug: "privacy",
    label: "Privacy Policy",
    headings: [
      "Business Information", "Website Visits", "Information We Collect", "Payment Information",
      "How We Use Your Information", "Data Sharing", "Third-Party Platforms and Services",
      "Data Retention", "Data Security", "Your Privacy Choices", "Children's Privacy", "International Users",
      "Changes to This Privacy Policy", "Contact Information"
    ]
  },
  {
    source: "policies/returns.txt",
    output: "returns.html",
    slug: "returns",
    label: "Return Policy",
    headings: [
      "Returns and Exchanges", "Cancellations", "Damages and Issues", "Repairs and Replacements",
      "Refunds and Partial Refunds", "90 Day Limited Warranty", "DIY Kit Responsibility",
      "Battery and Power Supply Issues", "Fitment and Product Variations", "Prop Use Only", "Contact Information"
    ]
  }
];

const escapeHtml = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function linkContactDetails(value) {
  return escapeHtml(value)
    .replaceAll("Ghostworks Lab on Etsy", '<a href="https://ghostworkslab.etsy.com">Ghostworks Lab on Etsy</a>')
    .replaceAll("Return Policy", '<a href="returns.html">Return Policy</a>')
    .replaceAll("Etsy's Buyer Policy", '<a href="https://www.etsy.com/legal/buyers/">Etsy\'s Buyer Policy</a>')
    .replaceAll("Etsy's Privacy Policy", '<a href="https://www.etsy.com/legal/privacy/">Etsy\'s Privacy Policy</a>')
    .replaceAll("Etsy's own Privacy Policy", '<a href="https://www.etsy.com/legal/privacy/">Etsy\'s own Privacy Policy</a>')
    .replaceAll("GitHub Privacy Statement", '<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>')
    .replaceAll("www.ghostworkslab.com", '<a href="https://ghostworkslab.com/">www.ghostworkslab.com</a>')
    .replaceAll("Charlie@ghostworkslab.com", '<a href="mailto:charlie@ghostworkslab.com">Charlie@ghostworkslab.com</a>');
}

function isListItem(block, currentHeading) {
  if (currentHeading === "Contact Information" || currentHeading === "Business Information") return false;
  return block.length < 100 && !/[.!?:]$/.test(block);
}

function renderPolicy(config, text) {
  const normalizedText = config.headings.reduce(
    (value, heading) => value.replaceAll(`\n${heading}\n`, `\n\n${heading}\n\n`),
    text.replaceAll("\r\n", "\n")
  );
  const blocks = normalizedText.trim().split(/\n\s*\n/).map((block) => block.trim());
  const [title, updated, ...content] = blocks;
  const headingSet = new Set(config.headings);
  let currentHeading = "";
  const body = content.map((block) => {
    if (headingSet.has(block)) {
      currentHeading = block;
      const id = block.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return `<h2 id="${id}">${escapeHtml(block)}</h2>`;
    }
    const className = isListItem(block, currentHeading) ? ' class="policy-point"' : "";
    return `<p${className}>${linkContactDetails(block)}</p>`;
  }).join("\n        ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(config.label)} for GhostWorks Lab orders and website visitors.">
  <title>${escapeHtml(config.label)} | GhostWorks Lab</title>
  <link rel="canonical" href="https://ghostworkslab.com/${config.output}">
  <link rel="icon" type="image/png" href="logo.png">
  <link rel="apple-touch-icon" href="logo.png">
  <link rel="stylesheet" href="policy.css">
</head>
<body>
  <header class="policy-header">
    <nav class="policy-nav" aria-label="Policy navigation">
      <a class="policy-brand" href="index.html"><img src="logo.png" alt=""><span>GhostWorks Lab</span></a>
      <a class="back-link" href="index.html#shop">Back to products</a>
    </nav>
  </header>
  <main class="policy-shell">
    <article class="policy-document">
      <p class="eyebrow">GhostWorks Lab policies</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="last-updated">${escapeHtml(updated)}</p>
      ${body}
    </article>
  </main>
  <footer class="policy-footer">
    <div class="policy-footer-inner">
      <span>GhostWorks Lab · Salt Lake City, Utah</span>
      <span><a href="about.html">About</a> · <a href="shipping.html">Shipping &amp; Payment</a> · <a href="returns.html">Returns &amp; Warranty</a> · <a href="privacy.html">Privacy</a> · <a href="https://ghostworkslab.etsy.com">Shop Etsy</a></span>
    </div>
  </footer>
</body>
</html>
`;
}

for (const policy of policies) {
  const text = await readFile(policy.source, "utf8");
  await writeFile(policy.output, renderPolicy(policy, text));
}
