const W = 1440, H = 900;
const stage = document.getElementById('stage');
const cam = document.getElementById('cam');
const notepad = document.querySelector('.notepad');

// Camera framing for each view, in stage pixels. "pan" is the pull-back
// used when moving between two zoomed-in views.
const CAM = {
  desk: 'translate(0px, 0px) scale(1)',
  code: 'translate(-1008px, -606px) scale(2.4)',
  films: 'translate(0px, -166px) scale(2.2)',
  me: 'translate(-4020px, -382px) scale(4)',
  photos: 'translate(470px, -1477px) scale(2.6)',
  events: 'translate(387px, -1399px) scale(2.6)',
  shelf: 'translate(-809px, 177px) scale(2.1)',
  note: 'translate(-4830px, -3330px) scale(5)',
  pan: 'translate(-180px, 60px) scale(1.15)',
};
const FILMS = [
  ['Dear Friend Who Does Not Speak My Language', '8JKtavIiRMU'],
  ['The Commute', 'I88DR-4mf3c'],
  ['Scene in the Style of Katie Mitchell', 'eG36-9JJowU'],
  ['Goodbye, Scruffy', 'wYA8_FSWh24'],
  ['Location Study', 'dMYKNk1HY7Y'],
  ['Silly Exercise', 'U9X5X2EOGvc'],
  ['Doppelgänger Test', 'AvX17Sg43ig'],
];

// Marks for projects without a photo, in a 100×100 box (a = main color, b = accent).
const M = {
  petal: [0, 72, 144, 216, 288].map((r) => `<ellipse class="a" cx="50" cy="27" rx="13" ry="20" transform="rotate(${r} 50 50)"/>`).join('') + '<circle class="b" cx="50" cy="50" r="11"/>',
  clover: '<circle class="a" cx="37" cy="37" r="17"/><circle class="b" cx="63" cy="37" r="17"/><circle class="b" cx="37" cy="63" r="17"/><circle class="a" cx="63" cy="63" r="17"/>',
  wave: [8, 20, 38, 60, 28, 84, 44, 22, 56, 16, 6].map((h, k) => `<rect class="${k === 5 ? 'b' : 'a'}" x="${8 + k * 8}" y="${50 - h / 2}" width="5" height="${h}" rx="2.5"/>`).join(''),
};
// r = media width / height; v = a video file, loop = plays like a GIF; facts come from the resume.
const PROJECTS = [
  { n: 'Phoebe', c: '#f2d9a8', img: 'phoebe', r: 1.6, url: 'https://phoebe.work',
    d: 'The AI teammate that keeps home care agencies running 24/7: it answers calls and texts and fills open shifts in minutes. I build the product.',
    f: 'It fills 75% of open shifts in under 15 minutes and handles calls, texts and outreach 24/7.' },
  { n: 'Social Journaling', c: '#a8b8a0', m: 'clover', url: 'https://designtoolslab.org/',
    d: 'A collaborative journaling tool built on the tldraw canvas, from six months of design research at the Barnard Design Tools Lab. Paper forthcoming.',
    f: 'Six design principles came out of research and interviews, then a React prototype tested with users.' },
  { n: 'Sign Language ML', c: '#9bb0c1', img: 'sign', r: 1,
    d: 'A convolutional network that reads hand signs from live video, frame by frame.',
    f: 'It reaches over 90% test accuracy.' },
  { n: 'Laugh Meter', c: '#e8c872', m: 'wave', url: 'https://github.com/milatabach/laughing_metter',
    d: 'Upload a set and see when the audience laughed, and how hard: objective data for comedians on which jokes landed.',
    f: 'Librosa turns audio energy into laughter intensity, with results moment by moment.' },
  { n: 'How to Use a Camera', c: '#c97b5a', img: 'camera', r: 16 / 9, url: 'https://stacy-the-sassy.onrender.com/camera/back',
    d: 'A beginner-friendly course on aperture, ISO and shutter speed, with interactive lessons, quizzes and a guide named Stacey the Sassy.',
    f: 'Quizzes after every lesson, deployed live on Render.' },
  { n: 'Billboard 100', c: '#5a675f', img: 'billboard', r: 1.76, url: 'https://github.com/milatabach/BigDataBillboard',
    d: 'Seventy-six years of Hot 100 songs: who dominated, what the lyrics were about and how their mood tracked the economy.',
    f: 'Hot 100 charts from 1946 to 2022, with VADER lyric sentiment set against U.S. GDP.' },
  { n: 'Worldbuilder', c: '#6d8a6a', img: 'worldbuilder', v: 'worldbuilder', r: 2, url: 'https://worldbuilder.under-construction-forever.com/',
    d: 'A collaborative storytelling world made with Columbia MFA students. I led the UI team and built the WebGL “Mystic Voice”.',
    f: 'I led the UI with Columbia MFA students and built the Mystic Voice in WebGL.' },
  { n: 'Creative Embedded Systems', c: '#eab0a6', img: 'binary',
    d: 'Two projects I did for a class called Creative Embedded Systems.',
    parts: [
      { n: 'Binary Rush', img: 'binary', r: 0.81, d: 'A two-player race game on wireless controllers, with physical buttons and 3D-printed cases.' },
      { n: 'Fall…ing in Love', img: 'falling', v: 'falling', loop: true, r: 600 / 338, url: 'https://github.com/milatabach/coms3930-module1/tree/main',
        d: 'A generative love story on a tiny screen: two figures meet, made in Processing.' },
    ] },
];
const HASH = { code: '#work', films: '#films', me: '#me', photos: '#photos', events: '#events', shelf: '#shelf', note: '#note' };

