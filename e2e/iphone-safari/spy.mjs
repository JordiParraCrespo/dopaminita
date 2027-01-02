/**
 * TEMPORARY: what the pages do inside the simulated iPhone, where nobody can
 * look. Stands between it and the web, puts a script in every page, and writes
 * down what that says.
 */
import { request as ask, createServer } from 'node:http';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

// A busy Mac takes longer than the quarter of a second Node gives each address.
setDefaultAutoSelectFamilyAttemptTimeout(10_000);

const [port, behind] = process.argv.slice(2).map(Number);
const PORT = 3009;

function spy(port) {
  const me = `${navigator.standalone ? 'installed' : 'browser'}-${Math.random().toString(36).slice(2, 5)}`;
  const queue = [];
  let isSending = false;
  // One after the other, and again until it arrives: an image, which is not what is being watched.
  const send = () => {
    if (isSending || queue.length === 0) return;
    isSending = true;
    const image = new Image();
    const done = (hasArrived) => () => {
      image.onload = null;
      image.onerror = null;
      clearTimeout(late);
      if (hasArrived) queue.shift();
      isSending = false;
      setTimeout(send, hasArrived ? 0 : 1000);
    };
    const late = setTimeout(done(false), 5000);
    image.onload = done(true);
    image.onerror = done(false);
    image.src = `http://localhost:${port}/?${encodeURIComponent(queue[0])}&${Date.now()}`;
  };
  const say = (...words) => {
    const at = new Date().toISOString().slice(11, 23);
    queue.push(
      `${at} ${me} ${location.pathname.slice(0, 7)} ${document.visibilityState} ${navigator.onLine ? 'online' : 'OFFLINE'} ${words.join(' ')}`,
    );
    send();
  };
  say('opened', navigator.userAgent);
  for (const name of ['visibilitychange', 'freeze', 'resume'])
    document.addEventListener(name, () => say(`* ${name}`));
  for (const name of ['pageshow', 'pagehide', 'focus', 'blur', 'online', 'offline'])
    window.addEventListener(name, () => say(`* ${name}`));
  window.addEventListener('error', (event) => say('ERROR', event.message));
  window.addEventListener('unhandledrejection', (event) => say('REJECTED', String(event.reason)));

  const real = window.fetch;
  let count = 0;
  window.fetch = async (input, init) => {
    const number = ++count;
    const { pathname } = new URL(
      input instanceof Request ? input.url : String(input),
      location.href,
    );
    const started = Date.now();
    const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
    say(`fetch ${number}`, method, pathname.replace(/[0-9a-f-]{36}/g, ':id'));
    try {
      const response = await real(input, init);
      say(`fetch ${number} answered`, response.status, `in ${Date.now() - started} ms`);
      return response;
    } catch (error) {
      say(`fetch ${number} FAILED`, error.name, error.message, `in ${Date.now() - started} ms`);
      throw error;
    }
  };
  if (window.PushManager) {
    const subscribe = PushManager.prototype.subscribe;
    PushManager.prototype.subscribe = async function (...options) {
      const state = () => this.permissionState(...options).catch((e) => `${e.name} ${e.message}`);
      say('subscribes', Notification.permission, await state());
      for (let attempt = 1; ; attempt++) {
        try {
          const made = await subscribe.apply(this, options);
          say('subscribed', new URL(made.endpoint).host);
          return made;
        } catch (error) {
          say('NOT SUBSCRIBED', error.name, error.message, Notification.permission, await state());
          if (attempt === 6) throw error;
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
    };
  } else say('has no PushManager');
  setInterval(() => say('.'), 10_000);
}

createServer((request, response) => {
  const { method, url } = request;
  const headers = { ...request.headers, 'accept-encoding': 'identity' };
  const passed = ask({ host: 'localhost', port: behind, method, path: url, headers }, (answer) => {
    if (url.includes('.webmanifest')) {
      const { cookie, 'sec-fetch-dest': dest, 'user-agent': agent } = request.headers;
      const at = new Date().toISOString().slice(11, 23);
      console.log(`${at} MANIFEST ${answer.statusCode} ${cookie ? 'with a cookie' : 'WITHOUT a cookie'} code=${url.includes('?from=')} dest=${dest} ${agent}`);
    }
    const isPage = answer.headers['content-type']?.startsWith('text/html');
    if (!isPage) {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
      return;
    }
    const { 'content-length': _, etag: __, ...kept } = answer.headers;
    // The page's own policy, and the script and the pictures of this one.
    kept['content-security-policy'] = kept['content-security-policy']?.replace(
      "img-src 'self' data:",
      `script-src 'self' 'unsafe-inline'; img-src 'self' data: http://localhost:${PORT}`,
    );
    const parts = [];
    answer.on('data', (part) => parts.push(part));
    answer.on('end', () => {
      response.writeHead(answer.statusCode, kept);
      const html = Buffer.concat(parts).toString();
      response.end(html.replace('<head>', `<head><script>(${spy})(${PORT})</script>`));
    });
  });
  passed.on('error', (error) => {
    console.log('LOST', method, url, error.message);
    response.writeHead(502).end(error.message);
  });
  request.pipe(passed);
}).listen(port);

const DOT = Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', 'base64');
createServer((request, response) => {
  const said = request.url.split('&')[0].slice(2);
  if (said) console.log(decodeURIComponent(said));
  response.writeHead(200, { 'content-type': 'image/gif', 'cache-control': 'no-store' }).end(DOT);
}).listen(PORT);
