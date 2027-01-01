// main.js: the website itself (themes, clock, site buttons and the split effect)
// Needs themes.js and sites.js to be loaded first.

// Shortcuts: $ finds an element by id, make creates one and adds it to the page
const $ = (id) => document.getElementById(id);
const make = (tag, text, parent) => {
  const e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
};

// THEMES: start with the saved theme, or follow the device setting
let current = 'dark';
try {
  current =
    localStorage.getItem('home-theme') ||
    (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
} catch {}

if (!['dark', 'light', ...Object.keys(looks)].includes(current)) current = 'light'; // a removed theme was saved

// Switches to a theme. chosen is true when the visitor picked it, so it is saved.
function apply(id, chosen) {
  const look = looks[id],
    root = document.documentElement;
  current = id;
  if (chosen) window.sfx?.('pop');
  root.classList.toggle('light', look ? look.light : id === 'light');
  for (const k of ['bg', 'fg', 'ac'])
    look ? root.style.setProperty('--' + k, look[k]) : root.style.removeProperty('--' + k);
  root.style.backgroundImage = look ? look.art() : '';
  $('theme').textContent = look ? look.icon : id === 'light' ? '☀️' : '🌙';
  if (chosen)
    try {
      localStorage.setItem('home-theme', id);
    } catch {}
}

// The list of all themes (hold or right-click the theme button)
function showMenu() {
  $('menu').replaceChildren();
  for (const [id, label] of [
    ['dark', '🌙 Dark'],
    ['light', '☀️ Light'],
    ...Object.entries(looks).map(([id, l]) => [id, `${l.icon} ${l.name}`]),
  ]) {
    const b = make('button', label, $('menu'));
    b.classList.toggle('on', id === current);
    b.onclick = () => {
      apply(id, true);
      showMenu();
      $('menu').querySelector('.on').focus();
    };
  }
  $('menu').hidden = false;
}

// ICONS: line drawings used on the buttons and cards
const icons = {
  chess: 'M7 21h11M8.5 21c0-4 5-5 5-9-1.500 1.500-3.500 2-5.500 2L6 15.500 3.500 13l3-5.500L10 5.500V3l3 2.500c4.500.8 6.500 4.500 6.500 8.500 0 3-1.500 4.500-1.500 7M10 9h.01',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  timer: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l3 2M9 2h6',
  game: 'M7 8h10a5 5 0 010 10l-3-2h-4l-3 2A5 5 0 017 8zM8 11v3M6.5 12.5h3M16 12h.01',
  book: 'M3 5h6a3 3 0 013 3v12a2 2 0 00-2-2H3zM21 5h-6a3 3 0 00-3 3v12a2 2 0 012-2h7z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};

// SITE CARDS: one card per website ("Coming soon" when it has no url)
function card(site, grid, n) {
  const a = make('a', '', grid);
  a.className = 'card';
  if (site.url) {
    a.href = site.url;
    a.target = '_blank'; // opens in a new tab, so the home page stays
    a.rel = 'noopener';
  } else a.classList.add('soon');
  a.style.setProperty('--c', site.color);
  a.style.setProperty('--d', n * 90 + 'ms');
  const cover = make('div', '', a);
  cover.className = 'cover';
  if (site.image) {
    const img = make('img', '', cover);
    img.src = site.image;
    img.alt = '';
  } else
    cover.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[site.icon] || icons.globe}"/></svg>`;
  make('b', site.name, a);
  make('span', site.about, a);
}

// Cards grouped by heading. Used only when there are fewer than two sites.
function list(query = '') {
  $('list').replaceChildren();
  const found = SITES.filter((s) =>
    `${s.name} ${s.about} ${s.group}`.toLowerCase().includes(query.toLowerCase()),
  );
  let n = 0;
  for (const group of new Set(found.map((s) => s.group))) {
    make('h2', group, $('list'));
    const grid = make('div', '', $('list'));
    grid.className = 'grid';
    for (const site of found.filter((s) => s.group === group)) {
      card(site, grid, n++);
    }
  }
  if (!found.length) make('p', 'No site matches that.', $('list'));
}
// The slash tears across the whole screen, then the tear and scratches heal

// SPLIT BUTTON EFFECT: a slash and a few scratches across the screen that heal
function tear(box) {
  const ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg');
  svg.id = 'tear';
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const r = box.getBoundingClientRect(),
    cx = r.left + r.width / 2,
    cy = r.top + r.height / 2;
  const reach = Math.hypot(innerWidth, innerHeight),
    len = Math.hypot(r.width, r.height);
  const ux = -r.width / len,
    uy = r.height / len; // direction: top right to bottom left
  const cut = (x, y, dx, dy, half, width, delay) => ({
    x,
    y,
    dx,
    dy,
    half,
    width,
    delay,
    el: svg.appendChild(document.createElementNS(ns, 'polygon')),
  });
  const cuts = [cut(cx, cy, ux, uy, reach, 16, 0)];
  for (let i = 0; i < 7; i++) {
    const angle = Math.atan2(uy, ux) + (Math.random() - 0.5) * 0.7,
      along = (Math.random() - 0.5) * len * 1.6,
      side = (i % 2 ? 1 : -1) * (40 + Math.random() * 170);
    cuts.push(
      cut(
        cx + ux * along - uy * side,
        cy + uy * along + ux * side,
        Math.cos(angle),
        Math.sin(angle),
        45 + Math.random() * 130,
        3 + Math.random() * 4,
        60 + i * 35,
      ),
    );
  }
  const start = performance.now();
  const step = (now) => {
    let alive = false;
    for (const c of cuts) {
      const t = now - start - c.delay,
        grow = Math.min(1, Math.max(0, t / 130));
      const heal = Math.min(1, Math.max(0, (t - 650) / 1100)),
        left = 1 - heal * heal;
      if (heal < 1) alive = true;
      const points = [],
        other = [];
      for (let k = 0; k <= 28; k++) {
        const p = k / 28,
          s = (-c.half + 2 * c.half * grow * p) * (1 - heal * 0.55);
        const jag = Math.sin(k * 12.9) * 5 * left,
          w = Math.sin(Math.PI * p) * c.width * left * (1 + 0.5 * Math.sin(k * 7.3));
        const x = c.x + c.dx * s - c.dy * jag,
          y = c.y + c.dy * s + c.dx * jag;
        points.push(`${x - c.dy * w},${y + c.dx * w}`);
        other.unshift(`${x + c.dy * w},${y - c.dx * w}`);
      }
      c.el.setAttribute('points', t > 0 && heal < 1 ? [...points, ...other].join(' ') : '');
    }
    if (alive) requestAnimationFrame(step);
    else svg.remove();
  };
  requestAnimationFrame(step);
}

// With exactly two sites they share one button, cut from top right to bottom left
function split() {
  $('list').replaceChildren();
  const grid = make('div', '', $('list'));
  grid.className = 'grid';
  const box = make('div', '', grid);
  box.id = 'split';
  const touch = matchMedia('(hover: none)').matches; // phones and tablets
  const joined = touch ? 'Tap to split' : 'Click to split';
  const tip = make('p', joined, $('list'));
  tip.id = 'tip';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isOpen = false,
    ready = false,
    frame = 0,
    progress = 0,
    byKey = false;
  const halves = SITES.slice(0, 2).map((site, i) => {
    const a = make('a', '', box);
    a.className = 'half ' + 'ab'[i];
    a.target = '_blank';
    a.rel = 'noopener';
    a.style.setProperty('--c', site.color);
    const d = make('div', '', a);
    d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[site.icon] || icons.globe}"/></svg>`;
    make('b', site.name, d);
    make('span', site.about, d);
    return a;
  });
  const slash = make('i', '', box);
  slash.id = 'slash';

  SITES.slice(2).forEach((site, i) => card(site, grid, i)); // side by side with the split button
  // Joined, it is one button with no links. The links exist only after the split has finished.
  function arm(on) {
    ready = on;
    box.classList.toggle('ready', on);
    halves.forEach((a, i) => (on ? a.setAttribute('href', SITES[i].url) : a.removeAttribute('href')));
    if (on) {
      box.removeAttribute('role');
      box.removeAttribute('tabindex');
      box.removeAttribute('aria-label');
    } else {
      box.setAttribute('role', 'button');
      box.tabIndex = 0;
      box.setAttribute('aria-label', 'Split to choose a website');
    }
  }
  box.addEventListener('click', (e) => {
    if (!ready) {
      e.preventDefault();
      toggle(true);
    }
  });
  box.addEventListener('keydown', (e) => {
    if (!ready && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      byKey = true;
      toggle(true);
    }
  });
  arm(false);
  // draws both halves; p: 0 joined, 1 apart. The edge ripples like liquid while moving.
  function draw(p, time) {
    const edge = (target) =>
      Array.from({ length: 41 }, (_, k) => {
        const t = k / 40,
          wave =
            Math.sin(Math.PI * p) *
            (0.055 * Math.sin(t * 11 + time / 70) + 0.025 * Math.sin(t * 27 - time / 45));
        return `${((1 - t) * (1 - p) + target * p + wave) * 100}% ${t * 100}%`;
      });
    halves[0].style.clipPath = `polygon(0 0,${edge(0.485)},0 100%)`;
    halves[1].style.clipPath = `polygon(${edge(0.515)},100% 100%,100% 0)`;
  }
  function toggle(on) {
    if (on === isOpen) return;
    isOpen = on;
    window.sfx?.(on ? 'slash' : 'join');
    arm(false);
    cancelAnimationFrame(frame);
    tip.textContent = on ? 'Splitting…' : joined;
    const from = progress,
      start = performance.now(),
      wait = on && !calm ? 340 : 0;
    if (wait) {
      box.classList.add('impact');
      tear(box);
    }
    const step = (now) => {
      const k = calm ? 1 : Math.min(1, Math.max(0, (now - start - wait) / 1000));
      if (k > 0) {
        box.classList.remove('impact');
        box.classList.toggle('open', isOpen);
      }
      const ease = 1 - Math.pow(1 - k, 3) * Math.cos(k * 7); // overshoots, then settles
      progress = from + ((on ? 1 : 0) - from) * (k === 1 ? 1 : ease);
      draw(progress, now);
      if (k < 1) frame = requestAnimationFrame(step);
      else if (isOpen) {
        arm(true);
        if (byKey) halves[0].focus();
        byKey = false;
        tip.textContent = touch
          ? 'Choose one. Tap outside to join them again.'
          : 'Choose one. Press Esc to join them again.';
      }
    };
    frame = requestAnimationFrame(step);
  }
  draw(0, 0);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('menu').hidden && !document.querySelector('#panel:not([hidden])'))
      toggle(false);
  });
  addEventListener('click', (e) => {
    if (!e.target.closest('#split, #theme, #menu')) toggle(false);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) toggle(false);
  }); // joined again after pressing Back
}

