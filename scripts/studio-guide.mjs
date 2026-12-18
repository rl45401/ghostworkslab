// The beginner's guide at the top of every Engineering Studio page. Source
// pages hold <!-- studio-guide --> and the build swaps in the version for that
// gizmo, so the three can't drift apart. The steps under "Make your first
// pattern" are also what "Walk me through it" shows: data-at is the part of
// the page each one points to. Write for someone who has never done this.

const gizmos = {
  'rgb-pocket-gizmo': { name: 'Pocket Gizmo', rgb: true, builtIn: 20, firmware: '2.2.0', cable: 'a USB-C cable that carries data',
    unplug: 'Unplug the gizmo from its power bank. Plug the USB-C cable into the gizmo and your computer. The gizmo lights up.', power: 'Unplug it from the computer and plug it back into its power bank.' },
  'pocket-gizmo': { name: 'Pocket Gizmo', builtIn: 20, firmware: '2.1.0', cable: 'a USB cable that carries data and fits the gizmo’s Arduino Nano (the small blue or black board with the USB socket)',
    unplug: 'Disconnect the gizmo’s usual power. Plug the USB cable into the gizmo and your computer. The gizmo lights up.', power: 'Unplug it from the computer and reconnect its usual power.' },
  'gbii-belt-gizmo': { name: 'Belt Gizmo', belt: true, builtIn: 18, firmware: '2.1.0', cable: 'a USB cable that carries data and fits the gizmo’s Arduino Nano (the small board with the USB socket)',
    unplug: 'Switch the gizmo off and unclip its 9 V battery. Plug the USB cable into the gizmo and your computer. The gizmo lights up.', power: 'Unplug it from the computer, clip the battery back in and switch it on.' },
};

const lines = list => list.filter(Boolean).join('\n          ');
const li = (at, text) => `<li data-at="${at}">${text}</li>`;
const term = (name, text) => `<div><dt>${name}</dt><dd>${text}</dd></div>`;
const tip = (name, text) => `<li><b>${name}</b> ${text}</li>`;

