// Puts the two players in public/players/: pnpm players
// It compiles nothing: it downloads the files of players/players.json, checks them and packs them.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = resolve(import.meta.dirname, '..');
const cache = process.env.PLAYERS_CACHE ?? join(homedir(), '.cache/dinoshark-site');
const out = join(root, 'public/players');

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The path of a file of players.json, from the cache or from its release. */
async function fetched({ file, from, sha256: expected }) {
  const path = join(cache, file);
  const kept = await readFile(path).catch(() => null);
  if (kept && sha256(kept) === expected) return path;
  const answer = await fetch(from + file);
  if (!answer.ok) throw new Error(`${from + file}: ${answer.status}`);
  const bytes = Buffer.from(await answer.arrayBuffer());
  const found = sha256(bytes);
  if (found !== expected) throw new Error(`${file}: its SHA-256 is ${found}, not ${expected}`);
  await writeFile(`${path}.new`, bytes);
  await rename(`${path}.new`, path);
  return path;
}

/** Changes `file`, where `from` must be exactly once: a new version may have moved it. */
async function change(file, from, to) {
  const text = await readFile(file, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`${file}: "${from}" is not there once`);
  await writeFile(
    file,
    text.replace(from, () => to)
  );
}

/** Moves a folder under a name made from its content, so that browsers can keep it for good. */
async function publish(folder, name) {
  const hash = createHash('sha256');
  const files = await readdir(folder, { recursive: true, withFileTypes: true });
  const paths = files.filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
  for (const path of paths.sort()) {
    hash.update(path.slice(folder.length)).update(await readFile(path));
  }
  await cp(folder, join(out, name, hash.digest('hex').slice(0, 16)), { recursive: true });
}

async function amiga(work, { copperline, disk }) {
  const kit = join(work, 'copperline');
  const page = join(work, 'amiga');
  await Promise.all([mkdir(kit), mkdir(page)]);
  await run('tar', ['-xzf', copperline, '-C', kit]);
  const www = join(kit, 'crates/copperline-web/www');
  // The two changes that players/README.md describes.
  const volume = 'machine.set_volume_percent(Number(volume.value));';
  await change(join(www, 'kit-player.js'), volume, `${volume}\n    machine.set_floppy_speed(0);`);
  const hidden = '#cl-joy, #cl-export, #cl-import, #cl-shot, #cl-fire2';
  await change(
    join(www, 'kit-shell.html'),
    'button[hidden], label[hidden] { display: none; }',
    `button[hidden], label[hidden], ${hidden} { display: none; }`
  );
  await cp(join(root, 'players/amiga/dinoshark.toml'), join(work, 'dinoshark.toml'));
  // publish-web needs Python 3.11: on a Mac, where python3 is older, uv brings one.
  const python = process.env.PYTHON
    ? [process.env.PYTHON]
    : ['uv', 'run', '--quiet', '--no-project', '--python', '3.14', 'python'];
  await run(python[0], [
    ...python.slice(1),
    join(kit, 'tools/publish-web'),
    ...['--manifest', join(work, 'dinoshark.toml'), '--payload', disk, '--skip-build'],
    // The game reads the keyboard by itself.
    ...['--joystick', 'off', '--out', join(page, 'index.html')],
    ...['--source-url', 'https://github.com/blue-noah/dinoshark-site/tree/main/players']
  ]);
  await publish(page, 'amiga');
}

async function msx(work, { webbluemsx, cartridge }) {
  await run('tar', ['-xzf', webbluemsx, '-C', work]);
  const page = join(work, 'webbluemsx');
  await cp(join(root, 'players/msx/index.html'), join(page, 'index.html'));
  await cp(cartridge, join(page, 'dinoshark.rom'));
  await publish(page, 'msx');
}

await mkdir(cache, { recursive: true });
const pins = JSON.parse(await readFile(join(root, 'players/players.json'), 'utf8'));
const files = Object.fromEntries(
  await Promise.all(Object.entries(pins).map(async ([name, pin]) => [name, await fetched(pin)]))
);
const work = await mkdtemp(join(tmpdir(), 'players-'));
try {
  await rm(out, { recursive: true, force: true });
  await Promise.all([
    amiga(work, files),
    msx(work, files),
    cp(files.keys, join(root, 'data/keys.json'))
  ]);
} finally {
  await rm(work, { recursive: true, force: true });
}
