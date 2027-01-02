// Draws the landing's pictures: the beach by day and by night, the people on
// it, and what each step is about. `pnpm --filter @dopaminita/landing draw`
// writes them to `src/assets/drawings`. Change them here, never there.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/assets/drawings/', import.meta.url);

const INK = '#14205c';
const WHITE = '#ffffff';
const TOMATO = '#ff4f38';
const SAND = '#ffd34f';
const SEA = '#1f5cf0';
const PINK = '#ff9ec4';

const svg = (width, height, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>\n`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, stroke, width, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const circle = (x, y, r, fill, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const box = (x, y, width, height, r, fill, more = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" fill="${fill}" ${more}/>`;
const at = (x, y, body, more = '') => `<g transform="translate(${x} ${y}) ${more}">${body}</g>`;

let clips = 0;
/** `body` cut to the shape of `d`. */
const inside = (d, body) => {
  const id = `c${++clips}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
};

/* What the people wear, the same from behind and from the front. */
const stripes = (from, to, color) =>
  Array.from({ length: Math.ceil((to - from) / 44) }, (_, i) =>
    box(-400, from + i * 44, 1200, 20, 0, color),
  ).join('');
const dots = (color) =>
  Array.from({ length: 150 }, (_, i) => {
    const row = Math.floor(i / 10);
    return circle((i % 10) * 52 - 220 + (row % 2) * 26, row * 42 - 10, 8, color);
  }).join('');

const PEOPLE = {
  gran: { skin: '#f3b995', shade: '#dd9573', hair: '#e4e6f2', dark: '#c3c8e0' },
  mum: { skin: '#eda878', shade: '#d3875a', hair: '#5b2a1e', dark: '#431b13' },
  you: { skin: '#f4bd98', shade: '#dd9a74', hair: '#e0912f', dark: '#c17620' },
  friend: { skin: '#8f5236', shade: '#733d27', hair: '#1d1630', dark: '#120d20' },
  partner: { skin: '#f9c9a8', shade: '#e6a582', hair: '#d8442a', dark: '#b4321c' },
};

// From behind, sitting on the sand

const BACK =
  'M-26 58C-30 80-62 84-84 98C-106 112-108 150-104 190C-100 232-98 262-106 300C-106 334-60 338 0 338C60 338 106 334 106 300C98 262 100 232 104 190C108 150 106 112 84 98C62 84 30 80 26 58Z';
const LEAN = 'M-84 104C-112 128-128 210-150 318';

function back(who, { cloth, pattern = '', hair, bare = '', lean = 0 }) {
  const { skin, shade } = PEOPLE[who];
  const arm = lean
    ? `<g transform="scale(${lean} 1)">${line(LEAN, shade, 34)}${line('M-84 110C-100 130-110 160-116 190', cloth, 42)}${oval(-156, 322, 26, 13, shade)}</g>`
    : '';
  return [
    oval(30, 334, 150, 17, '#d99a1c', 'opacity=".55"'),
    arm,
    path(BACK, bare || cloth),
    inside(
      BACK,
      `${pattern}${path('M44 40C70 160 30 250 60 340L200 340L200 40Z', INK, 'opacity=".16"')}`,
    ),
    path('M-24 30L24 30L26 66C14 84-14 84-26 66Z', skin),
    path('M4 30L24 30L26 66C20 76 12 79 4 80Z', shade),
    oval(-46, 4, 9, 14, skin),
    oval(46, 4, 9, 14, shade),
    oval(0, 0, 46, 52, skin),
    hair,
  ].join('');
}

const sleeveOf = (x, y, to, toY) => `M${x} ${y}L${x + (to - x) * 0.42} ${y + (toY - y) * 0.42 + 9}`;

/** An arm from one's shoulder to the next one's. */
const hug = (x, y, to, toY, sleeve, skin, band = '') =>
  line(`M${x} ${y}Q${(x + to) / 2} ${Math.max(y, toY) + 26} ${to} ${toY}`, skin, 30) +
  line(sleeveOf(x, y, to, toY), sleeve, 42) +
  (band &&
    `<path d="${sleeveOf(x, y, to, toY)}" fill="none" stroke="${band}" stroke-width="42" stroke-dasharray="9 11"/>`) +
  [-9, 1, 11]
    .map((d) => line(`M${to} ${toY + d - 3}l${to > x ? 15 : -15} ${d / 3 + 2}`, skin, 10))
    .join('');

const hairBack = {
  gran: (h) =>
    circle(0, -62, 25, h.hair) +
    path('M-50 8C-58-44-30-60 0-60C30-60 58-44 50 8C44 34 20 42 0 42C-20 42-44 34-50 8Z', h.hair) +
    line('M-34 20C-30-10-14-34-4-44M34 20C30-10 14-34 4-44M0 30L0-36', h.dark, 4) +
    line('M-14-70C-6-60 8-60 14-52', h.dark, 4),
  mum: (h) =>
    path('M-52 4C-60-46-30-62 0-62C30-62 60-46 52 4C48 30 24 46 0 46C-24 46-48 30-52 4Z', h.hair) +
    circle(4, -2, 31, h.dark) +
    circle(0, -6, 30, h.hair) +
    line('M-16-14C-8-26 12-24 14-10C14 2-4 4-6-6', h.dark, 5) +
    line('M-40-20C-30-40-20-46-8-50M40-20C34-38 24-46 10-50', h.dark, 4),
  you: (h) =>
    path(
      'M-50 0C-56-44-30-60 2-60C34-60 56-42 50 0C48 20 42 30 34 34L24 26L14 40L2 30L-10 41L-20 28L-34 34C-42 28-48 18-50 0Z',
      h.hair,
    ) +
    path('M10-59C40-56 56-38 50 0C48 20 42 30 34 34L24 26C34 0 30-30 10-59Z', h.dark) +
    line('M-4-58C-6-68 4-74 12-72', h.hair, 7),
  friend: (h) =>
    [
      [-40, -24, 24],
      [-22, -48, 25],
      [8, -56, 26],
      [34, -40, 25],
      [46, -14, 22],
      [-50, 2, 20],
      [-38, 22, 19],
      [-14, 30, 20],
      [14, 30, 20],
      [40, 18, 20],
      [0, -12, 44],
    ]
      .map(([x, y, r]) => circle(x, y, r, h.hair))
      .join('') +
    line(
      'M-26-38q8-10 18-2M4-46q10-8 18 2M-34-6q6-10 16-4M0-14q10-8 18 2M-14 14q10-8 18 2',
      '#40305f',
      5,
    ),
  partner: (h) =>
    path(
      'M-54 6C-62-46-32-64 0-64C32-64 62-46 54 6C54 60 64 96 52 142C36 160 20 146 8 158C-8 168-22 148-36 152C-54 150-58 100-54 6Z',
      h.hair,
    ) +
    path(
      'M22-60C52-50 58-26 54 6C54 60 64 96 52 142C44 150 36 151 28 150C40 90 30 20 22-60Z',
      h.dark,
    ) +
    line('M-30-30C-36 20-28 70-36 120M-6-40C-8 20-2 80-10 134', h.dark, 5),
};

function peopleFromBehind() {
  const y = { gran: 92, mum: 48, you: 20, friend: 6, partner: 50 };
  const x = { gran: 190, mum: 374, you: 566, friend: 760, partner: 948 };
  const hair = (who) => hairBack[who](PEOPLE[who]);
  const sit = (who, look) =>
    at(
      x[who],
      96 + y[who],
      back(who, { ...look, hair: hair(who) }),
      `scale(1 ${(420 - y[who]) / 420 + 0.0})`,
    );
  return svg(
    1180,
    460,
    [
      // One long towel for all of them.
      path('M40 398L1130 398L1176 452L4 452Z', PINK),
      path('M40 398L1130 398L1136 405L34 405Z', WHITE),
      ...[150, 330, 510, 690, 870, 1040].map((left) =>
        path(`M${left} 405l60 0l${(left - 560) / 14 + 2} 47l-66 0z`, WHITE, 'opacity=".75"'),
      ),
      sit('gran', { cloth: TOMATO, pattern: dots(WHITE), lean: 1 }),
      sit('mum', { cloth: WHITE, pattern: stripes(100, 340, SEA) }),
      sit('you', { cloth: '#8fd0ff' }),
      sit('friend', {
        cloth: SEA,
        pattern:
          line('M-20 138L20 138L-4 214', WHITE, 17) +
          line('M-70 112L-60 330M70 112L60 330', WHITE, 5, 'opacity=".5"'),
      }),
      sit('partner', {
        cloth: PEOPLE.partner.skin,
        bare: PEOPLE.partner.skin,
        pattern:
          path('M-110 190C-40 206 40 206 110 190L110 340L-110 340Z', '#0f9f8f') +
          line('M-58 90L-50 200M58 90L50 200', '#0f9f8f', 13),
        lean: -1,
      }),
      hug(310, 262, 250, 290, WHITE, PEOPLE.mum.skin, SEA),
      hug(438, 262, 506, 236, WHITE, PEOPLE.mum.skin, SEA),
      hug(694, 222, 628, 234, SEA, PEOPLE.friend.skin),
      hug(826, 222, 896, 258, SEA, PEOPLE.friend.skin),
    ].join(''),
  );
}

// The beach

const DAY = {
  sky: ['#4db4ff', '#c4ebff'],
  sun: '#fff3b0',
  glow: '#ffffff',
  cloud: WHITE,
  far: '#8dbdf3',
  hill: '#3f7fd8',
  sea: ['#1747d6', '#2f86ff'],
  glint: '#ffffff',
  foam: '#ffffff',
  wet: '#eeb02f',
  sand: SAND,
  dune: '#ffc22e',
  wall: WHITE,
  side: '#cfe0fb',
  roof: TOMATO,
  window: '#2b5fc4',
  sail: WHITE,
  hull: TOMATO,
};
const NIGHT = {
  sky: ['#0b1038', '#2b3a9c'],
  sun: '#fff6d2',
  glow: '#8fa2ff',
  cloud: '#26348a',
  far: '#1c2870',
  hill: '#141d56',
  sea: ['#0e1650', '#22369c'],
  glint: '#ffe9a0',
  foam: '#8ea3ff',
  wet: '#28317c',
  sand: '#3a4496',
  dune: '#313a88',
  wall: '#5261b8',
  side: '#3b4898',
  roof: '#2a3580',
  window: '#ffd34f',
  sail: '#8c9bea',
  hull: '#1a2260',
};

const house = (x, y, w, h, c) =>
  box(x, y - h, w, h, 0, c.wall) +
  box(x + w * 0.68, y - h, w * 0.32, h, 0, c.side) +
  path(`M${x - 4} ${y - h}l${w / 2 + 4}-${w * 0.26}l${w / 2 + 4} ${w * 0.26}z`, c.roof) +
  box(x + w * 0.16, y - h * 0.72, w * 0.15, h * 0.24, 2, c.window) +
  box(x + w * 0.42, y - h * 0.72, w * 0.15, h * 0.24, 2, c.window);

function beach(c, isNight) {
  const gradient = (id, [from, to]) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  const H = 620;
  const cloud = (x, y, s) =>
    at(
      x,
      y,
      path(
        'M0 40C-34 40-38 4-6 2C0-34 52-42 70-12C96-34 138-16 130 12C164 12 162 40 138 40Z',
        c.cloud,
      ),
      `scale(${s})`,
    );
  const stars = isNight
    ? Array.from({ length: 70 }, (_, i) =>
        circle(
          (i * 397) % 1600,
          (i * 211) % 520,
          [1.6, 2.4, 3.2][i % 3],
          WHITE,
          `opacity="${0.5 + (i % 4) * 0.15}"`,
        ),
      ).join('')
    : '';
  const shine = Array.from({ length: 13 }, (_, i) => {
    const w = 30 + ((i * 53) % 90) + i * 7;
    return box(
      1290 - w / 2 + ((i * 37) % 50) - 25,
      H + 9 + i * 12,
      w,
      5,
      2.5,
      c.glint,
      `opacity="${0.85 - i * 0.045}"`,
    );
  }).join('');
  const waves = [
    [90, 668, 120],
    [330, 700, 84],
    [640, 660, 90],
    [760, 724, 130],
    [520, 752, 80],
    [1420, 690, 110],
    [60, 742, 90],
  ]
    .map(([x, y, w]) => box(x, y, w, 5, 2.5, c.glint, 'opacity=".45"'))
    .join('');
  const headland =
    'M-10 620L-10 520C40 496 96 500 140 524C190 486 262 494 300 540C348 560 392 590 430 620Z';
  return svg(
    1600,
    1000,
    [
      // A picture on its own asks for less motion by itself.
      '<style>@media (prefers-reduced-motion:no-preference){.boat{animation:tack 90s ease-in-out infinite alternate}.cloud{animation:sail 140s ease-in-out infinite alternate}}@keyframes sail{to{transform:translateX(170px)}}@keyframes tack{to{transform:translateX(-130px)}}</style>',
      `<defs>${gradient('sky', c.sky)}${gradient('sea', c.sea)}</defs>`,
      box(0, 0, 1600, H + 4, 0, 'url(#sky)'),
      stars,
      circle(1290, 320, 118, c.glow, 'opacity=".22"'),
      circle(1290, 320, 88, c.glow, 'opacity=".3"'),
      circle(1290, 320, 62, c.sun),
      `<g class="cloud">${cloud(1400, 190, 1)}${cloud(1010, 110, 0.8)}</g>`,
      path(
        'M-10 620L-10 590C60 572 130 570 210 590C290 566 360 574 430 596C500 590 560 606 610 620Z',
        c.far,
      ),
      box(0, H, 1600, 240, 0, 'url(#sea)'),
      // To the right, where no words are.
      '<g transform="translate(1600 0) scale(-1 1)">',
      path(headland, c.hill),
      inside(
        headland,
        path('M140 524C170 560 180 590 230 620L430 620L430 480L300 470Z', INK, 'opacity=".18"'),
      ),
      house(20, 540, 44, 46, c),
      house(70, 536, 36, 58, c),
      house(112, 548, 46, 40, c),
      house(178, 530, 38, 52, c),
      house(222, 536, 50, 44, c),
      house(284, 566, 36, 36, c),
      box(80, 424, 18, 56, 0, c.wall),
      path('M74 424l15-24l15 24z', c.roof),
      '</g>',
      shine,
      waves,
      // A boat, on its way.
      '<g class="boat">',
      at(
        800,
        560,
        path('M0 74L96 74C90 92 80 98 66 98L26 98C14 98 4 90 0 74Z', c.hull) +
          path('M46 66L46-34C80-8 92 32 92 66Z', c.sail) +
          path('M38 66L38-14C18 10 6 40 4 66Z', c.sail, 'opacity=".8"') +
          line('M42 74L42-40', INK, 4),
      ),
      '</g>',
      path(
        'M0 812C220 776 420 800 640 786C900 768 1120 800 1330 778C1450 766 1540 772 1600 780L1600 850L0 850Z',
        c.foam,
      ),
      path(
        'M0 826C220 790 420 816 640 802C900 784 1120 816 1330 794C1450 782 1540 788 1600 796L1600 900L0 900Z',
        c.wet,
      ),
      path(
        'M0 848C240 812 430 842 660 824C900 806 1140 838 1340 816C1460 804 1540 810 1600 818L1600 1000L0 1000Z',
        c.sand,
      ),
      path(
        'M0 930C260 890 420 940 700 926C980 912 1260 950 1600 908L1600 1000L0 1000Z',
        c.dune,
        'opacity=".55"',
      ),
      ...[
        [150, 890],
        [480, 880],
        [700, 960],
        [1050, 880],
        [1500, 880],
        [320, 968],
        [1240, 972],
      ].map(([x, y]) => oval(x, y, 7, 3, c.wet, 'opacity=".8"')),
    ].join(''),
  );
}

/** The telephone has a holiday of its own. */
function phone() {
  const canopy =
    'M20 190C40 70 150 20 250 40C350 60 420 150 404 262C370 230 330 222 300 236C268 200 222 190 184 206C146 168 70 160 20 190Z';
  return svg(
    470,
    470,
    [
      oval(256, 440, 200, 17, '#d99a1c', 'opacity=".5"'),
      line('M236 130L176 436', WHITE, 12),
      line('M239 130L179 436', '#cfe0fb', 4),
      path('M130 384L384 384L424 446L96 446Z', SEA),
      path('M178 384l34 0l-6 62l-50 0zM262 384l34 0l20 62l-50 0zM340 384l30 0l36 62l-44 0z', WHITE),
      at(
        238,
        352,
        box(-4, 4, 150, 78, 15, '#0b1340') +
          box(0, 0, 150, 76, 15, INK) +
          box(7, 7, 136, 62, 9, '#2c3c96') +
          // Asleep.
          line('M40 36q10 10 20 0M84 36q10 10 20 0', WHITE, 5) +
          line('M64 50q8 6 16 0', WHITE, 4),
        'rotate(-4) skewX(-10)',
      ),
      path(canopy, TOMATO),
      inside(
        canopy,
        path(
          'M250 40C190 80 176 140 184 206C222 190 268 200 300 236C312 160 296 90 250 40Z',
          WHITE,
        ) +
          path('M250 40C130 30 60 100 20 190C50 174 76 168 100 170C120 100 180 50 250 40Z', WHITE) +
          path('M250 40C340 90 372 160 356 226L420 290L440 60Z', WHITE) +
          path('M250 40C330 80 350 180 300 236L440 300L440 40Z', INK, 'opacity=".12"'),
      ),
      line('M252 38L256 18', WHITE, 11),
      line('M332 322h20l-20 22h20M372 282h28l-28 30h28', INK, 8),
    ].join(''),
  );
}

// Face to face

const BUST =
  'M196 380C192 420 150 428 104 446C52 466 34 520 28 600L452 600C446 520 428 466 376 446C330 428 288 420 284 380Z';
const HEAD =
  'M152 220C148 140 190 104 240 104C290 104 332 140 328 220C326 300 296 352 240 352C184 352 154 300 152 220Z';

function front(
  who,
  { cloth, pattern = '', behind = '', over = '', neck = '', eyes, brows, mouth, extra = '' },
) {
  const { skin, shade } = PEOPLE[who];
  const look = {
    open: [198, 282].map((x) => oval(x, 236, 8.5, 11, INK) + circle(x + 3, 232, 3, WHITE)).join(''),
    side:
      [198, 282].map((x) => oval(x, 236, 17, 12, WHITE) + circle(x + 7, 236, 8.5, INK)).join('') +
      line('M180 228Q198 218 216 228M264 228Q282 218 300 228', INK, 5),
    happy: line('M182 240Q198 220 214 240M266 240Q282 220 298 240', INK, 7),
    down: line('M182 232Q198 246 214 232M266 232Q282 246 298 232', INK, 7),
  }[eyes];
  return svg(
    480,
    600,
    [
      behind,
      path(BUST, cloth),
      inside(
        BUST,
        `${pattern}${path('M300 380C330 460 300 540 330 600L480 600L480 380Z', INK, 'opacity=".15"')}`,
      ),
      path('M196 320L284 320L286 396C276 440 204 440 194 396Z', skin),
      path('M196 334C216 366 262 368 284 330L285 372C256 396 220 392 196 362Z', shade),
      neck,
      oval(150, 240, 17, 25, skin),
      oval(330, 240, 17, 25, shade),
      path(HEAD, skin),
      inside(HEAD, path('M300 90C312 200 306 290 236 356L350 356L350 90Z', shade, 'opacity=".55"')),
      circle(182, 282, 21, TOMATO, 'opacity=".28"'),
      circle(298, 282, 21, TOMATO, 'opacity=".28"'),
      look,
      line(brows, PEOPLE[who].dark, 9),
      line('M240 240C236 258 230 268 236 274Q242 278 248 274', shade, 6),
      mouth,
      over,
      extra,
    ].join(''),
  );
}

const SMILE =
  path('M204 300Q240 312 276 300Q268 334 240 334Q212 334 204 300Z', INK) +
  path('M212 304Q240 313 268 304L265 313Q240 320 215 313Z', WHITE);
const SMIRK = line('M212 312Q242 322 270 302', INK, 7);
const FLAT = line('M216 312Q240 306 266 310', INK, 7);

const mum = (mood) =>
  front('mum', {
    cloth: WHITE,
    pattern: stripes(424, 620, SEA),
    behind:
      circle(246, 74, 56, PEOPLE.mum.dark) +
      circle(240, 70, 54, PEOPLE.mum.hair) +
      line('M210 62C222 40 262 44 262 68C260 88 232 88 232 72', PEOPLE.mum.dark, 7),
    neck: path('M176 420C204 462 276 462 304 420L292 412C270 440 210 440 188 412Z', WHITE),
    over:
      path(
        'M142 246C128 140 176 88 240 88C304 88 352 140 338 246C330 226 326 196 312 170C280 168 236 158 204 132C192 168 156 190 142 246Z',
        PEOPLE.mum.hair,
      ) +
      path(
        'M240 88C304 88 352 140 338 246C330 226 326 196 312 170C300 140 276 108 240 88Z',
        PEOPLE.mum.dark,
      ) +
      circle(148, 280, 10, SAND) +
      circle(332, 280, 10, '#f0b325'),
    ...{
      unsure: {
        eyes: 'side',
        brows: 'M178 206Q196 200 216 208M262 188Q282 172 304 188',
        mouth: FLAT,
      },
      pleased: {
        eyes: 'happy',
        brows: 'M178 200Q198 188 216 200M264 200Q282 188 302 200',
        mouth: SMILE,
      },
    }[mood],
  });

const friend = () =>
  front('friend', {
    cloth: SEA,
    pattern: line('M120 440L110 600M360 440L370 600', WHITE, 9) + circle(330, 520, 20, SAND),
    neck: path('M180 418L240 478L300 418L288 408L240 454L192 408Z', WHITE),
    behind: [
      [150, 150, 46],
      [180, 100, 48],
      [240, 78, 52],
      [300, 100, 48],
      [334, 150, 46],
      [140, 200, 34],
      [342, 200, 34],
    ]
      .map(([x, y, r]) => circle(x, y, r, PEOPLE.friend.hair))
      .join(''),
    over:
      [
        [170, 142, 34],
        [206, 122, 34],
        [244, 116, 34],
        [282, 124, 34],
        [314, 146, 32],
        [152, 176, 22],
        [330, 178, 22],
      ]
        .map(([x, y, r]) => circle(x, y, r, PEOPLE.friend.hair))
        .join('') +
      line(
        'M168 130q14-16 30-4M214 96q14-16 30-4M264 114q14-16 30-2M292 84q12-10 22 2M150 168q8-12 20-6',
        '#40305f',
        7,
      ),
    eyes: 'happy',
    brows: 'M178 200Q198 186 218 200M262 200Q282 186 302 200',
    mouth: SMILE,
  });

const partner = () =>
  front('partner', {
    cloth: PEOPLE.partner.skin,
    pattern:
      path('M0 520C120 560 360 560 480 520L480 620L0 620Z', '#0f9f8f') +
      line('M128 436L140 560M352 436L340 560', '#0f9f8f', 19),
    behind:
      path(
        'M116 250C92 120 166 66 240 66C314 66 388 120 364 250C364 350 400 430 366 500C330 520 312 470 300 420L180 420C168 470 150 520 114 500C80 430 116 350 116 250Z',
        PEOPLE.partner.hair,
      ) +
      path(
        'M280 70C340 90 382 150 364 250C364 350 400 430 366 500C330 520 312 470 300 420Z',
        PEOPLE.partner.dark,
      ),
    over:
      path(
        'M138 262C122 140 172 84 240 84C308 84 358 140 342 262C338 214 326 178 290 148C262 172 196 176 172 192C152 208 144 232 138 262Z',
        PEOPLE.partner.hair,
      ) + line('M290 148C262 130 246 108 240 86', PEOPLE.partner.dark, 6),
    eyes: 'open',
    brows: 'M180 204Q198 194 216 204M264 204Q282 194 300 204',
    mouth: SMIRK,
    extra: [
      [176, 264],
      [190, 270],
      [206, 264],
      [276, 264],
      [290, 270],
      [304, 264],
    ]
      .map(([x, y]) => circle(x, y, 2.8, PEOPLE.partner.shade))
      .join(''),
  });

const gran = () =>
  front('gran', {
    cloth: TOMATO,
    pattern: at(200, 440, dots(WHITE)),
    neck: [184, 202, 222, 242, 262, 281, 298]
      .map((x, i) => circle(x, 410 + [0, 14, 22, 25, 22, 14, 0][i], 11, WHITE))
      .join(''),
    behind:
      circle(244, 64, 50, PEOPLE.gran.dark) +
      circle(240, 60, 49, PEOPLE.gran.hair) +
      line('M212 56C226 36 262 42 260 62', PEOPLE.gran.dark, 6),
    over:
      path(
        'M134 262C112 150 166 82 240 82C314 82 368 150 346 262C346 222 332 184 300 164C270 148 262 130 240 128C218 130 210 148 180 164C148 184 134 222 134 262Z',
        PEOPLE.gran.hair,
      ) +
      path(
        'M262 84C330 92 364 160 346 262C346 222 332 184 300 164C290 130 280 104 262 84Z',
        PEOPLE.gran.dark,
      ) +
      line('M158 170C172 130 196 108 220 100', PEOPLE.gran.dark, 5),
    eyes: 'open',
    brows: 'M176 192Q198 180 216 190M264 190Q282 180 304 192',
    mouth: SMIRK,
    extra:
      `<g fill="${WHITE}" fill-opacity=".3" stroke="${SEA}" stroke-width="8"><circle cx="196" cy="238" r="34"/><circle cx="284" cy="238" r="34"/></g>` +
      line('M230 232Q240 226 250 232M162 232L148 226M318 232L332 226', SEA, 8) +
      line('M160 292q6 10 0 18M320 292q-6 10 0 18', PEOPLE.gran.shade, 4),
  });

// What each step is about

/** A key on its ring, with an address label: whoever it goes to. */
function postcard() {
  return svg(
    480,
    360,
    at(
      240,
      184,
      box(-186, -112, 380, 250, 8, INK, 'opacity=".16"') +
        box(-194, -124, 388, 250, 8, WHITE) +
        line('M0-96L0 98', '#c8d6f2', 4) +
        // The stamp: the same sea.
        box(112, -106, 64, 76, 3, SEA) +
        box(118, -100, 52, 64, 0, '#8fd0ff') +
        path('M118-66q13-9 26 0t26 0L170-36L118-36Z', SEA) +
        circle(150, -84, 8, SAND) +
        line(
          'M60-94a30 30 0 1 0 1 0M48-74h24M48-60h24M96-82q12-8 24 0t24 0M96-66q12-8 24 0t24 0',
          TOMATO,
          4,
          'opacity=".85"',
        ) +
        line('M26 6L168 6M26 42L168 42M26 78L120 78', '#9fb4de', 5) +
        // The key goes with it.
        at(
          -98,
          -6,
          circle(0, -46, 40, SAND) +
            circle(0, -46, 17, WHITE) +
            box(-10, -12, 20, 106, 4, SAND) +
            box(6, 48, 30, 17, 3, SAND) +
            box(6, 74, 22, 17, 3, SAND) +
            path('M0-86A40 40 0 0 1 0-6L0-29A17 17 0 0 0 0-63Z', '#eeb02f') +
            box(0, -8, 10, 102, 3, '#eeb02f'),
          'rotate(24)',
        ),
      'rotate(-6)',
    ),
  );
}

/** The same picture once the sun is gone. */
const atNight = (picture) =>
  picture.replace(/#[0-9a-f]{6}/g, (color) => {
    const [from, to] = [color, '#1b2568'].map((hex) =>
      [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)),
    );
    return `#${from
      .map((part, i) =>
        Math.round(part * 0.56 + to[i] * 0.44)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  });

const pictures = {
  'beach-day': beach(DAY, false),
  'beach-night': beach(NIGHT, true),
  'people-behind': peopleFromBehind(),
  'people-behind-night': atNight(peopleFromBehind()),
  'phone-resting': phone(),
  'phone-resting-night': atNight(phone()),
  'mum-unsure': mum('unsure'),
  'mum-pleased': mum('pleased'),
  friend: friend(),
  partner: partner(),
  gran: gran(),
  postcard: postcard(),
};
mkdirSync(OUT, { recursive: true });
for (const [name, picture] of Object.entries(pictures))
  writeFileSync(new URL(`${name}.svg`, OUT), picture);
