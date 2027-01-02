// Zod writes its parsers as code where it may, and finds out by trying. Here it
// may not (`script-src 'self'`, nginx.conf), and the browser reports the try as
// an error on every page. So Zod is told, before it loads.
globalThis.__zod_globalConfig = { jitless: true };
