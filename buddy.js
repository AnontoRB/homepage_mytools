// A soft matte cat that follows the mouse, and its settings (top right)
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const defaults = { on: !calm, color: '#ff9a5c', coat: 'plain', size: 22, speed: 260, trail: true, react: true, sleep: true, idle: true, sound: true, volume: 50 };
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
    #tricks { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin:12px 0; }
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
    <label>Does things on its own <input type="checkbox" data-k="idle"></label>
    <label>Nap when bored <input type="checkbox" data-k="sleep"></label>
    <label>Sounds <input type="checkbox" data-k="sound"></label>
    <label>Volume <input type="range" data-k="volume" min="0" max="100"></label>
    <div id="tricks">${['Sit', 'Groom', 'Jump', 'Stretch', 'Meow', 'Sleep'].map(n => `<button type="button" data-trick="${n}">${n}</button>`).join('')}</div>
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
  const page = canvas.getContext('2d');
  if (!page) return;
  const resize = () => { const k = devicePixelRatio || 1; canvas.width = innerWidth * k; canvas.height = innerHeight * k; page.setTransform(k, 0, 0, k, 0, 0); };
  addEventListener('resize', resize); resize();

  // ───── the cat is drawn on its own small canvas (160 x 100 units), then placed on the page ─────
  const little = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
  const g = little(1, 1), lay = little(1, 1), tmp = little(1, 1), half = little(160, 100), small = little(80, 50);
  let K = 0, F = '', D = '', face = 1;
  function fit(scale) {
    const k = scale * (devicePixelRatio || 1) / 4;
    if (k === K) return;
    K = k;
    for (const c of [g, lay, tmp]) { c.canvas.width = Math.round(640 * K); c.canvas.height = Math.round(400 * K); }
  }
  const place = c => c.setTransform(4 * K, 0, 0, 4 * K, 310 * K, 350 * K);
const mix=(a,b,k)=>a+(b-a)*k;
const oval=(c,x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()};
const line=(c,p,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(p[2],p[3],p[4],p[5]);c.stroke()};
const wipe=c=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height)};
function part(draw){
 wipe(lay);place(lay);draw(lay);
 const edge=(color,dx,dy)=>{wipe(tmp);tmp.globalCompositeOperation='source-over';tmp.drawImage(lay.canvas,0,0);
  tmp.globalCompositeOperation='source-in';tmp.fillStyle=color;tmp.fillRect(0,0,g.canvas.width,g.canvas.height);
  // shrinking the shape and stretching it back gives a cheap soft edge in every browser
  half.clearRect(0,0,160,100);half.drawImage(lay.canvas,dx/4,dy/4,160,100);
  small.clearRect(0,0,80,50);small.drawImage(half.canvas,0,0,80,50);
  half.clearRect(0,0,160,100);half.drawImage(small.canvas,0,0,160,100);
  tmp.globalCompositeOperation='destination-out';tmp.drawImage(half.canvas,0,0,g.canvas.width,g.canvas.height);
  lay.save();lay.setTransform(1,0,0,1,0,0);lay.globalCompositeOperation='source-atop';lay.globalAlpha=.25;lay.drawImage(tmp.canvas,0,0);lay.restore()};
 edge('#7a2c10',-15,-22);edge('#fff',13,18);g.setTransform(1,0,0,1,0,0);g.drawImage(lay.canvas,0,0);
}

  const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  // coat patterns are painted only where the cat already is
  function bodyCoat(c, x1, y1, x2, y2) {
    c.save(); c.globalCompositeOperation = 'source-atop';
    const at = k => [mix(x1, x2, k), mix(y1, y2, k)];
    if (o.coat === 'stripes') for (const k of [.15, .45, .75]) { const [x, y] = at(k); line(c, [x, y - 17, x + 5, y - 9, x + 2, y - 1], 4, 'rgba(0,0,0,.2)'); }
    if (o.coat === 'patches') { const [a, b] = at(.2), [x, y] = at(.65); oval(c, a, b - 7, 11, 8, 'rgba(60,35,25,.55)'); oval(c, x, y + 4, 8, 6, 'rgba(255,255,255,.9)'); }
    c.restore();
  }
  function headCoat(c, x, y, h) {
    c.save(); c.globalCompositeOperation = 'source-atop';
    if (o.coat === 'stripes') for (const i of [-5, 0, 5]) line(c, [x + i, y - h, x + i, y - h + 4, x + i, y - h + 8], 2.5, 'rgba(0,0,0,.2)');
    if (o.coat === 'patches') oval(c, x - 10, y - 8, 9, 8, 'rgba(60,35,25,.55)');
    c.restore();
  }
  // words must stay readable when the cat faces left
  const word = (text, x, y) => { g.save(); g.translate(x, y); g.scale(face, 1); g.fillText(text, 0, 0); g.restore(); };

  // ───── moves ─────
  const POSE = { Sit: 'sit', Groom: 'sit', Tap: 'sit', Meow: 'sit', Sleep: 'lie' };
  const ACTS = ['Stand', 'Jump', 'Stretch', 'Held', 'Fall', 'Land']; // done on the standing body
  const W = { sit: 0, lie: 0 };
  const A = { pawX: 0, pawY: 0, hx: 0, hy: 0, tilt: 0, back: 0, tongue: 0, mouth: 0, still: 0, hipX: 0, hipY: 0, shX: 0, shY: 0, fpX: 0, fpY: 0, hpX: 0, hpY: 0, arch: 0, tail: 0, ears: 0, pupil: 0, happy: 0, squash: 0, lid: 0, tx: 0, ty: 0 };
  const SPRING = ['tx', 'ty', 'hipX', 'hipY', 'shX', 'shY', 'arch', 'tail', 'ears', 'squash'], vel = {};
  const hearts = [];
  let move = 'Sit', v = 0, ph = 0, actT = 0, swayPh = 0, purr = 0, time = 0;
  const toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a));

