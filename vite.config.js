import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import handlebars from 'vite-plugin-handlebars';
import { en } from './data/en.js';
import { it } from './data/it.js';
import { critters, foods, links, shots, site } from './data/shared.js';

const root = import.meta.dirname;
const names = ['home', 'amiga', 'msx', 'privacy'];
const files = { home: 'index.html', amiga: 'amiga.html', msx: 'msx.html', privacy: 'privacy.html' };

/** What a page's template sees: its words, the ones shared by its language, and its other half. */
const context = (words, other, name) => ({
  ...words,
  ...words.pages[name],
  name,
  isHome: name === 'home',
  path: words.paths[name],
  other: { ...words.other, path: other.paths[name] },
  defaultPath: en.paths[name],
  site,
  links,
  shot: shots[name],
  foods: foods.map((food) => ({ ...food, name: words.foods[food.id] })),
  critters: critters.map((id) => ({ id, name: words.critters[id] }))
});

const pages = {
  '/404.html': { ...en, italian: it.notFound }
};
for (const name of names) {
  pages[`/${files[name]}`] = context(en, it, name);
  pages[`/it/${files[name]}`] = context(it, en, name);
}

const seoFiles = () => ({
  name: 'seo-files',
  applyToEnvironment: ({ name }) => name === 'client',
  generateBundle() {
    const urls = names.flatMap((name) => {
      const alternates = [en, it]
        .map(
          ({ lang, paths }) =>
            `<xhtml:link rel="alternate" hreflang="${lang}" href="${site}${paths[name]}"/>`
        )
        .join('');
      return [en, it].map(
        ({ paths }) => `<url><loc>${site}${paths[name]}</loc>${alternates}</url>`
      );
    });
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`
    });
    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`
    });
  }
});

// The pages have one inline script, which picks the language: the policy allows that and no other.
const contentSecurityPolicy = () => ({
  name: 'content-security-policy',
  apply: 'build',
  applyToEnvironment: ({ name }) => name === 'client',
  async writeBundle({ dir }, bundle) {
    const html = await Promise.all(
      Object.keys(bundle)
        .filter((name) => name.endsWith('.html'))
        .map((name) => readFile(resolve(dir, name), 'utf8'))
    );
    const scripts = [...html.join('').matchAll(/<script>(.*?)<\/script>/gs)].map(
      ([, text]) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`
    );
    const file = resolve(dir, '_headers');
    const headers = await readFile(file, 'utf8');
    await writeFile(
      file,
      headers.replace(/(?<=script-src 'self' )INLINE_SCRIPTS/, [...new Set(scripts)].join(' '))
    );
  }
});

// The game is another Worker, so it is not here while developing: Play goes to the published one.
const publishedGame = () => ({
  name: 'published-game',
  configureServer({ middlewares }) {
    middlewares.use('/play/', (_, response) => {
      response.writeHead(302, { Location: `${site}/play/` }).end();
    });
  }
});

export default defineConfig({
  plugins: [
    cloudflare(),
    publishedGame(),
    seoFiles(),
    contentSecurityPolicy(),
    handlebars({ partialDirectory: resolve(root, 'templates'), context: (page) => pages[page] })
  ],
  build: {
    // The CSS ships as written, native nesting included.
    cssTarget: ['chrome120', 'edge120', 'firefox117', 'safari17.2'],
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false }
  },
  // The pages only: the Worker, the other thing built here, has its own entry.
  environments: {
    client: {
      build: {
        rolldownOptions: { input: Object.keys(pages).map((page) => resolve(root, page.slice(1))) }
      }
    }
  }
});