let view = 'desk';
let timer;

function show(v) {
  view = v;
  document.body.dataset.view = v;
  cam.style.transform = CAM[v];
  if (v !== 'films') stopFilm();
  if (v !== 'me') about.classList.remove('open');
  clearTimeout(opening);
  Object.entries(albums).forEach(([k, a]) => {
    a.el.classList.toggle('active', k === v);
    if (k === v) opening = setTimeout(() => a.leaf || a.turn(1), 900);
    else a.turn(-a.leaf);
  });
  notepad.classList.toggle('active', v === 'note');
  if (v === 'note') setTimeout(() => notepad.message.focus({ preventScroll: true }), 1000);
  playVideos();
}

function go(v) {
  clearTimeout(timer);
  history.replaceState(null, '', HASH[v] || location.pathname);
  const zoomed = (x) => x !== 'desk' && x !== 'pan';
  if (zoomed(view) && zoomed(v) && view !== v) {
    show('pan');
    timer = setTimeout(() => show(v), 520);
  } else show(v);
}

// Films: a list on a sheet. A row plays its film in place, full width; another film or another view stops it.
const list = document.getElementById('film-list');
list.innerHTML = FILMS.map(([t], i) => `<div class="row"><button class="th" aria-label="Play ${t}"><img src="desk/films/f${i + 1}.jpg" alt=""><i>▶</i></button><h3>${t}</h3></div>`).join('');
const rows = [...list.children];
const stopFilm = () => { const p = list.querySelector('.playing'); if (p) { p.classList.remove('playing'); p.querySelector('iframe').remove(); } };
const pickFilm = (i) => rows.forEach((r, k) => r.classList.toggle('on', k === i));
rows.forEach((r, i) => r.onclick = () => {
  if (r.classList.contains('playing')) return;
  stopFilm(); pickFilm(i);
  r.classList.add('playing');
  r.querySelector('.th').insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube-nocookie.com/embed/${FILMS[i][1]}?autoplay=1&rel=0" title="${FILMS[i][0]}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`);
  r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}



const code = document.querySelector('section.code');
const pages = document.getElementById('pages');
const tabs = document.getElementById('tabs');
let tab = -1;

const mark = (p) => `<svg class="mk" viewBox="0 0 100 100" aria-hidden="true" style="--a:#2f3a33;--b:#fbf8f2">${M[p.m]}</svg>`;

// Each media box keeps the file's own shape, within w×h (or its natural width).
function media(p, w = 620, h = 420) {
  if (p.m) return `<div class="media art" style="width:380px;height:380px;background:${p.c}">${mark(p)}</div>`;
  w = Math.min(p.max || w, h * p.r);
  const box = `class="media" style="width:${w}px;height:${w / p.r}px"`;
  if (p.v) return `<div ${box}><video src="desk/work/${p.v}.mp4" poster="desk/work/${p.img}.jpg" muted playsinline loop preload="none"${p.loop ? '' : ' controls'}></video></div>`;
  return `<button ${box} data-zoom="desk/work/${p.img}.jpg" aria-label="Enlarge"><img src="desk/work/${p.img}.jpg" alt="${p.n}"></button>`;
}

// Tabs and pages: one per project. Swiping (or a tab click, or ← →) scrolls
// the page strip; whichever page is in view sets the active tab and address.
tabs.append(...PROJECTS.map((p, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<i style="background:${p.c}"></i><span>${p.n}</span>`;
  b.onclick = () => toTab(i);
  return b;
}));
const link = (url) => url ? `<a class="go" href="${url}" target="_blank" rel="noopener">${url.includes('github.com') ? 'GitHub' : new URL(url).hostname.replace('www.', '')}&nbsp;↗</a>` : '';
// A project made of several pieces gets one row per piece, each with its own title and description.
pages.innerHTML = PROJECTS.map((p) => p.parts
  ? `<article class="set"><p class="kicker">${p.d}</p>${p.parts.map((q) => `<div class="row">${media(q, 420, 220)}
    <div class="copy"><h3>${q.n}</h3><p class="desc">${q.d}</p>${link(q.url)}</div></div>`).join('')}</article>`
  : `<article>${media(p)}
  <div class="copy"><h3>${p.n}</h3><p class="desc">${p.d}</p>
  <p class="desc">${p.f}</p>${link(p.url)}</div></article>`).join('');

