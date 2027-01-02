/** `{ lock: { ask: { title } } }` as `lock.ask.title`. */
export function flatten(words, prefix = '') {
  return Object.entries(words).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

const KEY = /\b(?:copy|existing|widgetCopy)\(\s*"((?:[^"\\]|\\\([^)]*\))+)"/g;

/** A key that is not asked for with `copy`, because iOS reads those words by itself. */
const NAMED = /(?<!\b(?:copy|existing|widgetCopy)\(\s*)"(iphone\.[\w.]+)"/g;

/**
 * The words of the widgets' gallery, Control Center and Shortcuts, which iOS
 * looks up in the `.strings` of the app.
 */
export function pickNames(swift, words) {
  const all = new Map(flatten(words));
  const keys = [...new Set([...swift.matchAll(NAMED)].map(([, key]) => key))].sort();
  return {
    names: keys.filter((key) => all.has(key)).map((key) => [key, all.get(key)]),
    missing: keys.filter((key) => !all.has(key)),
  };
}

/**
 * The words the Swift asks for with `copy("…")`. A key with a hole in it,
 * `copy("lock.replies.\(reply)")`, takes everything that fits around the hole.
 */
export function pickWords(swift, words) {
  const all = new Map(flatten(words));
  const picked = new Map();
  const missing = [];

  for (const [, key] of swift.matchAll(KEY)) {
    const parts = key.split(/\\\([^)]*\)/);
    const found =
      parts.length > 1
        ? [...all.keys()].filter(
            (name) => name.startsWith(parts[0]) && name.endsWith(parts[parts.length - 1]),
          )
        : [key, `${key}_one`, `${key}_other`].filter((name) => all.has(name));
    if (found.length === 0) missing.push(key);
    for (const name of found) picked.set(name, all.get(name));
  }

  return {
    picked: Object.fromEntries([...picked].sort(([a], [b]) => (a < b ? -1 : 1))),
    missing: [...new Set(missing)].sort(),
  };
}
