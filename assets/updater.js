// The firmware updater page, shared by every gizmo. Each product page passes
// a small adapter that knows how to talk to its controller:
//
//   flash(port, release, { repair, progress }) -> message shown when done
//   check(port, release)                       -> text describing what's installed
//
// progress(fraction, stage) moves the bar; stage is optional. An error with a
// `hint` is already written for visitors and is shown as is. An error with
// `details` (plain text) also gets a box the visitor can copy for support.

const $ = id => document.getElementById(id);

export class UpdaterError extends Error {
  constructor(message, hint) { super(message); this.hint = hint; }
}

export function startUpdater(adapter) {
  const agree = $('agree');
  const installBtn = $('install-btn');
  const checkBtn = $('check-btn');
  const repair = $('repair');
  const supported = 'serial' in navigator;
  let release;
  let busy = false;

  const releaseLoaded = fetch('version.json', { cache: 'no-store' })
    .then(response => response.json())
    .then(value => {
      release = value;
      $('ver').textContent = 'v' + value.version;
      if (value.released) $('date').textContent = 'Released ' + value.released;
    })
    .catch(() => { $('ver').textContent = 'Unavailable'; });

  if (!supported) $('unsupported').hidden = false;

  function refresh() {
    installBtn.disabled = busy || !supported || !agree.checked;
    checkBtn.disabled = busy || !supported;
    if (repair) repair.disabled = busy;
    $('locked-msg').hidden = agree.checked || !supported;
  }

  function progress(fraction, stage) {
    $('bar').style.width = Math.round(Math.min(1, Math.max(0, fraction)) * 100) + '%';
    $('progress').setAttribute('aria-valuenow', Math.round(fraction * 100));
    if (stage) $('stage').textContent = stage;
  }

  function showError(error) {
    console.error(error);
    if (error?.name === 'NotFoundError') return; // the visitor closed the device list
    let message = error?.message || String(error);
    let hint = error?.hint || '';
    if (!hint) {
      if (error?.name === 'NetworkError' || error?.name === 'InvalidStateError' || /failed to open|open serial port/i.test(message)) {
        message = 'Failed to open serial port.';
        hint = 'Another program is using the gizmo. Quit Arduino IDE and any other program or tab connected to it, unplug the gizmo, plug it back in and try again.';
      } else {
        hint = `Unplug the gizmo, plug it back in, reload this page and try again. (Details: ${message})`;
        message = 'The update didn’t finish.';
      }
    }
    const box = $('error');
    box.replaceChildren();
    const title = document.createElement('b');
    title.textContent = message;
    box.append(title, document.createElement('br'), hint);
    if (error?.details) box.append(detailsBox(error.details));
    box.hidden = false;
  }

  function detailsBox(text) {
    const wrap = document.createElement('details');
    wrap.className = 'support-log';
    const summary = document.createElement('summary');
    summary.textContent = 'Details for Ghostworks Lab support';
    const note = document.createElement('p');
    note.textContent = 'Still stuck? Copy this and email it to Charlie@ghostworkslab.com. It only describes the connection and the update, nothing personal.';
    const pre = document.createElement('pre');
    pre.textContent = text;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn quiet';
    copy.textContent = 'Copy details';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied';
      } catch {
        getSelection().selectAllChildren(pre);
        copy.textContent = 'Press Ctrl+C or ⌘C to copy';
      }
    });
    wrap.append(summary, note, pre, copy);
    return wrap;
  }

  // Ask the visitor to pick the gizmo, then run one job with the page locked.
  async function withPort(job) {
    $('error').hidden = true;
    let port;
    try {
      port = await navigator.serial.requestPort();
    } catch (error) {
      return showError(error);
    }
    busy = true;
    refresh();
    try {
      await releaseLoaded;
      if (!release) throw new UpdaterError('Couldn’t load the firmware details.', 'Check your internet connection and reload the page.');
      await job(port);
    } catch (error) {
      showError(error);
    } finally {
      busy = false;
      refresh();
    }
  }

  installBtn.addEventListener('click', () => withPort(async port => {
    $('done').hidden = true;
    $('installed').textContent = '';
    $('progress').hidden = false;
    progress(0, 'Starting');
    try {
      const message = await adapter.flash(port, release, { repair: !!repair?.checked, progress });
      progress(1, 'Done');
      $('done').replaceChildren();
      const title = document.createElement('b');
      title.textContent = `Update complete: v${release.version} is installed.`;
      $('done').append(title, document.createElement('br'), message);
      $('done').hidden = false;
      if (repair) repair.checked = false;
    } finally {
      $('progress').hidden = $('done').hidden;
    }
  }));

  checkBtn.addEventListener('click', () => withPort(async port => {
    $('installed').textContent = 'Reading…';
    try {
      $('installed').textContent = await adapter.check(port, release);
    } catch (error) {
      $('installed').textContent = '';
      throw error;
    }
  }));

  agree.addEventListener('change', refresh);
  refresh();
}