// ▦ shows every tab at once.
document.getElementById('grid').innerHTML = PROJECTS.map((p, i) => `<button data-tab="${i}">
  <span class="th" style="background:${p.c}">${p.img ? `<img src="desk/work/${p.img}.jpg" alt="">` : mark(p)}</span>${p.n}</button>`).join('');

function toTab(i, instant) {
  i = Math.max(0, Math.min(PROJECTS.length - 1, i));
  pages.scrollTo({ left: i * pages.clientWidth, behavior: instant ? 'instant' : 'smooth' });
}

function setTab(i) {
  if (i === tab) return;
  tab = i;
  [...tabs.children].forEach((b, j) => b.setAttribute('aria-current', i === j));
  [...pages.children].forEach((a, j) => a.classList.toggle('on', i === j));
  playVideos();
}

// Only the video on the page in view plays, and only while Work is open.
function playVideos() {
  pages.querySelectorAll('video').forEach((v) => {
    if (view === 'code' && v.closest('article') === pages.children[tab]) v.play().catch(() => {});
    else v.pause();
  });
}

pages.addEventListener('scroll', () => setTab(Math.round(pages.scrollLeft / pages.clientWidth)));
document.getElementById('all').onclick = () => code.classList.toggle('over');
code.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab], [data-zoom], #zoom');
  if (!t) return;
  const zoom = document.getElementById('zoom');
  if (t.dataset.tab) { toTab(+t.dataset.tab, true); code.classList.remove('over'); }
  else if (t.dataset.zoom) { zoom.firstChild.src = t.dataset.zoom; zoom.classList.add('on'); }
  else zoom.classList.remove('on');
});
setTab(0);

