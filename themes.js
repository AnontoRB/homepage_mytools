// themes.js: colors and wallpapers for the picture themes

// Small helpers for drawing the wallpapers as SVG pictures.
// many: repeats a shape n times. rand: a "random" number that is the same on every visit.
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rand = (i, k) => ((i * 137.5 * k + k * 71) % 1000) / 1000; // same picture every time
const svg = (top, bottom, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${top}'/><stop offset='1' stop-color='${bottom}'/></linearGradient></defs><rect width='1600' height='900' fill='url(#g)'/>${body}</svg>`)}")`;
const stars = (n) =>
  many(
    n,
    (i) =>
      `<circle cx='${rand(i, 3) * 1600}' cy='${rand(i, 7) * 700}' r='${1 + rand(i, 11) * 2}' fill='#fff' opacity='${0.3 + rand(i, 5) * 0.7}'/>`,
  );

// The picture themes. Plain Dark and Light are set in style.css.
// bg = background, fg = text, ac = accent color, art = the wallpaper.
const looks = {
  starlight: {
    name: 'Starlight',
    icon: '🌌',
    bg: '#0b0d26',
    fg: '#e9e9ff',
    ac: '#8f7bff',
    light: false,
    art: () =>
      svg(
        '#05061a',
        '#231b4d',
        stars(160) +
          `<circle cx='1340' cy='170' r='75' fill='#f4f1d0'/><circle cx='1308' cy='148' r='66' fill='#0b0a24'/><path d='M0 830l260-150 220 120 300-190 330 200 230-130 260 120V900H0z' fill='#0d0b22'/>`,
      ),
  },
  sunset: {
    name: 'Sunset',
    icon: '🌇',
    bg: '#35183a',
    fg: '#ffeede',
    ac: '#ff7a59',
    light: false,
    art: () =>
      svg(
        '#24123a',
        '#d9603f',
        stars(30) +
          `<circle cx='800' cy='930' r='190' fill='#ffc36b'/><path d='M0 800q260-110 520 0t560-10q260-90 520 20V900H0z' fill='#4a1f42'/><path d='M0 870q400-70 800 0t800-10V900H0z' fill='#2a1130'/>`,
      ),
  },
  sunrise: {
    name: 'Sunrise',
    icon: '🌅',
    bg: '#ffe8cc',
    fg: '#4a2a1c',
    ac: '#d9622b',
    light: true,
    art: () =>
      svg(
        '#a9d8ff',
        '#ffd9a8',
        many(11, (i) => `<path d='M800 800L${-200 + i * 200} 0h70z' fill='#fff' opacity='.22'/>`) +
          `<circle cx='800' cy='800' r='170' fill='#ffd45c'/><path d='M0 780q300-90 620-10t620-20q200-40 360 0V900H0z' fill='#f4a46a'/><path d='M0 850q400-70 800 0t800-10V900H0z' fill='#d9784f'/>`,
      ),
  },
};
