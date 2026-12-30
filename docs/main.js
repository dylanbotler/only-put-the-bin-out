import { Lock, PINS, TOP } from './lock.js';
import * as S from './story.js';
import * as snd from './sound.js';

const $ = (id) => document.getElementById(id);
const body = document.body;
const less = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);

// ---------------------------------------------------------------- the words

const said = $('said');
let lines = [];
function draw() {
  said.replaceChildren(...lines.map((l, i) => {
    const p = document.createElement('p');
    if (i < lines.length - l.fresh) p.className = 'old';
    // R.'s notes are in her handwriting.
    const m = l.text.match(/^(.*note\. )“(.*)”$/);
    if (m) {
      const n = document.createElement('span');
      n.className = 'note';
      n.textContent = m[2];
      p.append(m[1], document.createElement('br'), n);
    } else p.textContent = l.text;
    return p;
  }));
}
function say(...texts) {
  const keep = texts.length > 1 ? 0 : 2;
  const before = keep ? lines.filter((l) => !texts.includes(l.text)).slice(-keep) : [];
  lines = [...before, ...texts.map((text) => ({ text }))];
  for (const l of lines) l.fresh = texts.length;
  draw();
}

function buttons(...list) {
  $('do').replaceChildren(...list.map(([text, go, quiet]) => {
    const b = document.createElement('button');
    b.textContent = text;
    if (quiet) b.className = 'quiet';
    b.addEventListener('click', go);
    return b;
  }));
}

let timers = [];
const later = (ms, f) => timers.push(setTimeout(f, ms));

// ---------------------------------------------------------------- the settings

let sound = false;
let caps = false;
function settings(s, c) {
  sound = s;
  caps = c;
  snd.turn(sound);
  if (sound && kettle === 'on') snd.kettleOn();
  $('snd').setAttribute('aria-pressed', sound);
  $('cap').setAttribute('aria-pressed', caps);
  if (!caps) $('heard').textContent = '';
}
$('snd').addEventListener('click', () => settings(!sound, caps));
$('cap').addEventListener('click', () => settings(sound, !caps));

// ---------------------------------------------------------------- the lock, drawn

const X = (i) => 230 + i * 70; // where each pin is
const STEP = 9;                // how far one step of lift is, in the drawing
const REST = 440;              // where the pins sit when nothing's pushing
const SHEAR = REST - 155;      // the line they all have to meet

let lock, best, overs, kettle, over, knelt, matSeen, bellTried, seen;

function hairpin() {
  const x = X(lock.pin);
  const y = REST + 8 - lock.lift * STEP;
  $('guess').setAttribute('d', `M172 ${REST + 14}H${x - 26}Q${x} ${REST + 14} ${x} ${y}`);
  const back = 40 + lock.pin * 22;
  $('tail').setAttribute('d', `M166 ${REST + 14 + lock.lift * 0.5}L${back} ${REST + 14 + lock.lift * 2.2}q-18 0 -18 -16t18 -16h34`);
}

let hush = 0;
let clicked = -1e9;
function hear(kind) {
  if (kind === 'none') return;
  snd.play(kind, lock.lift);
  if (!caps) return;
  // A quick push goes straight past the click: leave CLICK up long enough to read.
  if (kind === 'click') clicked = performance.now();
  if (kind === 'press' && performance.now() - clicked < 1000) return;
  const t = $('heard');
  t.textContent = S.written(kind, lock.lift);
  t.setAttribute('x', Math.min(480, Math.max(250, X(lock.pin))));
  t.setAttribute('y', 200);
  clearTimeout(hush);
  hush = setTimeout(() => (t.textContent = ''), 2600);
}

function push() {
  if (over) return;
  const kind = lock.up();
  hear(kind);
  hairpin();
  if (kind === 'over') {
    say(S.over[Math.min(overs, S.over.length - 1)]);
    overs += 1;
  }
  if (kind !== 'click') return;
  const n = lock.count;
  if (n === PINS) return open();
  if (n <= best) return;
  best = n;
  say(S.got[n]);
  if (n === 2) boil();
}
function ease() {
  lock.down();
  hairpin();
}
function along(pin) {
  if (over || !lock.slide(pin)) return;
  snd.play('slide');
  hairpin();
}

function boil() {
  kettle = 'on';
  if (sound) snd.kettleOn();
  later(9000, () => {
    if (over) return;
    kettle = 'off';
    snd.kettleOff();
    body.classList.add('up');
    say(S.kettleStops);
  });
}

