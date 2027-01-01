// Smoke test of the built site in Chromium, Firefox and WebKit: pnpm build && pnpm smoke
import { chromium, firefox, webkit } from 'playwright';
import { withSite } from './serve.mjs';

const PAGES = ['', 'amiga', 'amiga/play', 'msx', 'msx/play', 'privacy']
  .flatMap((path) => [path, `it/${path}`])
  .concat('ja/msx', 'ja/msx/play');
let failed = false;
// A check that never ends is a failure too.
setTimeout(() => {
  console.log('✗ not finished after two minutes');
  process.exit(1);
}, 120_000).unref();
const report = (ok, message) => {
  console.log(`${ok ? '✓' : '✗'} ${message}`);
  if (!ok) failed = true;
};

async function visit(type, base) {
  const browser = await type.launch();
  const check = (ok, message) => report(ok, `${type.name()} ${message}`);
  const open = async (path, locale = 'en-GB', width = 1280) => {
    const context = await browser.newContext({ locale, viewport: { width, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (error) => check(false, `/${path}: ${error.message}`));
    page.on('console', (m) => m.type() === 'error' && check(false, `/${path}: ${m.text()}`));
    await page.goto(base + path, { waitUntil: 'load' });
    return page;
  };
  const lang = (page) => page.locator('html').getAttribute('lang');

  const look = async (path, width) => {
    const page = await open(path, { it: 'it-IT', ja: 'ja-JP' }[path.slice(0, 2)] ?? 'en-GB', width);
    const name = `/${path} at ${width}px`;
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(!wide, `${name}: nothing sticks out sideways`);
    const missing = await page.evaluate(async () => {
      const images = [...document.images];
      for (const image of images) image.loading = 'eager';
      await Promise.all(
        images.map((i) => i.complete || new Promise((done) => (i.onload = i.onerror = done)))
      );
      // Firefox gives no natural size to an SVG with a viewBox only: decoding tells the truth.
      const bad = [];
      for (const i of images) await i.decode().catch(() => bad.push(i.getAttribute('src')));
      await document.fonts.ready;
      for (const face of document.fonts) if (face.status === 'error') bad.push(face.family);
      return bad;
    });
    check(missing.length === 0, `${name}: pictures and fonts load ${missing.join(' ')}`);
    await page.context().close();
  };
  await Promise.all(PAGES.map((path) => look(path, 360)));
  await Promise.all(PAGES.map((path) => look(path, 1280)));

  const home = await open('');
  const crab = home.locator('[data-critter=crab]');
  await crab.click();
  check(await crab.locator('.critter__nice').isVisible(), 'a hop turns the crab nice');
  await home.locator('[data-colour=red]').first().click();
  await home.locator('[data-lullaby]').click();
  check((await home.locator('.food.is-pressed').count()) === 1, 'a food hops when pressed');
  check((await home.locator('.scene .start').getAttribute('href')) === '/play/', 'Play is there');

  const italian = await open('amiga', 'it-IT');
  await italian.waitForURL('**/it/amiga');
  check((await lang(italian)) === 'it', 'an Italian browser goes to the same page in Italian');
  await italian.locator('.lang').click();
  await italian.waitForURL(`${base}amiga`);
  await italian.reload();
  check((await lang(italian)) === 'en', 'choosing English is remembered');
  const japanese = await open('msx', 'ja-JP');
  await japanese.waitForURL('**/ja/msx');
  check((await lang(japanese)) === 'ja', 'a Japanese browser goes to the MSX page in Japanese');
  check((await lang(await open('', 'ja-JP'))) === 'en', 'and stays in English where there is none');
  // Search engines read the pages with an English browser.
  check((await lang(await open('it/', 'en-US'))) === 'it', 'an English browser can read /it/');
  check((await lang(await open('', 'fr-FR'))) === 'en', 'any other browser stays in English');
  await browser.close();
}

/** The game used to be at the root: its old copies go, those under /play/ stay. */
async function cleanUp(base) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(base);
  const left = await page.evaluate(async () => {
    const cache = await caches.open('dinoshark');
    for (const path of ['/', '/old.wasm', '/play/new.wasm']) {
      await cache.put(path, new Response('copy'));
    }
    await navigator.serviceWorker.register('/sw.js');
    // It cleans up and leaves by itself: when it is gone, it has finished.
    const here = async () => (await navigator.serviceWorker.getRegistrations()).length > 0;
    for (let i = 0; i < 50 && (await here()); i++) await new Promise((r) => setTimeout(r, 100));
    return (await cache.keys()).map(({ url }) => new URL(url).pathname);
  });
  report(left.join() === '/play/new.wasm', `the old service worker's copies go: left ${left}`);
  const workers = await page.evaluate(async () => {
    return (await navigator.serviceWorker.getRegistrations()).length;
  });
  report(workers === 0, 'and it leaves');
  await browser.close();
}

const TITLE = 100;

/** The games in their emulators: each starts, leaves its title when asked, and makes sounds. */
async function emulators(base) {
  const browser = await chromium.launch();
  const game = async (machine, title) => {
    const page = await browser.newPage({ locale: 'en-GB' });
    page.on('pageerror', (error) => report(false, `${machine}: ${error.message}`));
    page.on('console', (m) => {
      if (/Content Security Policy/.test(m.text())) report(false, `${machine}: ${m.text()}`);
    });
    await page.goto(`${base}${machine}/play`, { waitUntil: 'load' });
    const frame = page.frameLocator('iframe');
    const screen = frame.locator('canvas');
    const dots = async () => {
      const png = (await screen.screenshot()).toString('base64');
      return page.evaluate(async (data) => {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes]));
        const context = new OffscreenCanvas(128, 96).getContext('2d');
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, 128, 96);
        return [...new Uint32Array(context.getImageData(0, 0, 128, 96).data.buffer)];
      }, png);
    };
    const colours = async () => new Set(await dots()).size;
    await frame.getByRole('button', { name: 'Start' }).click();
    // The machine's own start screens have a few colours; the title has many more.
    let seen = 0;
    for (let i = 0; i < title && (seen = await colours()) < TITLE; i++) {
      await page.waitForTimeout(1000);
      if (process.env.SHOTS) console.log(`  ${machine} ${i}: ${seen}`);
    }
    report(seen >= TITLE, `${machine}: the title appears, with ${seen} colours`);
    await page.waitForTimeout(1500);
    // The title moves only here and there, so most of its dots stay as they are; the game changes all.
    const before = await dots();
    await page.keyboard.press('Space', { delay: 200 });
    await page.waitForTimeout(8000);
    const after = await dots();
    const same = after.filter((dot, i) => dot === before[i]).length / after.length;
    report(
      same < 0.5,
      `${machine}: Space starts the game, ${Math.round(same * 100)}% is the title`
    );
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${machine}.png` });
    await page.close();
  };
  await Promise.all([game('amiga', 40), game('msx', 30)]);
  await browser.close();
}

async function answers(base) {
  const get = (path) => fetch(new URL(path, base), { redirect: 'manual' });
  for (const file of [
    'sitemap.xml',
    'robots.txt',
    'og.jpg',
    'favicon.svg',
    'apple-touch-icon.png'
  ]) {
    report((await get(file)).ok, `/${file} is there`);
  }
  const html = await (await get('')).text();
  const asset = await get(/\/assets\/[^"]+\.css/.exec(html)[0]);
  const cache = asset.headers.get('cache-control');
  report(cache === 'public, max-age=31536000, immutable', `/assets/ is kept for a year: ${cache}`);
  const page = (await get('')).headers;
  report(page.get('cache-control') === 'no-cache', 'pages are asked for again');
  report(!page.get('content-security-policy').includes('INLINE'), 'the policy is filled in');
  for (const path of ['nothing', 'assets/nothing-12345678.js', 'it/nothing']) {
    const lost = await get(path);
    const right = lost.status === 404 && lost.headers.get('cache-control') === 'no-store';
    report(right && (await lost.text()).includes('/it/'), `/${path} is a 404 nobody keeps`);
  }
  const map = await (await get('sitemap.xml')).text();
  report(
    map.includes('/ja/msx<') && map.includes('/it/msx<') && !map.includes('/play'),
    'the site map has the right pages'
  );
  for (const machine of ['amiga', 'msx']) {
    const play = await (await get(`${machine}/play`)).text();
    report(play.includes('content="noindex"'), `/${machine}/play is not for search engines`);
    const about = await (await get(machine)).text();
    const data = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(about)?.[1];
    report(JSON.parse(data)['@graph'].length === 2, `/${machine} tells search engines what it is`);
    report(
      (await get(/og-\w+\.jpg/.exec(about)[0])).ok,
      `/${machine} has its own picture for links`
    );
    const player = await get(/<iframe src="([^"#]+)/.exec(play)[1]);
    const kept = player.headers.get('cache-control').includes('immutable');
    const policy = player.headers.get('content-security-policy');
    const framed =
      policy.includes("frame-ancestors 'self'") && !policy.includes("ancestors 'none'");
    report(player.ok && kept && framed, `/${machine}/play finds its player`);
  }
  const short = await get('play');
  const target = new URL(short.headers.get('location') ?? '', base).pathname;
  report(short.status === 301 && target === '/play/', '/play leads to /play/');
  const post = await fetch(new URL('api/stats', base), { method: 'POST', body: '{}' });
  report(post.status === 403, 'statistics from elsewhere are refused');
}

await withSite((base) =>
  Promise.all([
    ...[chromium, firefox, webkit].map((type) => visit(type, base)),
    cleanUp(base),
    emulators(base),
    answers(base)
  ])
);
process.exit(failed ? 1 : 0);