// eases through a list of [time, value] keys
const kf=(x,keys)=>{let i=1;while(i<keys.length-1&&x>keys[i][0])i++;const [a,va]=keys[i-1],[b,vb]=keys[i],k=Math.max(0,Math.min(1,(x-a)/(b-a)));return va+(vb-va)*k*k*(3-2*k)};
// where the head and paws want to be for the current move
function targets(){
 const T={pawX:0,pawY:0,hx:0,hy:0,tilt:0,back:0,tongue:0,mouth:0,
  still:0,hipX:0,hipY:0,shX:0,shY:0,fpX:0,fpY:0,hpX:0,hpY:0,arch:0,tail:0,ears:0,pupil:0,happy:0,squash:0,lid:0,tx:0,ty:0};
 let shut=false,ring=0;
 const ready=!POSE[move]||W[POSE[move]]>.98;
 if(move==='Tap'&&ready){const k=actT%2.6;
  T.pawX=kf(k,[[0,0],[.4,0],[.95,11],[1.2,13],[1.34,21],[1.8,21],[2.5,0]]);
  T.pawY=kf(k,[[0,0],[.4,0],[.95,-23],[1.2,-27],[1.34,0],[1.8,0],[2.1,-6],[2.5,0]]);
  T.hy=kf(k,[[0,0],[.4,3],[1.2,1],[1.34,5],[1.8,4],[2.5,0]]);T.tilt=kf(k,[[0,0],[.4,.15],[1.2,.08],[1.34,.22],[1.8,.18],[2.5,0]]);
  if(k>1.34&&k<1.85)ring=(k-1.34)/.5}
 if(move==='Groom'&&ready){const k=actT%9.5,lick=Math.max(0,Math.sin(time*13));
  T.pawX=kf(k,[[0,0],[.6,4],[3,4],[3.4,12],[4.6,12],[5.2,0]]);T.pawY=kf(k,[[0,0],[.6,-29],[3,-29],[3.4,-41],[4.6,-41],[5.2,0]]);
  if(k>.6&&k<3){T.pawY+=lick*2;T.hy=5-lick*2.5;T.tilt=.25;T.tongue=lick;shut=true}
  if(k>3.4&&k<4.6){T.pawX+=Math.cos(k*11)*3;T.pawY+=Math.sin(k*11)*5;T.tilt=.18;shut=true}
  T.back=kf(k,[[5.2,0],[6,1],[8.4,1],[9.2,0]]);
  if(k>6.1&&k<8.3){T.hy+=4-lick*4;T.hx=-lick*2;T.tongue=lick;shut=true}}
 const standing=v<.05&&Math.max(W.sit,W.lie)<.02;
 if(ACTS.includes(move))T.still=1;
 // fills every listed part of the body from [time, value, value, ...] rows
 const act=(k,names,rows)=>names.forEach((n,i)=>T[n]=kf(k,rows.map(row=>[row[0],row[i+1]])));
 if(move==='Jump'&&standing){const k=actT%4.4;
  //  time  hipX hipY shX shY fpX fpY  hpX  hpY  head tail ears squash pupil
  act(k,['hipX','hipY','shX','shY','fpX','fpY','hpX','hpY','hy','tail','ears','squash','pupil'],[
   [0,      0,   0,   0,  0,  0,   0,   0,   0,   0,   0,   0,    0,  0],
   [.6,    -5,  12,  -1, 15,  6,   0,   4,   0,   7, -10,  .2, -.14,  1],  // sinks down, pupils wide
   [1.4,   -7,  10,  -2, 16,  6,   0,   4,   0,   8,  -9,  .3, -.16,  1],  // wiggles, locked on
   [1.6,   -4,   5,   5,-15,  4, -17,  -7,   0,  -4,   0,  .5,  .18,  1],  // springs open
   [1.85,   0, -13,   9,-17, 18, -17, -23,  -7,  -2,   8,  .7,  .14, .6],  // longest, in flight
   [2.08,   5, -16,   9, -5, 22,  -4,  -4, -19,   3,  12,  .4,  .04, .3],
   [2.24,   7, -10,   5, 10, 14,   0,  10, -14,   7,  13,  .2, -.12,  0],  // front paws take the weight
   [2.45,   0,  13,   1,  9,  8,   0,  10,   0,   8,   2,   0, -.16,  0],  // body squashes
   [2.9,    0,  -3,   0, -4,  0,   0,   0,   0,  -4,   9,   0,  .08,  0],  // bounces up, proud
   [3.6,    0,   0,   0,  0,  0,   0,   0,   0,   0,   6,   0,    0,  0],
   [4.4,    0,   0,   0,  0,  0,   0,   0,   0,   0,   0,   0,    0,  0]]);
  if(k>.75&&k<1.45){const w=Math.sin((k-.75)*26);T.hipX+=w*4.5;T.hipY+=Math.abs(w)*-2;T.tail+=w*7}
  if(k>2.85&&k<3.8)T.happy=1}
 if(move==='Stretch'&&standing){const k=actT%10;
  //  time hipX hipY shX shY fpX hpX arch  head tilt tail mouth ears squash happy
  act(k,['hipX','hipY','shX','shY','fpX','hpX','arch','hy','tilt','tail','mouth','ears','squash','happy'],[
   [0,     0,   0,   0,  0,  0,   0,   0,   0,    0,  0,   0,    0,    0,  0],
   [.5,    2,   3,   2, -3,  0,   0,   3,  -2,    0,  0,   0,    0, -.06,  0],  // little wind up
   [1.8,  -9,  -6,  -2, 15, 27,   0,  -6,   3,  -.1,  9,   0,   .2,    0,  1],  // sinks into the bow
   [2.9, -13,  -8,  -3, 18, 32,   0,  -8,  -6, -.32, 11,   1,   .9,  .14,  0],  // huge yawn, all the way
   [3.6, -11,  -7,  -3, 17, 31,   0,  -7,  -3, -.22, 10,  .2,   .4,    0,  1],  // ahh
   [4.9,  11,   5,   8, -6, 10, -14,  -5,  -9, -.28,  6,   0,   .1,  .08,  1],  // flows forward
   [6.0,  14,   6,   9, -7,  9, -30,  -7, -12, -.36,  0,   0,    0,  .12,  1],  // back legs, toes reaching
   [7.0,   8,  -3,  -7, -2,  0,   0,  15,  10,   .2,  3,   0,   .2, -.08,  0],
   [7.9,   9,  -6, -10, -3, -2,   0,  25,  14,  .26,  5,   0,   .3, -.12,  1],  // high arch
   [8.8,   0,   1,   0,  1,  0,   0,  -3,  -2,    0,  8,   0,    0,  .05,  1],  // melts back, content
   [10,    0,   0,   0,  0,  0,   0,   0,   0,    0,  0,   0,    0,    0,  0]]);
  // muscles tremble at the far end of each stretch
  if(k>2.6&&k<3.2||k>5.7&&k<6.4||k>7.6&&k<8.1){const w=Math.sin(k*48);T.hipX+=w*.7;T.tail+=w*2.5;T.hy+=w*.5}
  shut=T.mouth>.3}
 if(move==='Meow'&&ready){const k=actT%2.4,m=kf(k,[[.3,0],[.55,1],[1.05,1],[1.3,0]]);
  T.mouth=m*.75;T.hy=-m*3;T.tilt=-m*.1}
  if(move==='Sleep'&&ready){const k=actT;
  // yawn, grow drowsy, rest the chin, then dream
  T.mouth=kf(k,[[.3,0],[.9,1],[1.5,1],[2,0]]);
  T.lid=kf(k,[[0,0],[.6,.5],[1.5,.9],[2.2,.25],[3,.7],[3.6,1]]);
  T.hy=kf(k,[[0,-3],[.9,-8],[2,-3],[2.6,0],[3.8,6]]);T.tilt=kf(k,[[0,0],[2.6,0],[3.8,.2]]);
  T.hx=kf(k,[[2.6,0],[3.8,2]]);
  if(k>3.6||T.mouth>.3)shut=true;
  const d=(k-4)%11; // paws paddle while chasing the dream fish
  if(k>4&&d>3&&d<4.6){T.pawX=Math.sin(k*19)*2.5;T.pawY=-Math.abs(Math.sin(k*19))*2}}
 if(move==='Held'){ // limp like a kitten in its mother's mouth: paws and tail hang down
  const kick=actT%3.2<.6?Math.sin(actT*22)*3:0;
  Object.assign(T,{fpX:-20+kick,fpY:-15,hpX:-21-kick,hpY:-13,hx:2,hy:19,tilt:1.15,ears:.8,tail:0,tx:-16,ty:44});
  T.pupil=actT<.8?1:0;T.mouth=actT>.15&&actT<.6?.6:0;T.lid=actT>.8?.35:0}
 if(move==='Fall')Object.assign(T,{fpX:10,fpY:-2,hpX:-10,hpY:-2,arch:9,tail:22,pupil:1,ears:.6,mouth:.35});
 if(move==='Land'){const k=actT;
  const low=kf(k,[[0,1],[.14,1],[.34,-.25],[.5,0]]);
  Object.assign(T,{hipY:low*12,shY:low*14,hy:low*5,squash:-low*.18,fpX:low*7,hpX:-low*5,ears:low});
  if(k<.3)shut=true;
  if(k>.55&&k<1){T.tilt=Math.sin(k*38)*.3;T.tail=10;shut=true} // shakes it off
  if(k>1.05)T.happy=1}
 if(purr>0){T.happy=1;T.tilt+=.12}
 return{T,shut,ring};
}
function cat(t,shut,ring){
 const trot=Math.min(1,v),r=Math.max(0,v-1); // r: 0 trotting, 1 full gallop
 const smooth=x=>x*x*(3-2*x),S=smooth(W.sit),L=smooth(W.lie);
 const up=(1-S)*(1-L),move_=1-A.still; // move_: how much the legs are stepping
 const e=Math.sin(ph),gather=Math.max(0,-e)*r;
 const air=r*Math.max(0,Math.abs(e)-.5)*10,bob=(Math.abs(e)*mix(1.5,4,trot)*(1-r))*up*move_+air;
 const breath=Math.sin(t*2.2)*L,lift=Math.max(0,-Math.max(A.hipY,A.shY));
 const half=26*(1+.14*e*r),by=-28-bob+4*r*up,hip=-half+9,sh=half-9;
 // blends a standing value toward the sitting, stretching and lying ones
 const pose=(stand,sit,lie)=>mix(mix(stand,sit,S),lie,L);
 const hipX=pose(hip,-8,-15)+A.hipX,hipY=pose(by,-13,-12-breath*.6)+A.hipY;
 const shX=pose(sh,9,11)+A.shX,shY=pose(by,-32,-13-breath)+A.shY;
 let hx=pose(half+1+5*r,15,23)+A.hx+A.shX,hy=pose(by-15+9*r*up,-50,-22-breath)+A.hy+A.shY;
 const h=17,pawX=A.pawX,pawY=A.pawY,back=A.back;
 hx=mix(hx,-3,back);hy=mix(hy,-37,back);
 const dir=1-2*back,tilt=A.tilt*dir-.5*back; // dir: face slides left to look back
 const asleep=move==='Sleep'&&actT>3.6&&W.lie>.98;
 // now and then one ear and the tail tip flick
 const twitch=asleep&&actT%5<.35?Math.sin(actT%5/.35*Math.PI*2):0;
 // tilts everything on the head together
 const headed=(c,draw)=>{c.save();c.translate(hx,hy);c.rotate(tilt);c.scale(1-A.squash*.6,1+A.squash);c.translate(-hx,-hy);draw();c.restore()};
 // one leg: an ordinary step blended into the gallop, where each pair moves together
 const leg=(c,front,far,col,forearm)=>{
  const x=front?shX+(far?3:-1):hipX+(far?3:-1),top=front?shY:hipY;
  // walking moves diagonal pairs together: left front with right back, and the reverse
  const q=ph+(far?(front?mix(0,.4,trot):Math.PI):(front?Math.PI:0));
  const sx=x+Math.sin(q)*mix(7,13,trot)*move_,sy=-5.5-Math.max(0,Math.cos(q))*mix(5,10,trot)*move_;
  const p2=ph+(far?.35:0),reach=(front?1:-1)*Math.sin(p2);
  const gx=x+reach*(front?28:23)+(front?6:-4),gy=-5.5-Math.max(0,(front?1:-1)*Math.cos(p2))*13-air;
  const o=far?4:0,ax=front?A.fpX:A.hpX,ay=front?A.fpY:A.hpY;
  const px=pose(mix(sx,gx,r),front?shX+(far?7:2):hipX+(far?17:12),front?32+o:hipX+13+o)+ax+(front&&!far?pawX:0);
  const py=pose(mix(sy,gy,r),-5.5,-4.5)+ay+(front&&!far?pawY:0);
  const bend=pose(front?mix(2,-reach*5,r):mix(-5,-7-gather*6,r),front?0:-11,front?0:-4)+(front?0:-Math.max(0,A.hipY)*.8);
  const cx=(x+px)/2+bend,cy=(top+py)/2+4;
  // forearm: just the lower half of the same curve, so it lines up exactly with the arm
  line(c,forearm?[(x+2*cx+px)/4,(top+2+2*cy+py)/4,(cx+px)/2,(cy+py)/2,px,py]:[x,top+2,cx,cy,px,py],11,col);oval(c,px+2,py+1,7.5,5.5,o.coat==='socks'?'#fff':col)};
 wipe(g);place(g);
 g.globalAlpha=move==='Held'||move==='Fall'?0:Math.max(0,1-Math.abs(lean)*3);oval(g,0,4,Math.max(20,40-(air+lift)*.6),3.5,'rgba(30,40,70,.18)');g.globalAlpha=1;
 if(L>.01){g.globalAlpha=L;
  oval(g,-58,-70,8,8,'#f2c14e');g.globalCompositeOperation='destination-out';oval(g,-54,-73,7,7,'#000');g.globalCompositeOperation='source-over';
  [[-40,-78],[-68,-52],[-24,-70],[52,-76],[66,-52],[34,-82]].forEach(([x,y],i)=>{g.globalAlpha=L*(.35+.65*Math.abs(Math.sin(t*1.3+i*1.7)));
   line(g,[x-2,y,x,y,x+2,y],.8,'#f2c14e');line(g,[x,y-2,x,y,x,y+2],.8,'#f2c14e')});
  g.globalAlpha=L;oval(g,3,3,50,8.5,'#6774c9');oval(g,3,1,45,6,'#8f9be3');g.globalAlpha=1}
 const sway=Math.sin(swayPh)*7*(1-r*.6);
 part(c=>{leg(c,false,true,D);leg(c,true,true,D)});
 part(c=>line(c,[hipX-4,hipY-2,
  pose(-half-22,-44,-38)+A.hipX,pose(mix(by-4,by-8+e*8,r),2,3)+A.hipY-A.tail*.5,
  pose(mix(-half-10+sway,-half-34,r),-22+sway*.6,4+sway*.3)+A.hipX+A.tx,pose(mix(by-30,by-10-e*7,r),-3,-2)+A.hipY-A.tail+A.ty],9,F));
 part(c=>{leg(c,false,false,F);leg(c,true,false,F);
  line(c,[hipX,hipY,pose(0,-3,-2)+(A.hipX+A.shX)/2,pose(by-gather*20+r*e*3,-27,-22-breath*2)+(A.hipY+A.shY)/2-A.arch,shX,shY],(29-3*r*Math.max(0,e))*Math.max(.84,Math.min(1.12,1-(Math.hypot(shX-hipX,shY-hipY)/(half*2-18)-1)*.35*A.still)),F);
  oval(c,hipX,hipY+2,pose(13,15,16),pose(14,13,12),F);oval(c,shX+1,shY+1,12,13,F);line(c,[shX-3,shY,shX+4,shY-5,hx-3*dir,hy+4],17,F);bodyCoat(c,hipX,hipY,shX,shY)});
 if(L>.5){ // the tail wraps round in front, with a lazy tip
  g.globalAlpha=Math.min(1,(L-.5)*2);part(c=>{line(c,[hipX-9,hipY+1,-36,6,-4,-3],10,F);line(c,[-4,-3,5,-6,13,-4-Math.abs(twitch)*5-breath*.5],9,F)});
  place(g);line(g,[9,-4.6,11,-4.6,13,-4-Math.abs(twitch)*5-breath*.5],6,'#ffe9d8');g.globalAlpha=1}
 const raised=move==='Groom'&&pawY<-16; // a paw washing the face goes in front of the head
 part(c=>headed(c,()=>{for(const k of [-1,1]){c.fillStyle=c.strokeStyle=F;c.lineJoin='round';c.lineWidth=4;c.beginPath();c.moveTo(hx+k*h*.95,hy-h*.2);c.lineTo(hx+k*h*(.75+A.ears*.35)-r*9+(k<0?twitch*5:0),hy-h*(1.3-.3*r-A.ears*.45));c.lineTo(hx+k*h*.15,hy-h*.8);c.closePath();c.fill();c.stroke()}
  oval(c,hx,hy,h*1.1,h*.95,F);headCoat(c,hx,hy,h)}));
 place(g);headed(g,()=>{const fx=hx+3*dir;
 oval(g,fx,hy+h*.42,h*.55,h*.36,'#ffe9d8');
 for(const k of [-1,1]){const x=fx+k*h*.42;oval(g,fx+k*h*.78,hy+h*.3,3.5+A.happy,2+A.happy*.6,'rgba(255,130,150,.45)');
  if(A.happy>.5)line(g,[x-4,hy+1,x,hy-6,x+4,hy+1],1.7,'#2b1c22');
  else if(shut||t%3.5<.12)line(g,[x-4,hy-1,x,hy+1,x+4,hy-1],1.5,'#2b1c22');else{oval(g,x,hy-1,3+A.pupil*1.4,(mix(3.8,2.8,r)+A.pupil*1.1)*Math.max(.15,1-A.lid),'#2b1c22');if(A.lid<.4)oval(g,x+1,hy-2.2,1.1,1.1,'#fff')}
  for(const j of [0,4])line(g,[fx+k*h*.5,hy+h*.4+j/2,fx+k*h,hy+h*.3+j/2,fx+k*h*1.4-r*5,hy+h*.25+j],.5,'rgba(130,110,100,.8)')}
 oval(g,fx,hy+h*.28,2.4,1.7,'#d9566f');
 if(A.mouth>.08){oval(g,fx,hy+h*.55+A.mouth*1.5,1.5+A.mouth*2,A.mouth*4,'#7a2e3c');oval(g,fx,hy+h*.55+A.mouth*3.5,1+A.mouth*1.3,A.mouth*1.5,'#f2708c')}
 else{line(g,[fx-4,hy+h*.45,fx-2,hy+h*.57,fx,hy+h*.42],1,'#6b4048');line(g,[fx,hy+h*.42,fx+2,hy+h*.57,fx+4,hy+h*.45],1,'#6b4048')}
 if(A.tongue>.2)oval(g,fx,hy+h*.56+A.tongue*2,2.4,1.5+A.tongue*2,'#f2708c');
 });
 if(raised)part(c=>leg(c,true,false,F,true));
 if(ring){place(g);g.strokeStyle=`rgba(255,120,60,${1-ring})`;g.lineWidth=1.5;g.beginPath();g.ellipse(shX+25,0,4+ring*14,1.5+ring*4,0,0,7);g.stroke()}
 place(g);g.textAlign='center';
 if(asleep)for(let i=0;i<3;i++){const k=(t*.35+i/3)%1;
  g.globalAlpha=Math.sin(k*Math.PI);g.fillStyle='#6f7fd8';g.font=`bold ${5+k*6}px system-ui,sans-serif`;word('z',hx+14+k*14,hy-18-k*26)}
 const d=(actT-4)%11;
 if(asleep&&actT>4&&d>1&&d<7){g.globalAlpha=Math.min(1,(d-1)*2,(7-d)*2);const y=-58+Math.sin(t*1.6)*1.5;
  oval(g,6,-42,2,2,'#fff');oval(g,0,-47,3.2,3,'#fff');oval(g,-18,y,19,13,'#fff');
  const x=-19+Math.sin(t*3)*3,wag=Math.sin(t*9)*2;
  oval(g,x,y,8,5,'#5aa9d6');g.fillStyle='#5aa9d6';g.beginPath();g.moveTo(x-6,y);g.lineTo(x-13,y-5+wag);g.lineTo(x-13,y+5+wag);g.closePath();g.fill();oval(g,x+4,y-1,1.2,1.2,'#1d2433');g.globalAlpha=1}
 if(move==='Meow'&&A.mouth>.2){g.globalAlpha=Math.min(1,A.mouth*1.8);g.fillStyle='#d9566f';g.font='bold 9px system-ui,sans-serif';word('meow!',hx+30,hy-18)}
 for(const p of hearts){if(p.age<0)continue;g.globalAlpha=Math.max(0,1-p.age/1.4);const x=p.x+Math.sin(p.age*6)*3,y=p.y-p.age*14;
  g.fillStyle='#f2607f';g.beginPath();g.moveTo(x,y+4);g.bezierCurveTo(x-8,y-1,x-3,y-7,x,y-2);g.bezierCurveTo(x+3,y-7,x+8,y-1,x,y+4);g.fill()}
 g.globalAlpha=1;
}

  // ───── following the pointer ─────
  const mouse = { x: 0, y: 0 }, me = { x: 0, y: 0 };
  let seen = false, moving = false, tap = null, trick = null, rest = 0, fast = 0, bits = [], stepped = 0;
  let last = performance.now(), moved = last;
  const DURATION = { Sit: 5, Groom: 9.5, Jump: 4.4, Stretch: 10, Meow: 2.4, Sleep: Infinity };
  const size = () => o.size / 22;
  let heading = 0, lean = 0; // where it is running, and how far the body is turned that way
  const appear = (x, y) => { me.x = x; me.y = y; seen = true; };
  const inSettings = e => e.target.closest?.('#panel, #gear');

  // ───── carried by the scruff ─────
  const HANG = -1.25, NECK = { x: 13, y: -39 }; // how far the body hangs, and where it is held
  let press = null, carry = null, fall = null, land = false, stay = null, swing = 0, swingV = 0, swallow = false;
  // where the middle of the body is, seen from the held neck
  function middle(angle) {
    const s = size(), x = -NECK.x * s, y = (-MID - NECK.y) * s;
    return { x: face * (x * Math.cos(angle) - y * Math.sin(angle)), y: x * Math.sin(angle) + y * Math.cos(angle) };
  }
  function grab() {
    if (!press || carry) return;
    clearTimeout(press.timer);
    const s = size();
    // start from where the neck is now, then glide into the pointer
    carry = { x: press.x, y: press.y, vx: 0, lastX: press.x, offX: me.x + face * NECK.x * s - press.x, offY: me.y + NECK.y * s - press.y };
    tap = trick = fall = stay = null; land = false; swing = swingV = 0; purr = 0; rest = 0; use('Held'); sfx('meow');
    document.documentElement.style.cursor = 'grabbing';
  }
  function drop() {
    const m = middle(lean + swing * face);
    me.x = carry.x + carry.offX + m.x; me.y = carry.y + carry.offY + m.y + MID * size();
    const floor = Math.max(me.y, Math.min(innerHeight - 8, me.y + 150));
    fall = { vy: -60, floor };
    lean += swing * face; swing = swingV = 0; carry = null; use('Fall');
    document.documentElement.style.cursor = '';
  }
  addEventListener('pointerdown', e => {
    swallow = false;
    if (!o.on || !seen || e.button || inSettings(e) || !onCat(e)) return;
    e.preventDefault();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: setTimeout(grab, 280) };
  }, true);
  addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    if (!carry && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) { press.x = e.clientX; press.y = e.clientY; grab(); }
    if (carry) { carry.x = e.clientX; carry.y = e.clientY; }
  });
  function letGo(e) {
    if (!press || e.pointerId !== press.id) return;
    clearTimeout(press.timer);
    if (carry) { drop(); swallow = true; }
    else if (e.type === 'pointerup') { pet(); swallow = true; }
    press = null;
    if (swallow) setTimeout(() => { swallow = false; }, 350);
  }
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  addEventListener('blur', () => { if (press) letGo({ type: 'pointercancel', pointerId: press.id }); });
  // holding the cat must not also scroll, select text or drag a link
  addEventListener('touchstart', e => { const t = e.touches[0]; if (o.on && seen && !inSettings(e) && onCat(t)) e.preventDefault(); }, { passive: false });
  for (const type of ['mousedown', 'dragstart', 'selectstart', 'contextmenu']) addEventListener(type, e => { if (press) e.preventDefault(); }, true);
  let pending = null; // { el, timer }: the click the cat has not delivered yet
  function fire() {
    if (!pending) return;
    const { el, timer } = pending; pending = null; clearTimeout(timer);
    // detail 0 marks it as ours, so it is not caught a second time
    if (el.isConnected) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }
  function pet() {
    purr = 2; rest = 0; sfx('purr');
    for (let i = 0; i < 4; i++) hearts.push({ x: -12 + i * 10 + Math.random() * 5, y: -58 - Math.random() * 8, age: -i * .18 });
  }

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || inSettings(e)) return;
    const now = performance.now(), d = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y);
    if (!seen) appear(e.clientX - 90, e.clientY + 40);
    else if (d / Math.max(8, now - moved) > 1.4) fast = .6; // a quick flick makes it run
    mouse.x = e.clientX; mouse.y = e.clientY; moved = now;
  });
  const onCat = e => Math.abs(e.clientX - me.x) < 45 * size() && e.clientY > me.y - 75 * size() && e.clientY < me.y + 10 * size();
  // capture: the page stops some clicks before they would reach us
  addEventListener('click', e => {
    if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); return; } // that click was for the cat
    if (!o.on || !e.detail || inSettings(e)) return;
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!seen) appear(e.clientX - 90, e.clientY + 40);
    if (o.react && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.stopPropagation(); e.preventDefault();
      if (pending && pending.el === e.target) return fire(); // clicked again: no more waiting
      if (pending) clearTimeout(pending.timer);
      pending = { el: e.target, timer: setTimeout(fire, 3500) }; // never lose a click
    }
    if (o.react) { tap = { x: e.clientX, y: e.clientY, side: Math.sign(e.clientX - me.x) || face, there: false, hit: false }; trick = null; rest = 0; }
  }, true);
  addEventListener('dblclick', e => { if (o.on && !inSettings(e) && !onCat(e)) { tap = null; start('Jump'); } }, true);
  function start(name) {
    if (!seen) { appear(innerWidth / 2, innerHeight * .8); mouse.x = me.x; mouse.y = me.y; }
    trick = { name, x: mouse.x, y: mouse.y }; tap = null; rest = 0; move = 'Stand'; actT = 0;
  }
  panel.querySelector('#tricks').onclick = e => {
    const name = e.target.dataset.trick;
    if (!name) return;
    if (!o.on) { o.on = true; save(); fill(); }
    start(name);
  };
  const use = name => { if (name !== move) { move = name; actT = 0; } };

  // what a bored cat does, by seconds of rest
  function bored() {
    if (rest < 1) return 'Stand';
    if (!o.idle) return o.sleep && rest > 9 ? 'Sleep' : 'Sit';
    if (rest < 5) return 'Sit';
    if (rest < 14.5) return 'Groom';
    if (rest < 17) return 'Meow';
    if (rest < 27) return 'Stretch';
    if (o.sleep) return 'Sleep';
    rest = 1;
    return 'Sit';
  }

  // the body's middle, which the cat turns around and steers with
  const MID = 35;
  // runs towards a point, nose first; returns true while there is still ground to cover
  function travel(x, y, stop, start, dt) {
    const s = size(), dx = x - me.x, dy = y - (me.y - MID * s), far = Math.hypot(dx, dy), left = far - stop * s;
    if (far <= (moving ? stop : start) * s + 1) return false;
    use('Move'); rest = 0;
    const up = W.sit < .3 && W.lie < .3;
    if (up && Math.abs(dx) > 14 * s) face = Math.sign(dx);
    const goal = pending || left > 220 || (fast > 0 && left > 40) ? 2 : left > 90 ? 1 : 0;
    v = toward(v, W.sit || W.lie ? 0 : goal, dt * 5);
    if (!W.sit && !W.lie) { // get up first, then go
      heading = Math.atan2(dy, Math.abs(dx));
      const speed = (v < 1 ? mix(80, 190, v) : mix(190, 560, v - 1)) * o.speed / 260 * (pending ? 2.6 : 1);
      const step = Math.min(left, speed * dt, (left * 6 + 30) * dt);
      me.x += dx / far * step; me.y += dy / far * step;
      const stride = mix(mix(7, 13, Math.min(1, v)), 28, Math.max(0, v - 1));
      ph += dt * Math.max(6, Math.min(15, speed / s / stride));
      if (o.trail && (stepped += step) > 26 * s) { stepped = 0; bits.push({ x: me.x, y: me.y, age: 0, life: 1.2 }); }
    }
    return true;
  }

  function behave(dt) {
    if (pending && (!tap || carry)) fire();
    const s = size(), was = actT;
    fast = Math.max(0, fast - dt);
    if (trick && Math.hypot(mouse.x - trick.x, mouse.y - trick.y) > 140) trick = null; // the mouse calls it away
    if (carry) {
      moving = false; use('Held');
      const k = Math.exp(-dt * 18); carry.offX *= k; carry.offY *= k;
      if (dt) carry.vx += ((carry.x - carry.lastX) / dt - carry.vx) * Math.min(1, dt * 12);
      carry.lastX = carry.x;
      const want = Math.max(-.7, Math.min(.7, carry.vx / 1300)); // swings behind the hand
      for (let i = 0; i < 4; i++) { swingV += ((want - swing) * 90 - swingV * 6) * dt / 4; swing += swingV * dt / 4; }
    } else if (fall) {
      moving = false; use('Fall');
      fall.vy += 1500 * dt; me.y += fall.vy * dt;
      if (me.y >= fall.floor && fall.vy > 0) { me.y = fall.floor; fall = null; land = true; use('Land'); sfx('tap'); stay = { x: mouse.x, y: mouse.y }; }
    } else if (land) {
      moving = false; use('Land');
      if (actT >= 1.5) { land = false; rest = 1; }
    } else if (tap) {
      stay = null;
      if (!tap.there) {
        // stand where the raised paw will land on the clicked spot
        moving = travel(tap.x - tap.side * 34 * s, tap.y - MID * s, 0, 0, dt);
        tap.there = !moving;
        if (tap.there) face = tap.side;
      }
      if (tap.there) {
        use('Tap');
        if (!tap.hit && actT >= 1.34) { tap.hit = true; sfx('tap'); bits.push({ ring: true, x: tap.x, y: tap.y, age: 0, life: .45 }); if (pending) { clearTimeout(pending.timer); pending.timer = setTimeout(fire, 180); } }
        if (actT > 2.2) { tap = null; rest = 1; }
      }
    } else if (trick) {
      moving = false; use(trick.name);
      if (actT >= DURATION[trick.name]) { trick = null; rest = 1; }
    } else {
      // stops with its nose just short of the pointer, and stays put while the pointer is on it
      if (stay && Math.hypot(mouse.x - stay.x, mouse.y - stay.y) > 130) stay = null; // sits where it was put until called
      moving = !stay && travel(mouse.x, mouse.y, 62, 85, dt);
      if (!moving) { rest += dt; use(bored()); }
    }

    // change pose: stop first, leave the old pose, then move into the new one
    const want = POSE[move];
    for (const p in W) {
      const others = Object.keys(W).every(q => q === p || W[q] < .02);
      if (p === want) { if (v < .05 && others) W[p] = toward(W[p], 1, dt * (move === 'Tap' ? (pending ? 9 : 4) : 2)); } else W[p] = toward(W[p], 0, dt * (carry || fall ? 7 : 2.5));
    }
    if (move !== 'Move') v = toward(v, 0, dt * 5);
    swayPh += dt * mix(2.5, 9, Math.min(1, v));
    const posed = W.sit > .001 || W.lie > .001;
    const before = actT;
    if (want ? W[want] > .98 : !ACTS.includes(move) || (v < .05 && !posed)) actT += dt * (move === 'Tap' ? (pending ? 4 : 1.6) : 1);

    // sounds and the forward leap happen at set moments of a move
    const passed = at => before < at && actT >= at;
    if (move === 'Meow' && passed(.4)) sfx('meow');
    if (move === 'Sleep' && passed(3.6)) sfx('purr');
    if (move === 'Jump') {
      const k = actT % 4.4;
      if (passed(1.55)) sfx('pop');
      if (k > 1.55 && k < 2.3) me.x = Math.max(30, Math.min(innerWidth - 30, me.x + face * 110 * s * dt));
    }
  }

  function animate(dt) {
    const { T, shut, ring } = targets(), ease = 1 - Math.exp(-dt * 18);
    for (const k in A) {
      if (!SPRING.includes(k)) { A[k] += (T[k] - A[k]) * ease; continue; }
      for (let i = 0; i < 4; i++) { vel[k] = (vel[k] || 0) + ((T[k] - A[k]) * 200 - (vel[k] || 0) * 17) * dt / 4; A[k] += vel[k] * dt / 4; }
    }
    purr = Math.max(0, purr - dt);
    for (let i = hearts.length - 1; i >= 0; i--) { hearts[i].age += dt; if (hearts[i].age > 1.4) hearts.splice(i, 1); }
    F = o.color; D = shade(o.color, .9);
    cat(time, shut, ring);
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)), s = size(); last = now; time += dt;
    page.clearRect(0, 0, innerWidth, innerHeight);
    const visible = o.on && seen;
    if (visible) {
      fit(s); behave(dt);
      const turn = carry ? HANG : moving && !W.sit && !W.lie ? heading : 0;
      lean += (turn - lean) * (1 - Math.exp(-dt * (carry ? 14 : 10)));
      animate(dt);
    } else { tap = trick = carry = fall = null; land = false; fire(); }
    bits = bits.filter(b => (b.age += dt) < b.life);
    for (const b of bits) {
      const k = b.age / b.life;
      page.globalAlpha = (1 - k) * (b.ring ? 1 : .35);
      if (b.ring) { page.strokeStyle = o.color; page.lineWidth = 3; page.beginPath(); page.arc(b.x, b.y, 4 + 20 * k, 0, 7); page.stroke(); }
      else { oval(page, b.x, b.y, 3 * s, 2.5 * s, o.color); for (const i of [-1, 0, 1]) oval(page, b.x + i * 3 * s, b.y - 4 * s + Math.abs(i) * s, 1.2 * s, 1.2 * s, o.color); }
    }
    page.globalAlpha = 1;
    if (visible) {
      page.save();
      if (carry) { // hangs from the neck
        page.translate(carry.x + carry.offX, carry.y + carry.offY); page.scale(face, 1); page.rotate(lean + swing * face);
        page.drawImage(g.canvas, -(77.5 + NECK.x) * s, -(87.5 + NECK.y) * s, 160 * s, 100 * s);
      } else {
        page.translate(me.x, me.y - MID * s); page.scale(face, 1); page.rotate(lean);
        page.drawImage(g.canvas, -77.5 * s, -(87.5 - MID) * s, 160 * s, 100 * s);
      }
      page.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
