import type { Plugin } from 'vite';

/** Where Vite's own helper asks for a file that a lazy page will need. */
const ASKS_AHEAD = 'return preloadOnce(seen, dep.href, () => {';
const AS_A_SCRIPT = `${ASKS_AHEAD} if (!isCss) return void document.head.append(
  Object.assign(document.createElement('script'), { type: 'module', crossOrigin: '', src: dep.href }),
);`;

/**
 * Asks for everything a page needs at once, without `modulepreload`.
 *
 * Safari remembers that a file it was told to load ahead did not come, and
 * answers from that memory after a reload as well: one file lost in a tunnel,
 * and the page stays broken until its tab is closed. Mended in WebKit in October
 * 2026, which the iPhones out there will not have for years:
 * https://bugs.webkit.org/show_bug.cgi?id=270357
 *
 * So every one of them is a script of the page: asked for as early as the links
 * were, and asked for again when it failed. Safari then fetches each file once,
 * as long as it may keep it. What has to be asked about every time, it asks for
 * again when a page imports what such a script has on its way.
 */
export const sideBySide = (): Plugin => ({
  name: 'side-by-side',
  apply: 'build',
  transform: {
    filter: { id: /\0vite\/preload-helper\.js$/ },
    handler(code) {
      if (!code.includes(ASKS_AHEAD)) this.error('Vite asks for files ahead in another way now');
      return code.replace(ASKS_AHEAD, AS_A_SCRIPT);
    },
  },
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html.replace(
        /<link rel="modulepreload" crossorigin href="([^"]+)">/g,
        '<script type="module" crossorigin src="$1"></script>',
      ),
  },
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html'];
      if (page?.type === 'asset' && String(page.source).includes('modulepreload'))
        this.error('index.html still has a file that Safari asks for only once');
    },
  },
});