// On the desk, the browser in the monitor slides through the projects on its own.
setInterval(() => { if (view === 'desk') toTab((tab + 1) % PROJECTS.length); }, 9000);

// In a view, a click outside what you zoomed into goes back to the desk.
const FOCUS = { code: '.monitor', films: '.sheet', me: '.about .sheet, .about .pol', photos: '.album.active', events: '.album.active', shelf: '.books, .postit', note: '.notepad' };
document.addEventListener('click', (e) => {
  if (view === 'desk' || view === 'pan' || e.target.closest(`${FOCUS[view]}, dialog`)) return;
  go('desk');
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-go], [data-film]');
  if (!el || el.dataset.go === view || e.target.closest('[data-cv]')) return;
  e.preventDefault();
  if (el.dataset.film) { stopFilm(); pickFilm(+el.dataset.film); }
  go(el.dataset.go || 'films');
});
// About: the polaroid turns like a page to show the one underneath.
const about = document.querySelector('.about');
document.getElementById('pol').onclick = () => view === 'me' && about.classList.add('open');
document.getElementById('flip').onclick = () => about.classList.remove('open');

document.addEventListener('keydown', (e) => {
  if (cv.open || game.open) return;
  if (albums[view] && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return albums[view].turn(e.key === 'ArrowRight' ? 1 : -1);
  const zoom = document.getElementById('zoom');
  if (e.key === 'Escape' && zoom.classList.contains('on')) zoom.classList.remove('on');
  else if (e.key === 'Escape' && code.classList.contains('over')) code.classList.remove('over');
  else if (e.key === 'Escape' && about.classList.contains('open')) about.classList.remove('open');
  else if (e.key === 'Escape') go('desk');
  else if (view === 'code' && e.key === 'ArrowRight') toTab(tab + 1);
  else if (view === 'code' && e.key === 'ArrowLeft') toTab(tab - 1);
});

addEventListener('resize', fit);
fit();

// Favorite books and films on the shelf. Titles to come; a spine shows its title when it has one.
const FAVORITES = [
  ['book', 'A Cabeça do Santo'], ['film', 'Hamnet'], ['book', 'Her Body and Other Parties'], ['film', 'Real Women Have Curves'],
  ['film', 'Poor Things'], ['book', ''], ['film', 'The Lobster'], ['film', 'Aquarius'], ['film', 'Lovers on the Bridge'],
].map(([k, t]) => ({ k, t }));
const HUES = ['#a8b8a0', '#e8c872', '#c97b5a', '#9cb3c9', '#e3d5c0', '#d99c7a', '#6d8a6a', '#eab0a6'];
document.getElementById('spines').innerHTML = FAVORITES.map(({ k, t }, i) => k === 'film'
  ? `<div class="book film" style="width:${t.length > 14 ? 24 : 17}px;height:130px;--band:${HUES[(i + 3) % HUES.length]}"><span>${t}</span></div>`
  : `<div class="book" style="width:${t ? (t.length > 18 ? 30 : 24) : 18 + (i * 7) % 12}px;height:${t ? 134 : 100 + (i * 13) % 32}px;background:${HUES[i % HUES.length]}"><span>${t}</span></div>`).join('');

// Favorite Tiny Desk concerts, as a stack of cassettes; each one opens its concert on YouTube.
const TINY_DESKS = [
  ['Mac Miller', 'QrR_gm6RqCo'], ['Olivia Dean', '5-UCY71UzSM'], ['Doechii', '-91vymvIH0c'],
  ['Mac Ayres', 'KFb_rXmh4hA'], ['Isaiah Rashad', 'kVzaq0RRYPQ'],
];
document.getElementById('tapes').innerHTML = TINY_DESKS.map(([t, id], i) => `<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" title="${t} · Tiny Desk" style="--c:${HUES[(i * 3 + 2) % HUES.length]}"><span>${t}</span></a>`).join('');

// The resume opens in a panel on the page, with a download button.
const cv = document.getElementById('cv');
document.querySelectorAll('[data-cv]').forEach((a) => a.onclick = (e) => {
  e.preventDefault();
  cv.showModal();
});
document.getElementById('cvx').onclick = () => cv.close();
cv.onclick = (e) => e.target === cv && cv.close();


// Photo albums: the cover, then one big photo per page, or upright photos side by side (a list).
// Each leaf holds two pages, front and back; performance comes first, then art.
const ALBUMS = {
  photos: [
    { p: 's1' }, { p: 's2' }, { p: 's3' }, { p: 's4' }, { p: 's5' },
    { p: ['s6'] }, { p: 's7' }, { p: 's8' }, { p: 's9' }, { p: 's10' },
    { p: 'c1' }, { p: 'c2' }, { p: 'c3' }, { p: 'c4' }, { p: 'c5' },
    { p: 'g1' }, { p: 'g2' },
    { p: 'm1' }, { p: 'm2' }, { p: ['m3', 'm4'] },
    { p: 'u1' }, { p: 'u2' }, { p: 'u3' }, { p: 'u4' },
  ],
  events: [
    { p: 'e7' }, { p: 'e8' }, { p: 'e9' }, { p: 'e10' },
    { p: 'e3' }, { p: 'e4' }, { p: 'e5' }, { p: 'e6' }, { p: 'e1' }, { p: 'e2' },
  ],
};
const page = (q) => `<div class="pg"><div class="pics">${
  [].concat(q.p).map((name) => `<img src="desk/album/${name}.jpg" alt="" loading="lazy"${Array.isArray(q.p) ? ' class="v"' : ''}>`).join('')}</div></div>`;

function makeAlbum(el, pages) {
  const faces = pages.map(page);
  if (faces.length % 2) faces.push('<div class="pg"></div>');
  const leavesEl = el.querySelector('.leaves');
  leavesEl.innerHTML = [`<div class="leaf"><div class="cover"><span>${el.dataset.label}</span></div><div class="verso">${faces[0]}</div></div>`,
    ...Array.from({ length: faces.length / 2 - 1 }, (_, i) => `<div class="leaf"><div>${faces[2 * i + 1]}</div><div class="verso">${faces[2 * i + 2]}</div></div>`),
    `<div class="leaf"><div>${faces[faces.length - 1]}</div><div class="verso"></div></div>`].join('');
  const leaves = [...leavesEl.children];
  const album = {
    el,
    leaf: 0,
    turn(d) {
      album.leaf = Math.max(0, Math.min(leaves.length - 1, album.leaf + d));
      el.classList.toggle('open', album.leaf > 0);
      leaves.forEach((l, i) => {
        l.classList.toggle('turned', i < album.leaf);
        l.style.zIndex = i < album.leaf ? i : leaves.length - i;
      });
    },
  };
  // In its view: the right page turns forward, the left page back.
  el.addEventListener('click', (e) => {
    if (!el.classList.contains('active')) return;
    const l = e.target.closest('.leaf');
    if (l) album.turn(l.classList.contains('turned') ? -1 : 1);
  });
  album.turn(0);
  return album;
}
const albums = Object.fromEntries(Object.entries(ALBUMS).map(([k, pages]) => [k, makeAlbum(document.querySelector(`[data-album="${k}"]`), pages)]));
let opening;
let wheelAt = 0;
addEventListener('wheel', (e) => {
  if (!albums[view] || Date.now() - wheelAt < 700 || Math.abs(e.deltaY) < 8) return;
  wheelAt = Date.now();
  albums[view].turn(e.deltaY > 0 ? 1 : -1);
}, { passive: true });

show(Object.keys(HASH).find((k) => HASH[k] === location.hash) || 'desk');

// Duck snake: click the duck. She swims around the pond eating pão de queijo; each one adds a duckling behind her.
const game = document.getElementById('duckgame');
const ctx = game.querySelector('canvas').getContext('2d');
const N = 20, S = 20;
let snake, dir, next, food, loop, over;
const say = (t) => game.querySelector('p').textContent = t;
const kids = () => `${snake.length - 1} duckling${snake.length === 2 ? '' : 's'}`;
function place() {
  do food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
  while (snake.some((p) => p.x === food.x && p.y === food.y));
}
function draw() {
  ctx.fillStyle = '#cfe3ee'; ctx.fillRect(0, 0, 400, 400);
  const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * S + S / 2, y * S + S / 2, r, 0, 7); ctx.fill(); };
  dot(food.x, food.y, 7, '#e2ad55');
  snake.slice(1).forEach((p) => dot(p.x, p.y, 6, '#f2cf55'));
  const h = snake[0];
  ctx.fillStyle = '#e58a4e'; ctx.fillRect(h.x * S + S / 2 + dir.x * 7 - 3, h.y * S + S / 2 + dir.y * 7 - 3, 6, 6);
  dot(h.x, h.y, 9, '#f2cf55');
  dot(h.x + dir.x * .15 - dir.y * .15, h.y + dir.y * .15 + dir.x * .15, 1.6, '#2f3a33');
}
function step() {
  dir = next;
  const h = { x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N };
  if (snake.some((p) => p.x === h.x && p.y === h.y)) {
    clearInterval(loop); over = true;
    return say(`Quack! ${kids()}. Space or tap to swim again.`);
  }
  snake.unshift(h);
  if (h.x === food.x && h.y === food.y) place(); else snake.pop();
  say(kids());
  draw();
}
function start() {
  snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }]; dir = next = { x: 1, y: 0 }; over = false;
  place(); draw(); say('1 duckling · arrows or swipe to steer');
  clearInterval(loop); loop = setInterval(step, 130);
}
const steer = (x, y) => { if (x !== -dir.x || y !== -dir.y) next = { x, y }; };
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
document.addEventListener('keydown', (e) => {
  if (!game.open) return;
  if (KEYS[e.key]) { e.preventDefault(); steer(...KEYS[e.key]); }
  if (e.key === ' ' && over) { e.preventDefault(); start(); }
});
let touch;
game.querySelector('canvas').addEventListener('pointerdown', (e) => touch = [e.clientX, e.clientY]);
game.querySelector('canvas').addEventListener('pointerup', (e) => {
  const dx = e.clientX - touch[0], dy = e.clientY - touch[1];
  if (over) return start();
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) Math.abs(dx) > Math.abs(dy) ? steer(Math.sign(dx), 0) : steer(0, Math.sign(dy));
});
const duck = document.querySelector('.duck');
const openGame = (e) => { e.stopPropagation(); game.showModal(); start(); };
duck.addEventListener('click', openGame);
duck.addEventListener('keydown', (e) => e.key === 'Enter' && openGame(e));
game.querySelector('.gx').onclick = () => game.close();
game.addEventListener('close', () => clearInterval(loop));

// Note pad: the pen sends the note to Mila's inbox through FormSubmit, then the note peels off the pad.
notepad.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (notepad.classList.contains('sending') || !notepad.message.value.trim()) return notepad.message.focus();
  const status = notepad.querySelector('.status');
  notepad.classList.add('sending'); status.textContent = 'Sending…';
  try {
    const r = await fetch('https://formsubmit.co/ajax/milatabach@gmail.com', {
      method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ message: notepad.message.value, name: notepad.name.value, email: notepad.email.value, _honey: notepad._honey.value, _subject: 'A note from your tiny desk', _template: 'box', _captcha: 'false' }),
    });
    if (!r.ok) throw new Error(r.status);
    notepad.classList.add('sent'); status.textContent = '';
    setTimeout(() => { notepad.reset(); notepad.classList.remove('sent'); status.textContent = 'Sent. Thank you!'; }, 1100);
  } catch { status.textContent = "Couldn't send. Try again?"; }
  notepad.classList.remove('sending');
});
