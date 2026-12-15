(() => {
  // Midnight January 1 in Salt Lake City (MST), independent of visitor timezone.
  const newYearStarts = Date.parse('2027-01-01T00:00:00-07:00');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  let greetingTimer;
  let snow;

  const holidayGreetings = [
    'Stay merry. Keep the equipment blinking.',
    "Season's readings: PKE levels merry and bright.",
    'Containment unit now accepting stocking stuffers.',
    'Ectoplasmic snowfall expected through New Year’s.',
    'Proton-powered cheer, fully assembled and tested.',
    'Making a list. Checking it for spectral activity.'
  ];

  const ghostBody =
    '<path d="M60 14c-25 0-42 19-42 46v52l10-8 10 9 11-9 11 9 11-9 11 9 10-8 10 8V60c0-27-17-46-42-46z" fill="#fffdf4" stroke="#111313" stroke-width="4" stroke-linejoin="round"/>' +
    '<ellipse cx="46" cy="58" rx="6" ry="9" fill="#111313"/><ellipse cx="72" cy="58" rx="6" ry="9" fill="#111313"/>' +
    '<circle cx="48" cy="55" r="2" fill="#fff"/><circle cx="74" cy="55" r="2" fill="#fff"/>' +
    '<path d="M50 76c5 7 15 7 20 0" fill="none" stroke="#111313" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="36" cy="72" r="5" fill="#ff8a80" opacity=".6"/><circle cx="84" cy="72" r="5" fill="#ff8a80" opacity=".6"/>';

  const santaHat =
    '<path d="M28 34C34 10 64-2 92 6c8 2 14 10 16 20l-8 2c-4-6-8-9-14-10-18 2-34 8-46 20z" fill="#c8261d" stroke="#111313" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="22" y="30" width="62" height="13" rx="6.5" fill="#fffdf4" stroke="#111313" stroke-width="4" transform="rotate(-8 53 36)"/>' +
    '<circle cx="106" cy="30" r="8" fill="#fffdf4" stroke="#111313" stroke-width="4"/>';

  const scarf =
    '<path d="M24 86c20 8 52 8 72 0l2 12c-22 9-54 9-76 0z" fill="#1f5a3c" stroke="#111313" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M32 90l-2 12M44 92l-1 12M56 93v12M68 93l1 12M80 92l2 12" stroke="#c8261d" stroke-width="5"/>' +
    '<path d="M80 96l6 26 12-3-8-24z" fill="#1f5a3c" stroke="#111313" stroke-width="4" stroke-linejoin="round"/>';

  function makeGhost(accessory, extraClass) {
    const wrap = document.createElement('div');
    wrap.className = 'holiday-ghost' + (extraClass ? ' ' + extraClass : '');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<svg viewBox="0 -4 124 130" xmlns="http://www.w3.org/2000/svg">' + ghostBody + accessory + '</svg>';
    return wrap;
  }

  function makeLights(count) {
    const strand = document.createElement('div');
    strand.className = 'holiday-lights';
    strand.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.style.setProperty('--i', i % 8);
      strand.appendChild(bulb);
    }
    return strand;
  }

  // Snow with the occasional glowing green fleck of ectoplasm.
  function startSnow(masthead) {
    if (snow || reduceMotion.matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'holiday-snow';
    canvas.setAttribute('aria-hidden', 'true');
    masthead.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let w, h, dpr, frame;
    const flakes = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(90, (w * h) / 16000));
      while (flakes.length < target) flakes.push(newFlake(true));
      flakes.length = target;
    }

    function newFlake(anywhere) {
      const ecto = Math.random() < 0.16;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: ecto ? 1.6 + Math.random() * 2 : 1 + Math.random() * 2.4,
        vy: 0.35 + Math.random() * 0.8,
        drift: Math.random() * Math.PI * 2,
        ecto
      };
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.drift += 0.01;
        f.x += Math.sin(f.drift) * 0.4;
        if (f.y > h + 10) Object.assign(f, newFlake(false));
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        if (f.ecto) {
          ctx.fillStyle = 'rgba(138, 242, 58, 0.8)';
          ctx.shadowColor = 'rgba(138, 242, 58, 0.9)';
          ctx.shadowBlur = 8;
        } else {
          ctx.fillStyle = 'rgba(255, 253, 244, 0.75)';
          ctx.shadowBlur = 0;
        }
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    }

    function onVisibility() {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    frame = requestAnimationFrame(tick);

    snow = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.remove();
      snow = null;
    };
  }

  function startHoliday() {
    const masthead = document.querySelector('.seasonal-masthead');
    if (masthead && !masthead.querySelector('.holiday-lights')) {
      masthead.prepend(makeLights(28));
      masthead.append(makeGhost(santaHat), makeGhost(scarf, 'is-left'));
    }
    const notice = document.querySelector('.showcase-notice');
    if (notice && !notice.querySelector('.holiday-lights')) notice.prepend(makeLights(28));

    const greeting = document.querySelector('[data-seasonal-greeting]');
    if (greeting && !greetingTimer && !reduceMotion.matches) {
      let index = 0;
      greetingTimer = setInterval(() => {
        greeting.classList.add('is-swapping');
        setTimeout(() => {
          index = (index + 1) % holidayGreetings.length;
          greeting.textContent = holidayGreetings[index];
          greeting.classList.remove('is-swapping');
        }, 400);
      }, 6000);
    }
    if (masthead) startSnow(masthead);
  }

  function stopHoliday() {
    document.querySelectorAll('.holiday-lights, .holiday-ghost').forEach((el) => el.remove());
    clearInterval(greetingTimer);
    greetingTimer = null;
    if (snow) snow();
  }

  function updateSeason() {
    clearTimeout(timer);
    const remaining = newYearStarts - Date.now();
    const isNewYear = remaining <= 0;
    document.documentElement.dataset.season = isNewYear ? 'new-year' : 'holiday';
    // The kicker and greeting only exist on the home page.
    const kicker = document.querySelector('[data-seasonal-kicker]');
    const greeting = document.querySelector('[data-seasonal-greeting]');
    if (kicker) kicker.textContent = isNewYear
      ? 'Hello, 2027. Field gear ready.'
      : 'Holiday field operations';
    if (isNewYear) {
      stopHoliday();
      if (greeting) greeting.textContent = 'New year. Same paranormal activity.';
    } else {
      if (!greetingTimer && greeting) greeting.textContent = holidayGreetings[0];
      startHoliday();
    }

    // Recheck long-lived tabs daily without exceeding the browser timer limit.
    if (!isNewYear) timer = setTimeout(updateSeason, Math.min(remaining, 86400000));
  }

  updateSeason();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateSeason();
  });
})();
