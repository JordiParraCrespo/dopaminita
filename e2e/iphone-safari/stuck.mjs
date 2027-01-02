/**
 * TEMPORARY: what a browser does with a script that was lost on the way once,
 * and is there again. The pages walk through it by themselves and say how it went.
 */
import { createServer } from 'node:http';

const PRELOADS = {
  none: '',
  modulepreload: '<link rel="modulepreload" crossorigin href="FILE">',
  preload: '<link rel="preload" as="script" crossorigin href="FILE">',
  'a script': '<script type="module" crossorigin src="FILE"></script>',
  'an import': '<script>import("FILE").catch(() => {})</script>',
};
const LOSSES = ['cut', '502'];
const scenes = Object.keys(PRELOADS).flatMap((preload) =>
  ['import()', 'static'].flatMap((how) => LOSSES.map((loss) => ({ preload, how, loss }))),
);
const state = scenes.map(() => ({ phase: 1, said: [], asked: [0, 0, 0, 0] }));

/** Runs in the page. Phase 1: the file is lost. 2: reloaded, and it is there. 3: fetched by hand, and reloaded. */
async function walk(id, how, file, count) {
  const say = (path) => fetch(path, { cache: 'no-store' }).then((answer) => answer.text());
  const attempt = () =>
    how === 'static'
      ? new Promise((done) => {
          const script = document.createElement('script');
          script.type = 'module';
          script.src = `/main/${id}.js?${Math.random()}`;
          script.onload = () => done('ok');
          script.onerror = () => done('LOST');
          document.head.append(script);
        })
      : import(file).then(
          () => 'ok',
          () => 'LOST',
        );
  const phase = Number(await say(`/phase/${id}`));
  // What the page asked for ahead has ended by then, one way or the other.
  await new Promise((done) => setTimeout(done, 400));
  const went = await attempt();
  if (phase === 1) await say(`/net/${id}/back`);
  await say(`/said/${id}/${encodeURIComponent(went)}`);
  if (phase === 1 || (phase === 2 && went !== 'ok')) {
    if (phase === 2) await fetch(file, { cache: 'reload' }).catch(() => {});
    await say(`/phase/${id}/${phase + 1}`);
    location.reload();
  } else if (id + 1 < count) location.href = `/scene/${id + 1}`;
  else await say('/done');
}

createServer((request, response) => {
  const [, what, which, value] = new URL(request.url, 'http://localhost').pathname.split('/');
  const id = Number.parseInt(which ?? '0', 10);
  const scene = scenes[id];
  const now = state[id];
  const send = (body, type = 'text/plain') =>
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
  if (what === 'file') {
    now.asked[now.isBack ? now.phase : 0]++;
    if (!now.isBack && scene.loss === 'cut') return request.socket.destroy();
    if (!now.isBack) return response.writeHead(502, { 'cache-control': 'no-store' }).end();
    return response
      .writeHead(200, {
        'content-type': 'text/javascript',
        'cache-control': 'public, max-age=31536000, immutable',
      })
      .end('export default 1;');
  }
  if (what === 'main') return send(`import '/file/${id}.js';`, 'text/javascript');
  if (what === 'net') {
    now.isBack = true;
    return send('ok');
  }
  if (what === 'said') {
    now.said.push(decodeURIComponent(value));
    return send('ok');
  }
  if (what === 'phase') {
    if (value) now.phase = Number(value);
    return send(String(now.phase));
  }
  if (what === 'done') {
    console.log(`STUCK ${request.headers['user-agent']}`);
    for (const [at, { preload, how, loss }] of scenes.entries()) {
      const { said, asked } = state[at];
      console.log(
        `STUCK ${preload.padEnd(13)} ${how.padEnd(8)} ${loss.padEnd(3)} | lost: ${said[0]} | reloaded: ${said[1]} (asked ${asked[2]}x)${said[2] ? ` | fetched by hand and reloaded: ${said[2]}` : ''}`,
      );
    }
    send('ok');
    return setTimeout(() => process.exit(0), 500);
  }
  if (what === 'scene' || what === '') {
    const file = `/file/${id}.js`;
    return send(
      `<!doctype html><title>${id}</title>${PRELOADS[scene.preload].replace('FILE', file)}<body>${id}<script>(${walk})(${id}, ${JSON.stringify(scene.how)}, ${JSON.stringify(file)}, ${scenes.length})</script>`,
      'text/html',
    );
  }
  return response.writeHead(404).end();
}).listen(3020);
