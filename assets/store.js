(() => {
  const status = document.getElementById('store-status');
  const shop = document.getElementById('shop');
  document.querySelectorAll('a[href="#shop"]').forEach(link => {
    link.addEventListener('click', event => {
      if (!window.Ecwid?.openPage || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      Ecwid.openPage('category', { id: 0 });
      shop.scrollIntoView();
    });
  });
  const timeout = setTimeout(() => {
    status.querySelector('span').textContent = 'Shop taking longer than expected?';
  }, 15000);
  if (!window.xProductBrowser) return;

  Ecwid.OnPageLoaded.add(() => {
    clearTimeout(timeout);
    status.hidden = true;
    if (location.hash.startsWith('#!/')) shop.scrollIntoView({ behavior: 'instant' });
  });
  xProductBrowser('categoriesPerRow=3', 'views=grid(20,3) list(60) table(60)',
    'categoryView=grid', 'searchView=list', 'id=my-store-137811008');
})();
