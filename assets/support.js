const byId = id => document.getElementById(id);
const viewport = byId('viewport');
const sheet = byId('sheet');
const status = byId('status');
const pageMenu = byId('page');
const topicMenu = byId('topic-select');
const topics = [...document.querySelectorAll('#topics a')];
fetch(new URL('version.json', byId('updater').href), { cache: 'no-store' })
  .then(response => response.json())
  .then(({ version, released }) => {
    byId('release').textContent = `Firmware v${version} · Released ${released}`;
  })
  .catch(() => { byId('release').textContent = 'Check the updater for the latest version.'; });

const zoomSteps = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
let zoom = 1;
let pageNumber;
let pdf;
let pdfjs;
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

function showPage() {
  if (pageNumber && location.hash && !location.hash.startsWith('#page=')) return;
  const requested = Number(location.hash.match(/^#page=(\d+)$/)?.[1]);
  pageNumber = requested >= 1 && requested <= pdf.numPages ? requested : 1;
  pageMenu.value = pageNumber;
  const topic = topics.filter(link => Number(link.dataset.page) <= pageNumber).at(-1);
  for (const link of topics) {
    if (link === topic) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  topicMenu.value = topic.hash;
  byId('previous').disabled = pageNumber === 1;
  byId('next').disabled = pageNumber === pdf.numPages;
  viewport.setAttribute('aria-label', `Manual page ${pageNumber} of ${pdf.numPages}`);
  viewport.scrollTo(0, 0);
  render();
}

function setZoom(index) {
  zoom = index;
  byId('smaller').disabled = zoom === 0;
  byId('larger').disabled = zoom === zoomSteps.length - 1;
  byId('fit').textContent = Math.round(zoomSteps[zoom] * 100) + '%';
  render();
}

async function start() {
  status.hidden = false;
  // Self-hosted PDF.js 6.5.438; no external document viewer or account needed.
  pdfjs = await import('./pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const url = document.querySelector('.manual-links [download]').href;
  pdf = await pdfjs.getDocument({ url }).promise;
  byId('count').textContent = pdf.numPages;
  for (let n = 1; n <= pdf.numPages; n++) pageMenu.add(new Option(n, n));
  for (const link of topics) {
    const n = link.hash.slice('#page='.length);
    link.dataset.page = n;
    topicMenu.add(new Option(`${n}. ${link.textContent}`, link.hash));
  }
  topicMenu.hidden = false;
  document.querySelector('.reader-bar').hidden = false;
  byId('previous').onclick = () => { location.hash = 'page=' + (pageNumber - 1); };
  byId('next').onclick = () => { location.hash = 'page=' + (pageNumber + 1); };
  pageMenu.onchange = () => { location.hash = 'page=' + pageMenu.value; };
  topicMenu.onchange = () => { location.hash = topicMenu.value; };
  byId('smaller').onclick = () => setZoom(zoom - 1);
  byId('larger').onclick = () => setZoom(zoom + 1);
  byId('fit').onclick = () => setZoom(1);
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
