(() => {
  const dialog = document.querySelector('#v2-film');
  if (!dialog?.showModal) return;

  const link = document.querySelector('#watch-v2');
  const video = dialog.querySelector('video');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    video.play().catch(() => {
      if (dialog.open && video.error) location.assign(link.href);
    });
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.currentTime = 0;
  });
})();
