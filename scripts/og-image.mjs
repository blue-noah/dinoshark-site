// The social picture and the touch icon, taken from the built site: pnpm build && pnpm og
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withSite } from './serve.mjs';

await withSite(async (base) => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    locale: 'en-GB',
    viewport: { width: 1200, height: 630 },
    reducedMotion: 'reduce',
    bypassCSP: true
  });
  await page.goto(base, { waitUntil: 'load' });
  await page.addStyleTag({
    content:
      '.lang, .scene .start { display: none } body { padding: 1rem } .scene { --height: calc(100vh - 2rem) !important }'
  });
  await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 84 });
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await icon.setContent(
    `<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${await readFile('public/favicon.svg', 'utf8')}`
  );
  await icon.screenshot({ path: 'public/apple-touch-icon.png' });
  await browser.close();
});
process.exit();