// GREETING AND CLOCK: updated every second
function tick() {
  const now = new Date(),
    hour = now.getHours();
  const part =
    hour < 5
      ? 'Good night'
      : hour < 12
        ? 'Good morning'
        : hour < 17
          ? 'Good afternoon'
          : hour < 21
            ? 'Good evening'
            : 'Good night';
  $('hello').textContent = part;
  $('clock').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// PAGE START: fill in the text and build the buttons
$('intro').textContent = `I'm ${PROFILE.name}. ${PROFILE.intro}`;
$('gh').href = PROFILE.github;
$('gh').target = '_blank';
$('gh').rel = 'noopener';
$('search').hidden = true; // search only applies to the card list
$('search').oninput = () => list($('search').value);
tick();
setInterval(tick, 1000);
SITES.length >= 2 ? split() : list();

// THEME BUTTON: click = dark or light, hold or right-click = all themes
let held = false,
  timer = 0;
$('theme').onpointerdown = (e) => {
  held = false;
  if (!e.button)
    timer = setTimeout(() => {
      held = true;
      showMenu();
    }, 450);
};
$('theme').onpointerup = $('theme').onpointerleave = $('theme').onpointercancel = () => clearTimeout(timer);
$('theme').oncontextmenu = (e) => {
  e.preventDefault();
  clearTimeout(timer);
  held = true;
  showMenu();
};
$('theme').onclick = (e) => {
  if (held && e.detail) {
    held = false;
    return;
  }
  if (!$('menu').hidden) $('menu').hidden = true;
  else apply(current === 'light' ? 'dark' : 'light', true);
};
addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#menu, #theme')) $('menu').hidden = true;
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('menu').hidden = true;
});
apply(current);
