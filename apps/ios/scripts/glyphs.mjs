const INFO = { author: 'xcode', version: 1 };
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** The colours of a tile, which is one or a gradient. */
export const tileColors = (tile) => tile.match(/#[0-9a-f]{6}\b/gi) ?? [];

/** Marks as template pictures, which take the colour they are drawn in. */
export function glyphCatalog(marks) {
  const files = [['Contents.json', json({ info: INFO })]];
  for (const [name, path] of Object.entries(marks)) {
    const folder = `glyph-${name}.imageset`;
    files.push(
      [
        `${folder}/glyph.svg`,
        `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="${path}"/></svg>\n`,
      ],
      [
        `${folder}/Contents.json`,
        json({
          images: [{ filename: 'glyph.svg', idiom: 'universal' }],
          info: INFO,
          properties: {
            'preserves-vector-representation': true,
            'template-rendering-intent': 'template',
          },
        }),
      ],
    );
  }
  return files;
}