// Press, slide along, push up. Let go and the pin comes down by itself.
const close = $('close');
let hold = null;
const nearest = (e) => {
  const r = close.getBoundingClientRect();
  return Math.round((((e.clientX - r.left) / r.width) * 600 - 230) / 70);
};
close.addEventListener('pointerdown', (e) => {
  if (over || e.button) return;
  close.setPointerCapture(e.pointerId);
  while (lock.lift) ease();
  along(nearest(e));
  hold = { id: e.pointerId, y: e.clientY };
});
close.addEventListener('pointermove', (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  const size = Math.max(9, (close.getBoundingClientRect().height / 640) * STEP);
  const want = Math.max(0, Math.min(TOP, Math.floor((hold.y - e.clientY) / size)));
  if (e.clientY > hold.y) hold.y = e.clientY;
  while (!over && lock.lift < want) push();
  while (lock.lift > want) ease();
  if (!lock.lift && want === 0) along(nearest(e));
});
const letGo = () => {
  hold = null;
  while (lock.lift) ease();
};
close.addEventListener('pointerup', letGo);
close.addEventListener('pointercancel', letGo);
close.addEventListener('keydown', (e) => {
  const act = {
    ArrowUp: push,
    ArrowDown: ease,
    ArrowLeft: () => { while (lock.lift) ease(); along(lock.pin - 1); },
    ArrowRight: () => { while (lock.lift) ease(); along(lock.pin + 1); },
  }[e.key];
  if (!act || over) return;
  e.preventDefault();
  act();
});

// ---------------------------------------------------------------- the step

const upNow = () => kettle === 'off';
const touch = {
  lock: kneel,
  bin: () => say(S.look.bin),
  cat: () => say(upNow() ? S.look.catAfter : S.look.cat),
  number: () => say(S.look.number),
  fan: () => say(upNow() ? S.look.fanAfter : S.look.fan),
  pot: () => say(S.look.pot),
  pot2: () => say(S.look.pot2),
  mat: () => { say(matSeen ? S.look.matAgain : S.look.mat); matSeen = true; },
  box: () => say(upNow() ? S.look.boxAfter : kettle ? S.look.boxKettle : S.look.box),
  bell: () => { if (upNow()) return ring(); say(bellTried ? S.look.bellAgain : S.look.bell); bellTried = true; },
};
for (const [id, go] of Object.entries(touch)) {
  const act = () => { if (!over && !body.classList.contains('waiting')) go(); };
  $(id).addEventListener('click', act);
  $(id).addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    act();
  });
}

