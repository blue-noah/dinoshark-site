# The players

What `/amiga/play` and `/msx/play` put in a frame: a free emulator with the game in it. Each is a program of its own, separate from the site.

Nothing is compiled here. `pnpm players` downloads the four files of [`players.json`](players.json), checks each against its SHA-256, keeps them in `~/.cache/dinoshark-site`, and writes the players in `public/players/`. An emulator is built again only to move to a new version: a new release, and its address and checksum in `players.json`.

## Amiga: Copperline 1.5.0

- [Copperline](https://github.com/CopperlineHQ/Copperline), GPL-3.0-or-later, commit `40152451c2c93ea3ebcaeeb5d2a05802053fb485`. Its web build is the official one, from commit `416e756baeff0f8730edb953e505fdd8c4080253` of its website.
- The boot ROM is the free AROS one that comes with it (AROS Public License 1.1).
- Two changes to its player page, made by [`scripts/players.mjs`](../scripts/players.mjs), which is their source: the virtual floppy drive runs at turbo speed, because at the real one the title takes about 27 seconds; and the buttons a player does not need are hidden.

## MSX: webBlueMSX+

- [webBlueMSX+](https://github.com/fuujii256/WebBlueMSX-Plus), GPL-2.0-or-later, commit `7466d1f23cdacd93e3a1a6050a5a96b28c787ae5`, compiled with Emscripten 7.0.3. It emulates an MSX with the V9968, and boots with the free C-BIOS.
- The page around it is [`msx/index.html`](msx/index.html), under the same licence.
- Its complete source is published beside the player, as `player-source.tar.xz`, without the folder `blueMSXnano`, which the player does not use and which holds a ROM with no licence.
