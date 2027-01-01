# dinoshark-site

The site around [Dinoshark](https://github.com/blue-noah/dinoshark-game), a platformer for five-year-olds: what it is, where to play it, the Amiga and MSX versions in the works, which play in free emulators, and what the statistics count. In English at `/` and in Italian at `/it/`; the MSX pages also in Japanese, at `/ja/msx`. Static pages built with Vite, and a small Cloudflare Worker for the statistics and the 404s.

```sh
pnpm install
pnpm players               # the emulators with the games: needed once, before dev and build
pnpm dev
pnpm test                  # the statistics
pnpm build && pnpm smoke   # the site in three browsers, served by its Worker
pnpm build && pnpm og      # retake the social picture and the touch icon
```

## Where things are

- `data/en.js`, `data/it.js`: the words. `data/shared.js`: addresses, foods and critters.
- `templates/`: one file per page, and the parts they share. `css/site.css`: all of the style.
- `players/`: the emulators of `/amiga/play` and `/msx/play`, downloaded ready and checked. A new disk or cartridge is a new `retro-N` release of the game, and its checksum in `players/players.json`. The same release brings `keys.json`, the keys that the pages explain.
- `js/`: the sounds, computed as the game computes them, and the anonymous count.
- `worker/`: what answers `/api/stats` and what does not exist.
- `img/`: drawings and pictures from the game. `img/logo.svg` puts together the letters of its title screen.

## Publishing

The site is the Worker `dinoshark-site` on `dinoshark.keepcalm.fun`, described in `cloudflare.config.ts` and published with `cf`. The game, published by its own repository, is under `/play/`. The `ci` workflow publishes every merge into `main` once the repository has the variable `CLOUDFLARE_ACCOUNT_ID` and the secret `CLOUDFLARE_API_TOKEN`. The build is made once: what is tested is what is published.

`public/sw.js` throws away the copies that the game's service worker left when the game was at the root.

## Statistics

One note per visit: which page, in which language, whether Play was pressed. If Play is pressed after the page has been in the background, a second note says so, marked `more`: visits are the notes without it. No cookies and no identifiers, and nothing at all with Do Not Track or Global Privacy Control on. The notes go to the Workers Analytics Engine dataset `dinoshark_site`.

## License

All rights reserved, except the fonts: see [LICENSE.md](LICENSE.md).