export function studioGuide(key) {
  const g = gizmos[key];
  if (!g) throw new Error('No studio guide for ' + key);
  const { rgb, belt } = g;

  const walk = lines([
    `<li>Scroll down to <b>My patterns</b>. Next to “New from”, choose <b>Blank</b>, then click <b>New pattern</b>. You now have a board with every light off.</li>`,
    rgb ? li('.brush', 'Pick a color: click the <b>green</b> square. Leave the brightness on <b>Full</b>.')
      : li('.brush', 'This is how bright a light will be when you click it. Leave it on <b>Full</b>.'),
    li('#board', `On the board, click the ${belt ? 'first light on the left of the <b>top row</b>' : 'light in the <b>top left corner</b>'}. It comes on. If you hit the wrong one, click it again to turn it off.`),
    ...(belt ? [
      li('[data-bank=top]', 'Under <b>Top row</b>, click the <b>+</b> box. That adds a second step, with every light off again.'),
      li('#board', 'Click the <b>next light along</b> in the top row. So step 1 lights the first one, and step 2 lights the second.'),
      li('[data-bank=top]', 'Do that again for the rest of the row: click <b>+</b>, then click the next light. Stop when you reach the last light. You’ll have 7 steps.'),
    ] : [
      li('#copy-turn', 'Click <b>Copy and move lights on one</b>. That adds a second step, just like the first but with the light one place further along.'),
      li('#copy-turn', 'Keep clicking it until the button turns gray. That’s 16 steps, one for each light on the board.'),
    ]),
    li('#play', `Click <b>Play</b>. Your light travels ${belt ? 'along the row' : 'around the board'}, then starts again.`),
    li('.stepbox', 'Make it faster. Drag the <b>Time</b> slider left until the number says about <b>0.10</b>. That changes one step, so now click <b>Time and fade for all steps</b> to change the rest.'),
    belt && li('[data-bank=bottom]', 'The <b>bottom five</b> have steps of their own. Click their first step, then click any of the five small lights on the board. Use <b>+</b> to add more steps, the same way as before.'),
    li('#name', 'Give it a <b>name</b>, up to 12 letters. There’s no save button to press: this page remembers your patterns by itself.'),
    `<li data-at="#send-title">That’s your first pattern! Keep playing with it, or follow <b>Put it on your gizmo</b> when you’re ready to see it for real.</li>`,
  ]);

  const words = lines([
    rgb && term('The color squares', 'The color a light gets when you click it. The small square beside <b>Custom</b> lets you mix your own.'),
    rgb && term('COLOR button', 'Lights painted with this have no color of their own. They use whatever color you pick with the COLOR button on the real gizmo.'),
    term('Full, Medium, Dim, Off', 'How bright a light gets when you click it.'),
    term(belt ? 'The boxes under Top row and Bottom five' : 'The boxes under Steps', 'Your steps, in order. Click a box to see it on the board and change it. The <b>+</b> box adds an empty one.'),
    term('On/off or Fade', '<b>On/off</b> snaps straight to the step, like a light switch. <b>Fade</b> melts into it from the step before, like a dimmer.'),
    term('Time', 'How long the step lasts, in seconds. Smaller is faster: 0.10 is a tenth of a second.'),
    term('Copy step', 'Makes another step the same as this one, ready to change.'),
    !belt && term('Copy and move lights on one', 'Makes a copy with every light moved one place clockwise. This is how you make lights travel.'),
    !belt && term('↺ and ↻', 'Move this step’s lights one place around the board.'),
    !belt && term('Fill all 16', `Sets every light to the ${rgb ? 'color and ' : ''}brightness you picked.`),
    !rgb && !belt && term('Swap on and off', 'Lights that are on go off, and lights that are off come on.'),
    belt && term('Swap on and off', 'In this step, lights that are on go off, and lights that are off come on.'),
    term('◀ and ▶', 'Move this step earlier or later.'),
    term('Time and fade for all steps', `Gives every step${belt ? ' in that row' : ''} the same speed and the same On/off or Fade as this one.`),
    term('Undo', 'Takes back the last thing you did. Click it as many times as you need.'),
  ]);

  const tips = lines([
    tip('Start from one of ours.', `Under <b>My patterns</b>, pick a ready-made pattern next to “New from” and click New pattern. Change the ${rgb ? 'colors' : 'lights'} or speed and make it yours.`),
    tip('You can’t break anything.', 'Nothing is stored on your gizmo until you connect it and click Save. The patterns it came with are always safe.'),
    tip('Paint several lights at once.', 'Hold the mouse button down and drag across them. On a phone or tablet, drag your finger.'),
    !belt && tip('Make a comet.', 'In one step, set a light to Full, the one behind it to Medium and the one behind that to Dim. Then click Copy and move lights on one until the button turns gray.'),
    tip('Make it breathe.', `Use two steps, both set to <b>Fade</b>, about 1.5 seconds each: one with the lights on Full, one with them on Dim.`),
    tip('Make a glow that stays.', 'Fade into a step, then copy that step and set the copy to On/off. The light rises, then holds.'),
    belt && tip('Keep the two rows together.', 'Each row shows how often it repeats. If both say the same time, they stay in step. If not, they drift apart, which can look good too.'),
    rgb && tip('Change color while you wear it.', 'Paint with <b>COLOR button</b> instead of a color. To see how it’ll look, change the COLOR button setting above the board here.'),
    rgb && tip('Up to 12 colors a pattern.', 'Each brightness of a color counts as one. Lights painted with COLOR button don’t count.'),
    rgb && tip('Trust your eyes, not the screen.', 'Real lights look brighter and a little different. Connect the gizmo and tick <b>Show changes live</b> to see them as you work.'),
    !rgb && tip('See your changes on the real thing.', 'Connect the gizmo and tick <b>Show changes live</b>. It plays what you make as you make it.'),
    !rgb && tip('Match the picture to your gizmo.', belt ? 'Choose your top light color above the board. Your lights are one fixed color, so patterns set brightness and speed. If you built a kit, your small lights may be in different places.' : 'Choose your light color and board above the picture. Your lights are one fixed color, so patterns set brightness and speed.'),
    tip('Keep a copy of your favorites.', 'Click <b>Copy link</b> and send the link to yourself or a friend. It opens the pattern on any phone or computer.'),
    tip('Go easy on fast flashing.', 'It can trigger seizures in some people. If others will be near you, keep flashes to three a second or slower: at least 0.17 seconds on and 0.17 seconds off.'),
  ]);

  return `<details class="card guide" id="guide" open>
      <summary><h2>New here? Start here</h2></summary>
      <p>The Engineering Studio lets you invent your own light show for your ${g.name}. You don’t need to know any coding, and you don’t need a gizmo to try it.</p>
      <p><b>It works like a flip book.</b> Each page of a flip book is a still picture, and flipping through them makes it move. Here, each page is called a <b>step</b>. You choose which lights are on in each step, and the gizmo flips through them over and over.</p>
      <div class="flip" id="flip" aria-hidden="true"></div>
      <div class="row">
        <button class="btn quiet go" id="walk-start" type="button">Walk me through it</button>
        <span>Make your first pattern in about five minutes, one click at a time.</span>
      </div>
      <details><summary>Make your first pattern</summary>
        <ol id="walk">
          ${walk}
        </ol>
      </details>
      <details><summary>Put it on your gizmo</summary>
        <p>You’ll need a computer (Windows, Mac, Linux or Chromebook), the <b>Google Chrome</b> or <b>Microsoft Edge</b> browser, and ${g.cable}. Some cables only charge, so if it doesn’t work, try another. Phones and iPads can make patterns but can’t send them.</p>
        <ol>
          <li>${g.unplug}</li>
          <li>The first time, your gizmo may need a free update. Open the <a href="../updater/">firmware updater</a> and follow it, then come back here. Your gizmo needs version ${g.firmware} or newer.</li>
          <li>Scroll down to the <b>Put it on your gizmo</b> box and click <b>Connect</b>. A small window lists what’s plugged in. Pick your gizmo (often called USB Serial) and click Connect there too.</li>
          <li>You’ll see five places for your own patterns, numbered ${g.builtIn + 1} to ${g.builtIn + 5}. Click <b>Save</b> next to an empty one. The pattern starts playing on your gizmo.</li>
          <li>Wait two seconds. ${g.power}</li>
          <li>It’s yours to wear. Press the PATTERN button until you get past number ${g.builtIn}, and there it is.</li>
        </ol>
      </details>
      <details><summary>What the buttons do</summary>
        <dl>
          ${words}
        </dl>
      </details>
      <details><summary>Tips and tricks</summary>
        <ul>
          ${tips}
        </ul>
      </details>
      <details id="trouble"><summary>Something not working?</summary>
        <ul>
          <li><b>The Connect button is gray.</b> This browser can’t talk to the gizmo. Open this page in Google Chrome or Microsoft Edge on a computer.</li>
          <li><b>My gizmo isn’t in the list, or it won’t connect.</b> Try another USB cable, because some only charge. Plug straight into the computer, not a hub. Close any other page or program using the gizmo, such as Arduino IDE. Then unplug the gizmo, plug it back in and click Connect again.</li>
          <li><b>It says the gizmo needs newer firmware.</b> Run the free <a href="../updater/">firmware updater</a>, then come back. Your patterns here will still be here.</li>
          <li><b>I can’t find my pattern on the gizmo.</b> Making it here isn’t enough: connect the gizmo and click Save next to one of the five places. Then press PATTERN past number ${g.builtIn}.</li>
          <li><b>My patterns have gone from this page.</b> They’re kept in the browser you made them in, so look in the same browser on the same computer. Clearing the browser’s data erases them. If one is on your gizmo, connect it and click Open to get it back.</li>
          <li><b>Will a firmware update erase my patterns?</b> No. The ones saved on your gizmo stay there.</li>
          <li><b>Still stuck?</b> Email <a href="mailto:Charlie@ghostworkslab.com">Charlie@ghostworkslab.com</a>.</li>
        </ul>
      </details>
    </details>`;
}

export function withStudioGuide(html, key) {
  if (html.split('<!-- studio-guide -->').length !== 2) throw new Error('No studio guide marker for ' + key);
  return html.replace('<!-- studio-guide -->', () => studioGuide(key));
}
