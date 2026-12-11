(() => {
  // Midnight January 1 in Salt Lake City (MST), independent of visitor timezone.
  const newYearStarts = Date.parse('2027-01-01T00:00:00-07:00');
  let timer;

  function updateSeason() {
    clearTimeout(timer);
    const remaining = newYearStarts - Date.now();
    const isNewYear = remaining <= 0;
    document.documentElement.dataset.season = isNewYear ? 'new-year' : 'holiday';
    document.querySelector('[data-seasonal-kicker]').textContent = isNewYear
      ? 'Hello, 2027. Field gear ready.'
      : 'Holiday field operations';
    document.querySelector('[data-seasonal-greeting]').textContent = isNewYear
      ? 'New year. Same paranormal activity.'
      : 'Stay merry. Keep the equipment blinking.';

    // Recheck long-lived tabs daily without exceeding the browser timer limit.
    if (!isNewYear) timer = setTimeout(updateSeason, Math.min(remaining, 86400000));
  }

  updateSeason();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateSeason();
  });
})();
