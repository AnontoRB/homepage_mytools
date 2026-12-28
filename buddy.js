// A cat that follows the mouse, and its settings (top right)
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const defaults = { on: !calm, color: '#f2a65a', coat: 'stripes', size: 22, speed: 260, trail: true, react: true, sleep: true, sound: true, volume: 50 };
  let o = { ...defaults };
  try { Object.assign(o, JSON.parse(localStorage.getItem('home-cat'))); } catch {}
  const save = () => { try { localStorage.setItem('home-cat', JSON.stringify(o)); } catch {} };
  const add = html => { document.body.insertAdjacentHTML('beforeend', html); return document.body.lastElementChild; };

  // sounds are made in the browser, so there are no audio files to upload
  let audio;
  function tone(from, to, length, type = 'sine', wait = 0, loud = 1) {
    const at = audio.currentTime + wait, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(from, at); osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, o.volume / 100 * .3 * loud), at + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + length);
  }
  const SOUNDS = {
    tap: () => tone(220, 70, .12, 'triangle'),
    meow: () => { tone(520, 900, .18, 'triangle', .08, .7); tone(900, 480, .3, 'triangle', .26, .7); },
    purr: () => { for (let i = 0; i < 14; i++) tone(70, 55, .06, 'sawtooth', i * .07, .35); },
    pop: () => tone(420, 780, .09),
    slash: () => { tone(1800, 120, .28, 'sawtooth', 0, .6); tone(140, 45, .3, 'square', .28, .5); },
    join: () => tone(300, 600, .25, 'sine', 0, .7)
  };
  // browsers only allow sound after a click or a key press
  const wake = () => { try { audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch {} };
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, wake, true);
  window.sfx = name => { if (o.sound && audio) SOUNDS[name](); };

  add(`<style>
    #gear { position:fixed; top:12px; right:68px; z-index:3; }
    #panel { position:fixed; top:60px; right:12px; z-index:4; width:min(290px,calc(100% - 24px)); max-height:80vh; overflow:auto; padding:12px 16px; text-align:left; background:var(--bg); border:1px solid color-mix(in srgb,var(--fg) 20%,transparent); border-radius:12px; }
    #panel label { display:flex; justify-content:space-between; align-items:center; gap:10px; margin:12px 0; }
    #panel input[type=range] { width:140px; accent-color:var(--ac); }
  </style>`);
  const gear = add('<button id="gear" aria-label="Cat settings" aria-expanded="false" aria-controls="panel">🐈</button>');
  const panel = add(`<div id="panel" hidden>
    <label>Show the cat <input type="checkbox" data-k="on"></label>
    <label>Fur color <input type="color" data-k="color"></label>
    <label>Coat <select data-k="coat"><option value="plain">Plain</option><option value="stripes">Stripes</option><option value="patches">Patches</option><option value="socks">White socks</option></select></label>
    <label>Size <input type="range" data-k="size" min="14" max="40"></label>
    <label>Speed <input type="range" data-k="speed" min="120" max="600"></label>
    <label>Paw prints <input type="checkbox" data-k="trail"></label>
    <label>Tap where I click <input type="checkbox" data-k="react"></label>
    <label>Nap when bored <input type="checkbox" data-k="sleep"></label>
    <label>Sounds <input type="checkbox" data-k="sound"></label>
    <label>Volume <input type="range" data-k="volume" min="0" max="100"></label>
    <button id="reset">Reset cat</button></div>`);
  const fill = () => panel.querySelectorAll('[data-k]').forEach(i => i.type === 'checkbox' ? i.checked = o[i.dataset.k] : i.value = o[i.dataset.k]);
  panel.oninput = e => { const i = e.target, k = i.dataset.k; if (!k) return; o[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; save(); };
  panel.querySelector('#reset').onclick = () => { o = { ...defaults }; save(); fill(); };
  const show = open => { panel.hidden = !open; gear.setAttribute('aria-expanded', open); };
  gear.onclick = () => { fill(); show(panel.hidden); };
  addEventListener('pointerdown', e => { if (!e.target.closest('#panel, #gear')) show(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { show(false); gear.focus(); } });
  // using the settings must not join the split button again
  for (const el of [gear, panel]) el.addEventListener('click', e => e.stopPropagation());

  const canvas = add('<canvas aria-hidden="true" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6"></canvas>');
  const g = canvas.getContext('2d');
  if (!g) return;
  const resize = () => { const k = devicePixelRatio || 1; canvas.width = innerWidth * k; canvas.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); };
  addEventListener('resize', resize); resize();

  const mouse = { x: 0, y: 0 }, me = { x: 0, y: 0 };
  let seen = false, face = 1, state = 'sit', tap = null, rest = 0, phase = 0, fast = 0, bits = [], stepped = 0;
  let last = performance.now(), moved = last;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const now = performance.now(), d = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y);
    if (!seen) { me.x = e.clientX - 90; me.y = e.clientY + 40; seen = true; }
    else if (d / Math.max(8, now - moved) > 1.4) fast = .6; // a quick flick makes it run
    mouse.x = e.clientX; mouse.y = e.clientY; moved = now; rest = 0;
  });
  addEventListener('pointerdown', e => {
    if (!o.on || !o.react || !seen || e.pointerType === 'touch' || e.button || e.target.closest('#panel, #gear')) return;
    tap = { x: e.clientX, y: e.clientY, t: 0, hit: false }; rest = 0;
  });

  const oval = (x, y, rx, ry, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill(); };
  const path = (p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
  const leg = (hx, hy, px, py, c) => { path([hx, hy, (hx + px) / 2 + 2, (hy + py) / 2, px, py - 2], 7, c); oval(px + 1, py - 2, 5, 3.5, o.coat === 'socks' ? '#fff' : c); };
  const ear = (x, y, s) => { g.fillStyle = o.color; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + s * 4, y - 14); g.lineTo(x + 7, y); g.fill(); g.fillStyle = '#ff9fb5'; g.beginPath(); g.moveTo(x - 3, y - 1); g.lineTo(x + s * 3, y - 9); g.lineTo(x + 3, y - 1); g.fill(); };
  const marks = (x, y) => {
    if (o.coat === 'stripes') for (const i of [-8, 0, 8]) path([x + i, y - 11, x + i + 3, y - 7, x + i + 1, y - 2], 3, 'rgba(0,0,0,.25)');
    if (o.coat === 'patches') { oval(x - 7, y - 4, 7, 5, 'rgba(60,35,25,.6)'); oval(x + 8, y + 2, 5, 4, '#fff'); }
  };
  function head(x, y, shut) {
    ear(x - 8, y - 8, -1); ear(x + 8, y - 8, 1); oval(x, y, 15, 13, o.color);
    if (o.coat === 'stripes') for (const i of [-4, 0, 4]) path([x + i, y - 12, x + i, y - 10, x + i, y - 7], 2, 'rgba(0,0,0,.25)');
    oval(x + 3, y + 6, 8, 5, 'rgba(255,255,255,.75)');
    for (const s of [-1, 1]) {
      const ex = x + 3 + s * 6;
      if (shut) path([ex - 3, y - 2, ex, y + 1, ex + 3, y - 2], 1.5, '#2b1a14');
      else { oval(ex, y - 2, 2.3, 3, '#2b1a14'); oval(ex + .8, y - 3, .8, .9, '#fff'); }
      for (const k of [0, 3]) path([x + 3 + s * 7, y + 5 + k, x + 3 + s * 12, y + 4 + k, x + 3 + s * 18, y + 3 + k * 2], .7, 'rgba(90,70,60,.8)');
    }
    oval(x + 3, y + 3, 2, 1.5, '#e8657f');
  }

  // feet stand on y = 0 and the cat faces right
  function draw(t) {
    const c = o.color, run = state === 'run', sway = Math.sin(t * (run ? 14 : 3)) * 5;
    const shade = () => { g.save(); g.filter = 'brightness(.8)'; };
    if (state === 'sleep') {
      const b = Math.sin(t * 2);
      oval(-4, -12 - b * .5, 24, 13 + b * .5, c); marks(-8, -12); head(14, -12, true);
      path([-26, -8, -20, 5, 8, -2], 7, c);
      return;
    }
    if (state === 'walk' || run) {
      const stride = run ? 13 : 7, bob = Math.abs(Math.sin(phase)) * (run ? 4 : 1.5);
      const step = (hx, off, col) => leg(hx, -18 - bob, hx + Math.sin(phase + off) * stride, -Math.max(0, Math.cos(phase + off)) * (run ? 10 : 5), col);
      path([-20, -24 - bob, -36, run ? -24 + sway : -30, run ? -44 : -34 + sway, run ? -30 : -48], 7, c);
      shade(); step(-14, run ? .5 : Math.PI, c); step(12, run ? Math.PI + .5 : 0, c); g.restore();
      oval(-1, -23 - bob, 23, 12, c); marks(-3, -23 - bob);
      step(-10, 0, c); step(16, run ? Math.PI : Math.PI, c);
      head(21, -34 - bob, false);
      return;
    }
    // sitting, also used while tapping
    path([-14, -5, -36, 2, -30 + sway, -20], 7, c);
    shade(); leg(7, -20, 9, 0, c); g.restore();
    oval(0, -20, 14, 20, c, .5); marks(-2, -22); oval(-9, -10, 12, 10, c);
    leg(-6, -6, 0, 0, c);
    let px = 16, py = 0;
    if (tap && state === 'tap') {
      const k = tap.t;
      if (k < .25) { const u = k / .25; px = 16 + 12 * u; py = -36 * u; }
      else if (k < .33) { const u = (k - .25) / .08; px = 28 + 2 * u; py = -36 * (1 - u); }
      else px = 30;
    }
    head(9, -40, tap && tap.hit);
    leg(9, -22, px, py, c);
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000, s = o.size / 22; last = now;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (o.on && seen) {
      // stand beside the pointer, or where the paw will land on the clicked spot
      const aim = tap || mouse, off = tap ? 30 : 46;
      if (Math.abs(aim.x - me.x) > 12 * s && !(tap && tap.t)) face = Math.sign(aim.x - me.x);
      const dx = aim.x - face * off * s - me.x, dy = aim.y + (tap ? 0 : 14 * s) - me.y, far = Math.hypot(dx, dy);
      fast = Math.max(0, fast - dt);
      const moving = !(tap && tap.t) && far > (state === 'walk' || state === 'run' ? 2 : 10);
      if (moving) {
        const run = far > 220 || (fast > 0 && far > 40) || (tap && far > 90);
        const step = Math.min(far, (run ? o.speed * 2.2 : Math.min(o.speed * .7, far * 5 + 30)) * dt);
        me.x += dx / far * step; me.y += dy / far * step;
        phase += step / s / (run ? 14 : 7); state = run ? 'run' : 'walk'; rest = 0;
        if (o.trail && (stepped += step) > 26 * s) { stepped = 0; bits.push({ x: me.x, y: me.y, age: 0, life: 1.2 }); }
      } else if (tap) {
        state = 'tap'; tap.t += dt;
        if (!tap.hit && tap.t >= .33) { tap.hit = true; sfx('tap'); if (Math.random() < .35) sfx('meow'); bits.push({ ring: true, x: tap.x, y: tap.y, age: 0, life: .45 }); }
        if (tap.t > .7) { tap = null; state = 'sit'; }
      } else {
        rest += dt; const was = state; state = o.sleep && rest > 9 ? 'sleep' : 'sit';
        if (state === 'sleep' && was !== 'sleep') sfx('purr');
        if (state === 'sleep' && Math.random() < dt) bits.push({ z: true, x: me.x + face * 20 * s, y: me.y - 30 * s, age: 0, life: 1.6 });
      }
    }
    bits = bits.filter(b => (b.age += dt) < b.life);
    for (const b of bits) {
      const k = b.age / b.life;
      g.globalAlpha = (1 - k) * (b.ring || b.z ? 1 : .35);
      if (b.ring) { g.strokeStyle = o.color; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, 4 + 20 * k, 0, 7); g.stroke(); }
      else if (b.z) { g.font = `bold ${14 * s}px system-ui`; g.fillStyle = '#8fb8ff'; g.fillText('z', b.x + k * 20, b.y - k * 30); }
      else { oval(b.x, b.y, 3 * s, 2.5 * s, o.color); for (const i of [-1, 0, 1]) oval(b.x + i * 3 * s, b.y - 4 * s + Math.abs(i) * s, 1.2 * s, 1.2 * s, o.color); }
    }
    g.globalAlpha = 1;
    if (o.on && seen) { g.save(); g.translate(me.x, me.y); g.scale(face * s, s); draw(t); g.restore(); }
    else { tap = null; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
