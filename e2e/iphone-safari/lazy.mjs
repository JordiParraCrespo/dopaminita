/**
 * TEMPORARY: how often a browser fetches each file of a first visit on a slow
 * line, for every way in which a page can ask ahead. lazy.mjs <dist> <engine>
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createSecureServer } from 'node:http2';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const [dist, engine, pem] = process.argv.slice(2);
const require = createRequire(join(process.cwd(), 'package.json'));
const LATENCY = 150;
const RUNS = Number(process.env.RUNS ?? 1);
const BYTES_PER_SECOND = 200_000;
const TYPES = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
};
const files = new Map();
for (const at of readdirSync(dist, { recursive: true }))
  if (statSync(join(dist, at)).isFile()) files.set(`/${at}`, readFileSync(join(dist, at)));

// The place in the built helper where the page asks ahead, and what its parts are called there.
const GUARD = /if\(!(\w+)&&navigator\.vendor\.startsWith\([`'"]Apple[`'"]\)\)return;/;
const helper = [...files].find(([, body]) => GUARD.test(body.toString('latin1')))?.[0];
const text = files.get(helper).toString();
const isCss = GUARD.exec(text)[1];
const dep = /,(\w+)=\w+\.pathname\.endsWith|(\w+)\.pathname\.endsWith/.exec(
  text.slice(Math.max(0, GUARD.exec(text).index - 400)),
);
const file = /return \w+\(\w+,(\w+)\.href,\(\)=>\{if/.exec(text)[1];
const script = (more = '') =>
  `Object.assign(document.createElement('script'),{type:'module',crossOrigin:'',src:${file}.href${more}})`;
const WAYS = {
  'nothing ahead': (html) => [html, `if(!${isCss})return;`],
  scripts: (html) => [html, `if(!${isCss})return void document.head.append(${script()});`],
  'scripts, then the page': (html) => [
    html,
    `if(!${isCss})return new Promise(d=>document.head.append(${script(',onload:d,onerror:d')}));`,
  ],
  'import()': (html) => [html, `if(!${isCss})return void import(${file}.href).catch(()=>{});`],
  'fetch(), then the page': (html) => [
    html,
    `if(!${isCss})return fetch(${file}.href).then(r=>r.arrayBuffer()).catch(()=>{});`,
  ],
  'links everywhere': (html) => [
    html.replace(
      /<script type="module" crossorigin src="(\/assets\/(?!index-)[^"]+)"><\/script>/g,
      '<link rel="modulepreload" crossorigin href="$1">',
    ),
    '',
  ],
};
const API = {
  '/api/auth/get-session': 'null',
  preview: JSON.stringify({
    ownerName: 'Alex',
    name: 'Mum',
    character: 'bruna',
    expiresAt: new Date(Date.now() + 864e5).toISOString(),
  }),
};

const packed = new Map();
const pack = (name, body, way) => {
  const key = `${name} ${name.startsWith('/assets/') && name !== helper ? '' : way}`;
  if (!packed.has(key)) packed.set(key, gzipSync(body));
  return packed.get(key);
};

/** One slow line for all that a server sends, as a phone has. */
function serve(way, secure) {
  const asked = new Map();
  const [html, guard] = WAYS[way](files.get('/index.html').toString());
  const own = new Map([
    ['/index.html', Buffer.from(html)],
    [helper, Buffer.from(text.replace(GUARD, () => guard))],
  ]);
  let free = 0;
  const handle = (request, response) => {
    const path = new URL(request.url, 'http://x').pathname;
    const api = path.startsWith('/api/')
      ? (API[path] ?? (path.includes('preview') ? API.preview : null))
      : undefined;
    const name = files.has(path) ? path : '/index.html';
    const body = api === undefined ? (own.get(name) ?? files.get(name)) : Buffer.from(api ?? '{}');
    if (path.endsWith('.js')) asked.set(path, (asked.get(path) ?? 0) + 1);
    const isText = /\.(js|css|html|json)$/.test(name) && api === undefined;
    const sent = isText ? pack(name, body, way) : body;
    const type = api === undefined ? TYPES[name.split('.').pop()] : 'application/json';
    const start = Math.max(Date.now() + LATENCY, free);
    free = start + (sent.length / BYTES_PER_SECOND) * 1000;
    setTimeout(() => {
      response.writeHead(api === null ? 404 : 200, {
        'content-type': type ?? 'application/octet-stream',
        'cache-control': name.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
        ...(isText ? { 'content-encoding': 'gzip' } : {}),
      });
      response.end(sent);
    }, free - Date.now());
  };
  const server = secure
    ? createSecureServer(
        {
          key: readFileSync(`${pem}/key.pem`),
          cert: readFileSync(`${pem}/cert.pem`),
          allowHTTP1: true,
        },
        handle,
      )
    : createServer(handle);
  return new Promise((done) =>
    server.listen(0, () =>
      done({ asked, port: server.address().port, close: () => server.close() }),
    ),
  );
}

const playwright = require('@playwright/test');
const browser = await playwright[engine].launch(
  process.env.CHROME_PATH && engine === 'chromium'
    ? { executablePath: process.env.CHROME_PATH }
    : {},
);
console.log(`LAZY ${engine} ${browser.version()}`);
const PAGES = [
  ['/login', /^Sign in/],
  [`/g/join#${'A'.repeat(43)}`, /hold the key/],
];
for (const secure of [false, true])
  for (const [path, button] of PAGES)
    for (const way of Object.keys(WAYS)) {
      const said = [];
      for (let i = 0; i < RUNS; i++) {
        const server = await serve(way, secure);
        const context = await browser.newContext({
          ignoreHTTPSErrors: true,
          viewport: { width: 390, height: 780 },
        });
        const page = await context.newPage();
        const start = Date.now();
        await page.goto(`${secure ? 'https' : 'http'}://localhost:${server.port}${path}`, {
          waitUntil: 'commit',
        });
        const seen = await page
          .getByRole('button', { name: button })
          .first()
          .waitFor({ timeout: 20_000 })
          .then(
            () => `${Date.now() - start} ms`,
            () => 'NEVER',
          );
        await page.waitForTimeout(700);
        const twice = [...server.asked].filter(([, n]) => n > 1);
        const start_ = new Set(
          [
            ...files
              .get('/index.html')
              .toString()
              .matchAll(/src="(\/assets\/[^"]+\.js)"/g),
          ].map((m) => m[1]),
        );
        said.push(
          `${seen}, ${server.asked.size} files, ${twice.length} twice (${twice.filter(([f]) => start_.has(f)).length} of the start), ${Math.round(twice.reduce((s, [f, n]) => s + gzipSync(files.get(f)).length * (n - 1), 0) / 1000)} KB for nothing`,
        );
        await context.close();
        server.close();
      }
      console.log(
        `LAZY ${secure ? 'h2' : 'h1'} ${path.slice(0, 7).padEnd(7)} ${way.padEnd(24)} ${said.join('  |  ')}`,
      );
    }
await browser.close();
process.exit(0);
