// Theme colors and wallpapers
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rand = (i, k) => (i * 137.5 * k + k * 71) % 1000 / 1000; // same picture every time
const svg = (top, bottom, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${top}'/><stop offset='1' stop-color='${bottom}'/></linearGradient></defs><rect width='1600' height='900' fill='url(#g)'/>${body}</svg>`)}")`;
const bunny = (x, y, k, flip) => `<g transform='translate(${x} ${y}) scale(${flip ? -k : k} ${k})'><ellipse cx='-22' cy='-128' rx='15' ry='46' fill='#fff' transform='rotate(-10 -22 -128)'/><ellipse cx='22' cy='-128' rx='15' ry='46' fill='#fff' transform='rotate(10 22 -128)'/><ellipse cx='-22' cy='-126' rx='7' ry='32' fill='#ffb3cc' transform='rotate(-10 -22 -126)'/><ellipse cx='22' cy='-126' rx='7' ry='32' fill='#ffb3cc' transform='rotate(10 22 -126)'/><circle cx='52' cy='-6' r='18' fill='#fff'/><ellipse cx='0' cy='-18' rx='52' ry='44' fill='#fff'/><circle cx='0' cy='-70' r='42' fill='#fff'/><circle cx='-15' cy='-74' r='5' fill='#4a2b38'/><circle cx='15' cy='-74' r='5' fill='#4a2b38'/><ellipse cx='-26' cy='-58' rx='9' ry='6' fill='#ffb3cc'/><ellipse cx='26' cy='-58' rx='9' ry='6' fill='#ffb3cc'/><path d='M-5-63h10l-5 6zM0-57q-4 7-10 2M0-57q4 7 10 2' fill='#e56b95' stroke='#e56b95' stroke-width='2'/><ellipse cx='-24' cy='20' rx='20' ry='10' fill='#fff'/><ellipse cx='24' cy='20' rx='20' ry='10' fill='#fff'/></g>`;
const flower = (x, y, k, color) => `<g transform='translate(${x} ${y}) scale(${k})' fill='${color}'>${many(5, i => `<circle cx='0' cy='-11' r='9' transform='rotate(${i * 72})'/>`)}<circle r='6' fill='#ffd966'/></g>`;
const fish = (x, y, k, color) => `<g transform='translate(${x} ${y}) scale(${k})' fill='${color}'><ellipse rx='34' ry='20'/><path d='M28 0l30-20v40z'/><circle cx='-16' cy='-5' r='4' fill='#fff'/></g>`;
const wave = (y, color) => `<path d='M0 ${y}${many(8, () => 'q50-36 100 0t100 0')}V900H0z' fill='${color}'/>`;
const pine = (x, y, k, color) => `<path transform='translate(${x} ${y}) scale(${k})' d='M0-150L45-80H22L60-20H30L75 40H-75L-30-20H-60L-22-80H-45z' fill='${color}'/>`;
const stars = n => many(n, i => `<circle cx='${rand(i, 3) * 1600}' cy='${rand(i, 7) * 700}' r='${1 + rand(i, 11) * 2}' fill='#fff' opacity='${.3 + rand(i, 5) * .7}'/>`);

const looks = {
  blossom: { name: 'Blossom', icon: '🐰', bg: '#ffe4ee', fg: '#5a2740', ac: '#e0568a', light: true, art: () => svg('#ffd3e4', '#fff0f5',
    many(26, i => flower(rand(i, 3) * 1600, rand(i, 7) * 620, .5 + rand(i, 11), i % 2 ? '#ffffff' : '#ff9fc0')) +
    `<path d='M0 800q400-90 800-20t800-10V900H0z' fill='#f7a8c4'/>` + bunny(150, 800, 1.15) + bunny(300, 835, .75, true) + bunny(1430, 790, 1.25, true) + bunny(820, 850, .6) +
    many(14, i => flower(60 + i * 115, 860 + rand(i, 5) * 25, .8, '#fff'))) },
  ocean: { name: 'Ocean', icon: '🌊', bg: '#d6f1ff', fg: '#0b3a57', ac: '#0a84c6', light: true, art: () => svg('#bfe9ff', '#eaf8ff',
    `<circle cx='1360' cy='150' r='70' fill='#fff3b0'/>` + wave(690, '#8fd3f4') + wave(750, '#55b7e6') + fish(260, 830, 1.1, '#ff9f5a') + fish(1220, 850, .8, '#ffd23f') +
    wave(890, '#2b93cc') + many(18, i => `<circle cx='${rand(i, 3) * 1600}' cy='${760 + rand(i, 7) * 130}' r='${4 + rand(i, 11) * 8}' fill='none' stroke='#fff' stroke-width='2'/>`)) },
  meadow: { name: 'Meadow', icon: '🌿', bg: '#e6f5dc', fg: '#1f3d22', ac: '#3f8f45', light: true, art: () => svg('#d4efff', '#f1fae8',
    `<path d='M0 720q300-200 700-30t900-90V900H0z' fill='#b5dc93'/><path d='M0 820q450-150 900-20t700-40V900H0z' fill='#8cc46f'/>` +
    [90, 190, 1400, 1510].map((x, i) => pine(x, 760 + i % 2 * 30, 1 + i % 2 * .3, '#4f8a4c')).join('') +
    many(30, i => flower(rand(i, 3) * 1600, 830 + rand(i, 7) * 60, .5, i % 2 ? '#fff' : '#ffd1e0'))) },
  starlight: { name: 'Starlight', icon: '🌌', bg: '#0b0d26', fg: '#e9e9ff', ac: '#8f7bff', light: false, art: () => svg('#05061a', '#231b4d',
    stars(160) + `<circle cx='1340' cy='170' r='75' fill='#f4f1d0'/><circle cx='1308' cy='148' r='66' fill='#0b0a24'/><path d='M0 830l260-150 220 120 300-190 330 200 230-130 260 120V900H0z' fill='#0d0b22'/>`) },
  sunset: { name: 'Sunset', icon: '🌇', bg: '#35183a', fg: '#ffeede', ac: '#ff7a59', light: false, art: () => svg('#24123a', '#d9603f',
    stars(30) + `<circle cx='800' cy='930' r='190' fill='#ffc36b'/><path d='M0 800q260-110 520 0t560-10q260-90 520 20V900H0z' fill='#4a1f42'/><path d='M0 870q400-70 800 0t800-10V900H0z' fill='#2a1130'/>`) }
};
