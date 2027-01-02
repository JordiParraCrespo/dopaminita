// Draws the people of the landing, from behind and face to face.
// `pnpm --filter @dopaminita/landing draw` writes them to `src/assets/drawings`.
// Change them here, never there.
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
    oval(30, 334, 150, 17, INK, 'opacity=".28"'),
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
  return [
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
  ].join('');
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

/** The sun goes down in front of them, and nobody is taking a picture of it. */
function sunset() {
  const people = peopleFromBehind();
  return svg(
    1180,
    620,
    [
      '<defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffd76a"/><stop offset=".55" stop-color="#ff8f6b"/><stop offset="1" stop-color="#ff5f9e"/></linearGradient></defs>',
      path('M210 560A380 380 0 0 1 970 560Z', 'url(#sun)'),
      at(0, 160, people),
    ].join(''),
  );
}

/** What is given away. */
const key = () =>
  svg(
    200,
    320,
    at(
      100,
      88,
      circle(0, 0, 72, SAND) +
        path('M0-72A72 72 0 0 1 0 72Z', '#f0b02c') +
        box(-15, 60, 30, 156, 7, SAND) +
        box(0, 60, 15, 156, 5, '#f0b02c') +
        box(10, 138, 46, 24, 5, '#f0b02c') +
        box(10, 180, 34, 24, 5, '#f0b02c') +
        circle(0, 0, 32, '#1e1e20'),
      'rotate(0)',
    ),
  );

/** The head alone, for the circle beside what somebody says. */
const face = (bust, ground) =>
  bust.replace(
    /viewBox="[^"]+" width="\d+" height="\d+">/,
    `viewBox="60 20 360 360" width="360" height="360"><path d="M60 20h360v360h-360z" fill="${ground}"/>`,
  );

const pictures = {
  sunset: sunset(),
  key: key(),
  'mum-unsure': mum('unsure'),
  'mum-pleased': mum('pleased'),
  friend: friend(),
  partner: partner(),
  gran: gran(),
  'mum-face': face(mum('unsure'), '#ffd34f'),
  'mum-pleased-face': face(mum('pleased'), '#ffd34f'),
  'gran-face': face(gran(), '#ff9ec4'),
  'friend-face': face(friend(), '#ff8f6b'),
  'partner-face': face(partner(), '#8fd0ff'),
};
mkdirSync(OUT, { recursive: true });
for (const [name, picture] of Object.entries(pictures))
  writeFileSync(new URL(`${name}.svg`, OUT), picture);
