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

// The resume opens in a panel on the page: first my path, a little me walking from stop to stop and
// telling the story in a speech bubble; the resume itself is one switch (or swipe) away.
const cv = document.getElementById('cv');
{
  const STOPS = [
    { t: 'São Paulo', s: 'I was born and raised in beautiful São Paulo, Brazil.', art: `<g transform="translate(8 0)"><rect x="2" y="-46" width="12" height="46" fill="#7fb2d9"/><rect x="14" y="-34" width="9" height="34" fill="#a9c9e0"/><rect x="-60" y="-26" width="10" height="26" fill="#d6cfc2"/><rect x="-50" y="-20" width="8" height="20" fill="#e2dccf"/><path d="M-64 -4 Q-20 2 26 -4 L26 2 L-64 2Z" fill="#8fc3e6"/><path d="M-58 -12 Q-20 -18 18 -12" stroke="#b9b1a3" stroke-width="3" fill="none"/><g stroke="#c9c2b5" stroke-width=".7"><path d="M-20 -56 L-54 -11.6"/><path d="M-20 -53 L-46 -12.0"/><path d="M-20 -50 L-38 -12.3"/><path d="M-20 -47 L-30 -12.6"/><path d="M-20 -44 L14 -11.6"/><path d="M-20 -41 L6 -12.0"/><path d="M-20 -38 L-2 -12.3"/><path d="M-20 -35 L-10 -12.6"/></g><path d="M-27 -2 L-15 -64 M-13 -2 L-25 -64" stroke="#a39a8b" stroke-width="3.2" stroke-linecap="round"/></g>` },
    { t: 'Barnard & Columbia', s: 'Then I moved to New York to study computer science and film at Barnard College, Columbia University.', art: `<g transform="translate(-58 0)"><path d="M-22 -34 a22 13 0 0 1 44 0z" fill="#d9d6cf"/><rect x="-26" y="-34" width="52" height="5" fill="#cfcbc2"/>
              <path d="M-22 -29 v26 M-14 -29 v26 M-6 -29 v26 M2 -29 v26 M10 -29 v26 M18 -29 v26" stroke="#e5e2dc" stroke-width="5"/><path d="M-30 -3 h60 v3 h-60z" fill="#cfcbc2"/></g>
            <path d="M-34 0 V-50 M30 0 V-50" stroke="#1d1d1d" stroke-width="5"/>
            <path d="M-31 -50 C-26 -62 -12 -60 -6 -66 Q-2 -70 -2 -74 M27 -50 C22 -62 8 -60 2 -66 Q-2 -70 -2 -74" fill="none" stroke="#1d1d1d" stroke-width="2.2"/>
            <path d="M-31 -50 H27" stroke="#1d1d1d" stroke-width="3"/><path d="M-28 -47 H24" stroke="#c9a24a" stroke-width="3"/>
            <path d="M-8 -64 h12 v8 q-6 5 -12 0z" fill="#2f5aa8"/><circle cx="-2" cy="-60" r="2" fill="#fbf8f2"/>
            <path d="M-28 0 V-44 M-22 0 V-44 M-16 0 V-44 M18 0 V-44 M24 0 V-44" stroke="#1d1d1d" stroke-width="1.4"/>
            <path d="M-14 -10 h24 v10 h-24z" fill="#b5654a" opacity=".6"/>` },
    { t: 'Women Make Movies & Arts Ignite', s: 'During my time at school, I got to work with creative organizations like Women Make Movies and Arts Ignite.', art: `<g transform="translate(-34 0)"><circle cx="-18" cy="-24" r="22" fill="#2f3a33"/><circle cx="-18" cy="-24" r="4" fill="#fbf8f2"/><circle cx="-18" cy="-37" r="5" fill="#fbf8f2"/><circle cx="-18" cy="-11" r="5" fill="#fbf8f2"/>
            <circle cx="-31" cy="-24" r="5" fill="#fbf8f2"/><circle cx="-5" cy="-24" r="5" fill="#fbf8f2"/></g><g transform="translate(16 0)"><path d="M-30 0 L-18 -54 M-6 0 L-18 -54 M-18 -54 v54" stroke="#b08a5e" stroke-width="3"/><rect x="-36" y="-50" width="36" height="28" fill="#fbf8f2" stroke="#e5dccb" stroke-width="2"/>
            <circle cx="-26" cy="-38" r="5" fill="#e8c66e"/><path d="M-34 -26 q8 -10 16 -2 q6 -8 14 0" stroke="#c2603f" stroke-width="3" fill="none"/></g>` },
    { t: 'EY & Cohen & Steers', s: 'I’ve also had the opportunity to practice my technical skills. I worked as a tech consultant summer intern at EY and a software engineer intern at Cohen & Steers.', art: `<g transform="translate(-52 0) scale(.85)"><path d="M-38 -40 L6 -50 L6 -44z" fill="#ffe600"/><text x="-38" y="-6" style="font: 800 38px Arial, sans-serif; fill:#2e2e38; text-anchor:start; letter-spacing:-2px">EY</text></g><g transform="translate(10 0)"><path d="M-44 -30 L-18 -46 L8 -30Z" fill="#0b2d5b"/><rect x="-42" y="-30" width="48" height="4" fill="#0b2d5b"/><path d="M-37 -26 v20 M-27 -26 v20 M-17 -26 v20 M-7 -26 v20 M3 -26 v20" stroke="#0b2d5b" stroke-width="4"/><rect x="-44" y="-6" width="52" height="3" fill="#0b2d5b"/><rect x="-46" y="-3" width="56" height="3" fill="#0b2d5b"/><circle cx="-18" cy="-36" r="2.5" fill="#fbf8f2"/></g>` },
    { t: 'Design Tools Lab & Whitney Museum', s: 'And I was able to merge my creative and technical interests in two experiences:\n1. As a research assistant at the Design Tools Lab, where we developed a social journaling tool.\n2. As a software engineer at the Whitney Museum, working with other departments to build internal tools that make the museum run better.', link: ['Design Tools Lab', 'https://designtoolslab.org/'], art: `<g transform="translate(-62 0)"><rect x="-36" y="-38" width="42" height="34" rx="3" fill="#e8c66e"/><rect x="-32" y="-34" width="34" height="26" fill="#fbf8f2"/>
            <path d="M-27 -24 q7 -8 13 0 t12 0" stroke="#c2603f" stroke-width="2" fill="none"/></g><g transform="translate(6 0) scale(1.3)"><path d="M-26 -46 L-4 -42 L3 -24 V0 H-26Z" fill="#d9d6cf"/><path d="M-20 -45 V-24 M-14 -44 V-24 M-8 -43 V-24" stroke="#c4c0b7" stroke-width="1"/><rect x="-40" y="-52" width="15" height="52" fill="#ecE9e2"/><path d="M-30 -20 h3 M-30 -14 h3 M-30 -8 h3" stroke="#a9a59c" stroke-width="1.5"/><rect x="-36" y="-46" width="5" height="4" fill="#8fb8d8"/><rect x="-36" y="-41" width="5" height="4" fill="#e8c66e"/><rect x="-36" y="-36" width="5" height="4" fill="#e39b4f"/><rect x="-36" y="-31" width="5" height="4" fill="#d8694a"/><rect x="-36" y="-26" width="5" height="4" fill="#e8c66e"/><rect x="-36" y="-21" width="5" height="4" fill="#7fb069"/><rect x="-26" y="-24" width="29" height="8" fill="#f3d98a" stroke="#4a4f55" stroke-width="1.5"/><rect x="-42" y="-3" width="47" height="3" fill="#b9bcbf"/></g>` },
    { t: 'Phoebe', s: 'Now I’m a deployed engineer at Phoebe, an AI teammate for home care. I love talking with clients and hearing right away how my features help them.', art: `<image href="desk/phoebe.svg" x="-76" y="-26" width="83" height="16"/>` },
  ];
  const trip = cv.querySelector('.trip'), tsvg = trip.querySelector('svg'), trail = document.getElementById('trail');
  const me = document.getElementById('me'), hop = document.getElementById('hop'), bubble = trip.querySelector('.bubble');
  const say = document.getElementById('say'), tdots = document.getElementById('tdots');
  const tnext = document.getElementById('tnext'), tback = document.getElementById('tback');
  // a map that fits the screen: wide on a laptop, tall on a phone; each stop's [x, y]
  const MAPS = {
    wide: [900, 740, [[150, 170], [400, 230], [200, 420], [430, 610], [650, 500], [760, 180]]],
    tall: [400, 800, [[150, 130], [260, 200], [150, 270], [260, 340], [150, 410], [260, 480]]],
  };
  const narrow = matchMedia('(max-width: 640px)');
  let W, P, at, stop = 0, pos = 0, raf;
  // a smooth trail through every stop (Catmull-Rom), with the landmarks on the outer side of where I stand
  const draw = () => {
    const [w, h, xy] = MAPS[narrow.matches ? 'tall' : 'wide'];
    W = w; P = xy;
    tsvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    trail.setAttribute('d', P.slice(1).reduce((d, p2, i) => { const p0 = P[i - 1] || P[i], p1 = P[i], p3 = P[i + 2] || p2;
      return d + ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`; }, `M${P[0]}`));
    const TL = trail.getTotalLength();
    at = P.map(([x, y]) => { let best = 0, e = 1e9; for (let s = 0; s <= TL; s += 1) { const p = trail.getPointAtLength(s), q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < e) { e = q; best = s; } } return best; });
    document.getElementById('stops').innerHTML = STOPS.map((s, i) => `<g class="stop" data-i="${i}" transform="translate(${P[i][0] + (P[i][0] > W / 2 ? 100 : -44)} ${P[i][1] + 6})"><title>${s.t}</title><g>${s.art}</g></g>`).join('');
    pos = at[stop];
  };
  draw();
  narrow.onchange = () => { cancelAnimationFrame(raf); draw(); place(pos); arrive(); };
  tdots.innerHTML = STOPS.map(() => '<i></i>').join('');
  // the bubble rides beside my head, on the side away from the edge
  const place = (s, sway = 0) => {
    const p = trail.getPointAtLength(s);
    me.setAttribute('transform', `translate(${p.x} ${p.y}) scale(.95)`);
    hop.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(sway)) * 5}) rotate(${Math.sin(sway) * 5.6})`);
    const m = tsvg.getScreenCTM(), box = trip.getBoundingClientRect(); if (!m) return;
    const hx = m.a * p.x + m.e - box.left, hy = m.d * (p.y - 125) + m.f - box.top + trip.scrollTop, flip = p.x > W / 2;
    bubble.classList.toggle('flip', flip);
    bubble.style.transform = `translate(${flip ? hx - 46 - 290 : hx + 46}px, ${hy + 8}px)`;
  };
  const arrive = () => {
    const { s, link } = STOPS[stop];
    say.innerHTML = link ? s.replace(link[0], `<a href="${link[1]}" target="_blank" rel="noopener">${link[0]}</a>`) : s;
    [...tdots.children].forEach((d, i) => d.classList.toggle('on', i === stop));
    tback.disabled = stop === 0; tnext.disabled = stop === STOPS.length - 1;
  };
  // walk there: ease in and out, rock side to side, and type the words out on the way
  const walk = (i) => {
    if (i < 0 || i >= STOPS.length || i === stop) return;
    cancelAnimationFrame(raf);
    const from = pos, to = at[i], t0 = performance.now(), dur = 500 + Math.abs(to - from) * 2.6, line = STOPS[i].s;
    stop = i;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = k < .15 ? k * k / .3 : k > .85 ? 1 - (1 - k) ** 2 / .3 : (k - .075) / .85;
      pos = from + (to - from) * e; place(pos, k < 1 ? (pos - from) / 9 : 0);
      say.textContent = line.slice(0, Math.ceil(line.length * Math.min(1, k / .85)));
      if (k < 1) raf = requestAnimationFrame(step); else arrive(); };
    raf = requestAnimationFrame(step);
  };
  document.getElementById('stops').onclick = (e) => { const g = e.target.closest('.stop'); if (g) walk(+g.dataset.i); };
  tnext.onclick = () => walk(stop + 1); tback.onclick = () => walk(stop - 1);
  const tpath = document.getElementById('tpath'), tcv = document.getElementById('tcv');
  const showCv = (on) => { cv.classList.toggle('page', on); tcv.classList.toggle('on', on); tpath.classList.toggle('on', !on); };
  tpath.onclick = () => showCv(false); tcv.onclick = () => showCv(true);
  let sx = null; const cvview = cv.querySelector('.cvview');
  cvview.addEventListener('pointerdown', (e) => sx = e.clientX);
  cvview.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 60) showCv(e.clientX < sx); sx = null; });
  cv.addEventListener('keydown', (e) => !cv.classList.contains('page') && (e.key === 'ArrowRight' ? walk(stop + 1) : e.key === 'ArrowLeft' && walk(stop - 1)));
  addEventListener('resize', () => cv.open && place(pos));
  document.querySelectorAll('[data-cv]').forEach((a) => a.onclick = (e) => {
    e.preventDefault();
    showCv(false);
    cv.showModal();
    place(pos); arrive();
  });
  document.getElementById('cvx').onclick = () => cv.close();
  cv.onclick = (e) => { if (e.target === cv) cv.close(); };
}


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
