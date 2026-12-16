// Belt Gizmo V2 showcase page: scroll effects and the demo video's controls.
//
// Elements with data-scroll get a CSS variable --p from 0 to 1:
//   lead  the hero: 0 at the top of the page, 1 after scrolling 60% of a screen
//   pass  0 as the element enters at the bottom, 1 as it leaves at the top
//   enter 0 as the element enters at the bottom, 1 when its top reaches the top
//   pin   progress through a tall section whose stage stays pinned; it also
//         gets data-active, the caption or picture to show (0 to data-steps-1)
// The CSS only animates when <body> has the "motion" class, which is skipped for
// visitors who ask for reduced motion.
(() => {
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Split the statement into words so they can light up one at a time.
  const hot = /^(seven|rgb|e-box|50|three)/i;
  for (const p of document.querySelectorAll('[data-words]')) {
    const words = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'w' + (hot.test(word) ? ' hot' : '');
      span.style.setProperty('--i', i);
      span.textContent = word;
      p.append(span, i < words.length - 1 ? ' ' : '');
    });
    p.style.setProperty('--n', words.length);
  }

  const items = [...document.querySelectorAll('[data-scroll]')];
  const clamp = v => Math.min(1, Math.max(0, v));
  let queued = false;

  function update() {
    queued = false;
    const vh = window.innerHeight;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue; // far off screen
      let p;
      switch (el.dataset.scroll) {
        case 'lead': p = -r.top / (vh * 0.6); break;
        case 'enter': p = (vh - r.top) / vh; break;
        case 'pin': {
          p = -r.top / Math.max(1, r.height - vh);
          const steps = Number(el.dataset.steps) || 1;
          const active = String(Math.min(steps - 1, Math.floor(clamp(p) * steps)));
          if (el.dataset.active !== active) el.dataset.active = active;
          break;
        }
        default: p = (vh - r.top) / (vh + r.height);
      }
      el.style.setProperty('--p', clamp(p).toFixed(4));
    }
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  function setMotion() {
    body.classList.toggle('motion', !reduce.matches);
    queue();
  }
  setMotion();
  reduce.addEventListener?.('change', setMotion);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  // The app demo starts behind a cover, so scrolling the page past it doesn't
  // get caught inside the app. One tap hands it over.
  for (const cover of document.querySelectorAll('.phone-cover')) {
    cover.addEventListener('click', () => {
      const phone = cover.closest('.phone');
      phone.classList.add('live');
      phone.querySelector('iframe').focus();
    });
  }

  // ---------------------------------------------------------------- video
  const film = document.getElementById('film');
  if (!film) return;
  const video = film.querySelector('video');
  const controls = film.querySelector('.film-controls');
  const sound = film.querySelector('.film-sound');
  const play = film.querySelector('.film-play');
  const expand = film.querySelector('.film-expand');

  function label(button, text) {
    button.title = text;
    button.setAttribute('aria-label', text);
  }
  function sync() {
    const audible = !video.muted && video.volume > 0;
    sound.classList.toggle('audible', audible);
    sound.textContent = audible ? 'Mute' : 'Play sound';
    label(sound, audible ? 'Mute' : 'Play sound');
    play.classList.toggle('paused', video.paused);
    label(play, video.paused ? 'Play' : 'Pause');
    label(expand, document.fullscreenElement === film ? 'Exit full screen' : 'Full screen');
  }
  function fallback() {
    controls.hidden = true;
    video.controls = true;
  }
  function toggleSound() {
    if (video.volume === 0) video.volume = 1;
    video.muted = video.paused ? false : !video.muted;
    if (video.paused) video.play().catch(fallback);
    sync();
  }

  sound.addEventListener('click', toggleSound);
  video.addEventListener('click', toggleSound);
  play.addEventListener('click', () => {
    if (video.paused) video.play().catch(fallback);
    else video.pause();
  });
  expand.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  expand.addEventListener('click', () => {
    if (document.fullscreenElement === film) document.exitFullscreen();
    else if (document.fullscreenEnabled) film.requestFullscreen().catch(fallback);
    else video.webkitEnterFullscreen();
  });
  for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, sync);
  document.addEventListener('fullscreenchange', sync);
  video.addEventListener('error', fallback);
  if (video.error) return fallback();
  controls.hidden = false;
  sync();
  // Reduced motion: don't autoplay; the visitor can press play.
  if (reduce.matches) video.pause();
})();
