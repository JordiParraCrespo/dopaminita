// Writes the mark of every service on its tile, as a picture the studio can put on a thing.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SERVICE_GLYPHS } from '../../frontend/design-system/web/src/lib/glyphs.ts';

const SIDE = 512;
const out = new URL('.frames/tiles/', import.meta.url);
mkdirSync(out, { recursive: true });

/** A CSS gradient at 45 degrees, in SVG. Any other tile is one colour. */
const paint = (tile) => {
  const stops = [...tile.matchAll(/(#\w+) (\d+%)/g)];
  if (stops.length === 0) return { fill: tile, defs: '' };
  const drawn = stops.map(([, colour, at]) => `<stop offset="${at}" stop-color="${colour}"/>`);
  return {
    fill: 'url(#tile)',
    defs: `<linearGradient id="tile" x1="0" y1="1" x2="1" y2="0">${drawn.join('')}</linearGradient>`,
  };
};

for (const [name, { path, tile, ink }] of Object.entries(SERVICE_GLYPHS)) {
  const { fill, defs } = paint(tile);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}
    <rect width="512" height="512" fill="${fill}"/>
    <path transform="translate(111 111) scale(12.083)" fill="${ink}" d="${path}"/></svg>`;
  await sharp(Buffer.from(svg))
    .resize(SIDE)
    .png()
    .toFile(fileURLToPath(new URL(`${name}.png`, out)));
}
