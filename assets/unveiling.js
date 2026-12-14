(() => {
  const film = document.querySelector('#v2-film');
  const video = film.querySelector('video');
  const controls = film.querySelector('.film-controls');
  const music = film.querySelector('#film-music');
  const play = film.querySelector('#film-play');
  const expand = film.querySelector('#film-expand');

  function label(button, text) {
    button.title = text;
    button.setAttribute('aria-label', text);
  }

  function sync() {
    const audible = !video.muted && video.volume > 0;
    music.classList.toggle('audible', audible);
    music.textContent = audible ? 'Mute music' : 'Play music';
    label(music, music.textContent);
    play.classList.toggle('paused', video.paused);
    label(play, video.paused ? 'Play' : 'Pause');
    label(expand, document.fullscreenElement === film ? 'Exit full screen' : 'Full screen');
  }

  function fallback() {
    controls.hidden = true;
    video.controls = true;
    video.removeEventListener('click', toggleSound);
  }

  function toggleSound() {
    if (video.volume === 0) video.volume = 1;
    video.muted = video.paused ? false : !video.muted;
    if (video.paused) video.play().catch(fallback);
    sync();
  }

  video.addEventListener('click', toggleSound);
  music.addEventListener('click', toggleSound);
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
  if (video.error) return;
  video.controls = false;
  controls.hidden = false;
  sync();
})();
