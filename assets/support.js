// Embedded PDF manual readers on the support page. Each `.manual-layout`
// holds one reader; its links use their own hash key (data-hash) so two
// readers on one page don't move each other. The PDF comes from the
// download link named by data-pdf.
// Each product's release line reads that updater's version.json, so the page
// always names the firmware the updater will install.
for (const line of document.querySelectorAll('[data-release]')) {
  fetch(line.dataset.release, { cache: 'no-store' })
    .then(response => response.json())
    .then(({ version, released }) => {
      line.textContent = `Firmware v${version} · Released ${released}`;
    })
    .catch(() => { if (!/\d/.test(line.textContent)) line.textContent = 'Check the updater for the latest version.'; });
}

const zoomSteps = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
let pdfjs;

async function loadPdfjs() {
  // Self-hosted PDF.js 6.5.438; no external document viewer or account needed.
  if (!pdfjs) {
    pdfjs = await import('./pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  }
  return pdfjs;
}

function setupReader(root) {
  const $ = selector => root.querySelector(selector);
  const key = root.dataset.hash || 'page';
  const prefix = `#${key}=`;
  const viewport = $('.viewport');
  const sheet = $('.sheet');
  const status = $('.status');
  const pageMenu = $('.page-select');
  const topicMenu = $('.topic-select');
  const topics = [...root.querySelectorAll('.topics a')];
  let zoom = 1;
  let pageNumber;
  let pdf;
  let revision = 0;
  let rendering;

  function showError() {
    status.hidden = false;
    status.textContent = 'The reader couldn’t load this page. Open or download the PDF above.';
    sheet.replaceChildren();
  }

  async function render() {
    const current = ++revision;
    rendering?.cancel();
    try {
      const page = await pdf.getPage(pageNumber);
      if (current !== revision) return;
      const width = Math.round(viewport.clientWidth * zoomSteps[zoom]);
      const scale = width / page.getViewport({ scale: 1 }).width;
      const view = page.getViewport({ scale });
      // Keep high-density screens sharp without allocating huge canvases on zoom.
      const density = Math.min(Math.max(1.5, devicePixelRatio), 3200 / view.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(width * density);
      canvas.height = Math.floor(view.height * density);
      canvas.setAttribute('aria-hidden', 'true');
      rendering = page.render({
        canvas, viewport: view, transform: [density, 0, 0, density, 0, 0],
      });
      await rendering.promise;
      if (current !== revision) return;
      rendering = null;
      const text = document.createElement('div');
      text.className = 'textLayer';
      text.style.setProperty('--total-scale-factor', scale);
      sheet.style.width = width + 'px';
      sheet.replaceChildren(canvas, text);
      status.hidden = true;
      const layer = new pdfjs.TextLayer({
        textContentSource: page.streamTextContent(), container: text, viewport: view,
      });
      await layer.render();
    } catch (error) {
      if (current === revision) {
        console.error(error);
        showError();
      }
    }
  }

  function go(n) { location.hash = `${key}=${n}`; }

  function showPage() {
    // Other anchors (and the other reader's pages) leave this reader alone.
    if (pageNumber && !location.hash.startsWith(prefix)) return;
    const requested = location.hash.startsWith(prefix) ? Number(location.hash.slice(prefix.length)) : 0;
    pageNumber = requested >= 1 && requested <= pdf.numPages ? requested : 1;
    pageMenu.value = pageNumber;
    const topic = topics.filter(link => Number(link.dataset.page) <= pageNumber).at(-1);
    for (const link of topics) {
      if (link === topic) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (topic) topicMenu.value = topic.hash;
    $('.previous').disabled = pageNumber === 1;
    $('.next').disabled = pageNumber === pdf.numPages;
    viewport.setAttribute('aria-label', `Manual page ${pageNumber} of ${pdf.numPages}`);
    viewport.scrollTo(0, 0);
    render();
  }

  function setZoom(index) {
    zoom = index;
    $('.smaller').disabled = zoom === 0;
    $('.larger').disabled = zoom === zoomSteps.length - 1;
    $('.fit').textContent = Math.round(zoomSteps[zoom] * 100) + '%';
    render();
  }

  async function start() {
    status.hidden = false;
    await loadPdfjs();
    const url = document.querySelector(root.dataset.pdf).href;
    pdf = await pdfjs.getDocument({ url }).promise;
    $('.count').textContent = pdf.numPages;
    for (let n = 1; n <= pdf.numPages; n++) pageMenu.add(new Option(n, n));
    for (const link of topics) {
      const n = link.hash.slice(prefix.length);
      link.dataset.page = n;
      topicMenu.add(new Option(`${n}. ${link.textContent}`, link.hash));
    }
    topicMenu.hidden = false;
    $('.reader-bar').hidden = false;
    $('.previous').onclick = () => go(pageNumber - 1);
    $('.next').onclick = () => go(pageNumber + 1);
    pageMenu.onchange = () => go(pageMenu.value);
    topicMenu.onchange = () => { location.hash = topicMenu.value; };
    $('.smaller').onclick = () => setZoom(zoom - 1);
    $('.larger').onclick = () => setZoom(zoom + 1);
    $('.fit').onclick = () => setZoom(1);
    window.addEventListener('hashchange', showPage);
    showPage();
    let width = viewport.clientWidth;
    new ResizeObserver(() => {
      if (width === viewport.clientWidth) return;
      width = viewport.clientWidth;
      render();
    }).observe(viewport);
  }

  start().catch(error => {
    console.error(error);
    showError();
  });
}

document.querySelectorAll('.manual-layout[data-pdf]').forEach(setupReader);
