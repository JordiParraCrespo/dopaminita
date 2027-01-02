// When each version of Safari's engine fetches a page's manifest, and with which cookies.
import http from 'node:http';
import { createRequire } from 'node:module';

const { webkit } = createRequire(process.env.PW_FROM)('playwright');
const seen = [];
const LINKS = {
  late: `<script>setTimeout(() => { const l = document.createElement('link'); l.rel = 'manifest'; l.crossOrigin = 'use-credentials'; l.href = '/m/late/manifest.webmanifest'; document.head.append(l); }, 300)</script>`,
  written: '<link rel="manifest" crossorigin="use-credentials" href="/m/written/manifest.webmanifest">',
  plain: '<link rel="manifest" href="/m/plain/manifest.webmanifest">',
};
const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const [, kind, name] = pathname.split('/');
  if (kind === 'm') {
    const h = request.headers;
    seen.push(`${request.method} ${request.url} cookie=[${h.cookie ?? ''}] mode=${h['sec-fetch-mode']} dest=${h['sec-fetch-dest']} site=${h['sec-fetch-site']} origin=${h.origin} referer=${h.referer}`);
    const known = /lax=/.test(h.cookie ?? '');
    response.writeHead(known ? 200 : 401, { 'content-type': 'application/manifest+json', 'cache-control': 'private, no-store' });
    response.end(JSON.stringify({ name, start_url: `/page/${name}`, scope: '/page/', display: 'standalone', icons: [{ src: `/icon/${name}.png`, sizes: '192x192', type: 'image/png' }] }));
    return;
  }
  if (kind === 'icon') { seen.push(`GET ${request.url}`); response.writeHead(404); response.end(); return; }
  if (kind !== 'page') { response.writeHead(204); response.end(); return; }
  const at = `; Path=/m/${name}; HttpOnly`;
  response.writeHead(200, { 'content-type': 'text/html', 'set-cookie': [`lax=1${at}; SameSite=Lax`, `strict=1${at}; SameSite=Strict`, `bare=1${at}`] });
  response.end(`<!doctype html><html><head><title>${name}</title>${LINKS[name]}</head><body><main>${name}</main></body></html>`);
});
await new Promise((done) => server.listen(4555, done));

const browser = await webkit.launch();
console.log('PROBE engine', browser.version());
for (const name of Object.keys(LINKS)) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on('console', (m) => console.log(`PROBE ${name} console ${m.type()}: ${m.text()} @ ${m.location().url}`));
  for (const visit of ['first', 'second']) {
    seen.length = 0;
    await page.goto(`http://localhost:4555/page/${name}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    console.log(`PROBE ${name} ${visit} visit: ${seen.length} request(s)`);
    for (const line of seen) console.log(`PROBE   ${line}`);
  }
  const asked = await page.evaluate((url) => fetch(url, { credentials: 'include' }).then((r) => r.status), `/m/${name}/manifest.webmanifest`);
  console.log(`PROBE ${name} asked by the page's own script: ${asked} ${seen.at(-1)}`);
  await context.close();
}
await browser.close();
server.close();