function atDoor() {
  body.classList.remove('kneeling');
  $('how').textContent = '';
  buttons(['Kneel at the lock', kneel]);
}
function kneel() {
  body.classList.add('kneeling');
  if (knelt) say(S.kneelAgain);
  else say(...S.kneel);
  knelt = true;
  $('how').textContent = 'Press on the brass, slide along to a pin and push up slowly. Or use the arrow keys.';
  buttons(['Stand up', () => { say(S.stand); atDoor(); $('do').firstChild.focus({ preventScroll: true }); }, true]);
  hairpin();
  close.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the ends

function open() {
  over = 'picked';
  end(S.picked, 900);
}
function ring() {
  over = 'rung';
  snd.play('bell');
  end(S.rung, 1300);
}
function end(words, wait) {
  timers.forEach(clearTimeout);
  timers = [];
  snd.kettleOff();
  buttons();
  $('how').textContent = '';
  later(wait, () => {
    snd.play('door');
    $('heard').textContent = '';
    body.classList.remove('kneeling');
    body.classList.add('home', 'up');
    say(...words);
    later(2600, () => {
      const t = [...words.slice(-2), S.teapot];
      say(...t);
      buttons(['Try the spare key', tryKey]);
      $('do').firstChild.focus({ preventScroll: true });
    });
  });
}

// The key is cut from the same five numbers the lock was made from.
const el = (name, at) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in at) n.setAttribute(k, at[k]);
  return n;
};
const LEN = 380;
function cut(at) {
  // How high the top of the key is, this far along from its shoulder at 172.
  const pts = [[172, 13], ...lock.heights.flatMap((h, i) => [[X(i) - 13, h], [X(i) + 13, h]]), [172 + LEN, 0]];
  if (at >= 172 + LEN) return 0;
  if (at <= 172) return 13;
  const j = pts.findIndex((p) => p[0] >= at);
  const [a, b] = [pts[j - 1], pts[j]];
  return a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0]);
}
function works(shift) {
  const w = $('works');
  w.replaceChildren();
  w.append(el('rect', { x: 160, y: 110, width: 416, height: 396, fill: '#7a5a28' }));
  w.append(el('rect', { x: 160, y: SHEAR, width: 416, height: 221, fill: '#a57c36' }));
  w.append(el('rect', { x: 160, y: REST - 6, width: 416, height: 48, fill: '#2a1d10' }));
  for (let i = 0; i < PINS; i++) {
    const x = X(i);
    const lift = cut(x + shift) * STEP;
    const length = REST - lock.heights[i] * STEP - SHEAR;
    const top = REST - lift - length;
    w.append(el('rect', { x: x - 16, y: 134, width: 32, height: REST - 134, fill: '#2a1d10' }));
    let d = `M${x - 9} 134`;
    for (let k = 1; k <= 8; k++) d += `L${x + (k % 2 ? 9 : -9)} ${134 + ((top - 40 - 134) * k) / 8}`;
    w.append(el('path', { d, fill: 'none', stroke: '#cfd4e6', 'stroke-width': 3 }));
    w.append(el('rect', { x: x - 14, y: top - 40, width: 28, height: 39, rx: 3, fill: '#9fb4d8' }));
    w.append(el('path', { d: `M${x - 14} ${top + 1}h28v${length - 10}l-9 9h-10l-9 -9Z`, fill: lock.set[i] || over === 'picked' ? '#ffcf7d' : '#e58a5e' }));
  }
  w.append(el('path', { d: `M160 ${SHEAR}H576`, stroke: '#fff4dc', 'stroke-width': 2, 'stroke-dasharray': '7 6' }));
  const k = $('keyhead');
  let d = `M172 ${REST + 40}`;
  for (let x = 172; x <= 172 + LEN; x += 3) d += `L${x} ${REST - cut(x) * STEP}`;
  d += `L${172 + LEN} ${REST + 24}L${156 + LEN} ${REST + 40}Z`;
  k.replaceChildren(
    el('path', { d, fill: '#d5dae8', stroke: '#8a93ad', 'stroke-width': 2 }),
    el('path', { d: `M176 ${REST + 14}H${130 + LEN}`, stroke: '#a3abc2', 'stroke-width': 5 }),
    el('path', { d: `M172 300H150V286Q150 270 130 270H70Q20 270 20 385T70 500H130Q150 500 150 484V${REST + 44}H172Z`, fill: '#d5dae8', stroke: '#8a93ad', 'stroke-width': 2 }),
    el('circle', { cx: 62, cy: 385, r: 19, fill: '#1f6660' }),
  );
  k.setAttribute('transform', `translate(${-shift} 0)`);
}
function tryKey() {
  body.classList.add('kneeling', 'seen');
  close.setAttribute('role', 'img');
  close.setAttribute('aria-label', 'The lock with its side off, and the spare key in it, lifting all five pins to the same line');
  close.removeAttribute('tabindex');
  buttons();
  $('stage').scrollIntoView({ block: 'nearest' });
  const done = () => {
    works(0);
    say(S.keyLine(lock.count));
    later(3200, () => {
      say(S.keyLine(lock.count), ...S.last);
      buttons(['Put the bin out again', start]);
      $('do').firstChild.focus({ preventScroll: true });
    });
  };
  works(420);
  later(less.matches ? 900 : 1300, () => {
    snd.play('key');
    if (less.matches) return done();
    const t0 = performance.now();
    const go = (t) => {
      const u = Math.min(1, Math.max(0, (t - t0) / 1900));
      works(420 * (1 - u) ** 2);
      if (u < 1) requestAnimationFrame(go);
      else done();
    };
    requestAnimationFrame(go);
  });
}

// ---------------------------------------------------------------- the start

let first = true;
function start() {
  timers.forEach(clearTimeout);
  timers = [];
  const fixed = query.has('lock') && first;
  lock = new Lock(fixed ? Number(query.get('lock')) : Math.floor(Math.random() * 4294967296));
  best = overs = 0;
  kettle = over = null;
  knelt = matSeen = bellTried = false;
  body.className = 'waiting';
  close.setAttribute('role', 'application');
  close.setAttribute('aria-label', 'Inside the lock. Left and right choose one of five pins. Up pushes it, down lets it back.');
  close.setAttribute('tabindex', 0);
  $('keyhead').replaceChildren();
  hairpin();
  lines = [];
  say(...S.intro);
  const begin = () => {
    first = false;
    body.classList.remove('waiting');
    say(S.begin);
    atDoor();
    $('do').firstChild.focus({ preventScroll: true });
  };
  if (first) {
    buttons(
      ['With sound', () => { settings(true, false); begin(); }],
      ['With the sounds written down', () => { settings(false, true); begin(); }, true],
    );
    $('how').textContent = 'You pick this lock by listening. If you can’t listen, or can’t just now, it can all be written down.';
  } else begin();
}
$('dents').replaceChildren(...[0, 1, 2, 3, 4].map((i) => el('circle', { cx: X(i), cy: 476, r: 4 })));
start();
if (query.has('lock')) window.peek = () => lock;
