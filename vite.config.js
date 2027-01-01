import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import handlebars from 'vite-plugin-handlebars';
import { en } from './data/en.js';
import { it } from './data/it.js';
import { ja } from './data/ja.js';
import { explain } from './data/keys.js';
import { critters, foods, links, shots, site } from './data/shared.js';

const root = import.meta.dirname;
const keys = JSON.parse(readFileSync(resolve(root, 'data/keys.json'), 'utf8'));
/** The version of the game whose keys a page explains. */
const versions = { home: 'web', 'amiga-play': 'amiga', 'msx-play': 'msx' };
const names = ['home', 'amiga', 'msx', 'privacy'];
const files = {
  home: 'index.html',
  amiga: 'amiga.html',
  msx: 'msx.html',
  privacy: 'privacy.html',
  'amiga-play': 'amiga/play.html',
  'msx-play': 'msx/play.html'
};

/** The address of a player, whose folder is named after its content (scripts/players.mjs). */
const player = (machine) => {
  let folders = [];
  try {
    folders = readdirSync(resolve(root, 'public/players', machine));
  } catch {}
  if (folders.length !== 1) throw new Error('The players are not there: run pnpm players');
  return `/players/${machine}/${folders[0]}/`;
};

const platforms = {
  home: 'Web browser',
  amiga: 'Amiga 1200',
  msx: 'MSX2+ (V9968)'
};

/** What search engines read about the game on this page. */
const structured = (words, name) => {
  if (!platforms[name]) return null;
  const { title, description } = words.pages[name];
  const page = site + words.paths[name];
  const game = {
    '@type': 'VideoGame',
    name: 'Dinoshark',
    description,
    url: page,
    image: `${site}/${social(name)}`,
    inLanguage: words.lang,
    genre: 'Platform',
    gamePlatform: platforms[name],
    playMode: 'SinglePlayer',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 7 },
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }
  };
  const trail = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Dinoshark', item: site + words.paths.home },
      { '@type': 'ListItem', position: 2, name: title, item: page }
    ]
  };
  const graph = name === 'home' ? [game] : [game, trail];
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  return json.replaceAll('<', '\\u003c');
};

/** The picture that goes with a link to the page. */
const social = (name) => {
  const [machine] = name.split('-');
  return shots[machine] ? `og-${machine}.jpg` : 'og.jpg';
};

/** The languages that have the page. */
const speaking = (name) => [en, it, ja].filter(({ pages }) => pages[name]);

/** What a page's template sees: its words, the ones shared by its language, and its translations. */
const context = (words, name) => ({
  ...words,
  ...words.pages[name],
  name,
  isHome: name === 'home',
  isPlay: name.endsWith('-play'),
  og: social(name),
  structured: structured(words, name),
  path: words.paths[name],
  others: speaking(name)
    .filter((other) => other !== words)
    .map(({ lang, label, paths }) => ({ lang, label, path: paths[name] })),
  defaultPath: en.paths[name],
  site,
  links,
  shot: shots[name],
  ...(shots[name] && {
    playPath: words.paths[`${name}-play`],
    siblingPath: words.paths[name === 'amiga' ? 'msx' : 'amiga']
  }),
  ...(name.endsWith('-play') && {
    player: player(name.split('-')[0]),
    about: words.paths[name.split('-')[0]]
  }),
  ...(versions[name] && { keys: explain(keys, versions[name], words.keyboard) }),
  foods: foods.map((food) => ({ ...food, name: words.foods[food.id] })),
  critters: critters.map((id) => ({ id, name: words.critters[id] }))
});

const pages = {
  '/404.html': { ...en, italian: it.notFound }
};
for (const name of Object.keys(files)) {
  for (const words of speaking(name)) {
    pages[`/${words === en ? '' : `${words.lang}/`}${files[name]}`] = context(words, name);
  }
}

const seoFiles = () => ({
  name: 'seo-files',
  applyToEnvironment: ({ name }) => name === 'client',
  generateBundle() {
    const urls = names.flatMap((name) => {
      const alternates = speaking(name)
        .map(
          ({ lang, paths }) =>
            `<xhtml:link rel="alternate" hreflang="${lang}" href="${site}${paths[name]}"/>`
        )
        .join('');
      return speaking(name).map(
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
