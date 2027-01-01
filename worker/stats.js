// POST /api/stats: takes a page's anonymous note and writes it to Workers Analytics Engine. It
// never reads the address, the browser or cookies, and refuses a note with anything else in it.
const ORIGIN = 'https://dinoshark.keepcalm.fun';
const MOST_BYTES = 256;

const RULES = {
  v: (value) => value === 1,
  page: (value) => ['home', 'amiga', 'msx', 'privacy', 'amiga-play', 'msx-play'].includes(value),
  lang: (value) => ['en', 'it', 'ja'].includes(value),
  play: (value) => typeof value === 'boolean',
  more: (value) => typeof value === 'boolean'
};

/** The note in `text`, or null unless it has exactly the expected fields with allowed values. */
export function validate(text) {
  let note;
  try {
    note = JSON.parse(text);
  } catch {
    return null;
  }
  if (note === null || typeof note !== 'object') return null;
  const fields = Object.keys(RULES);
  if (Object.keys(note).length !== fields.length) return null;
  const valid = fields.every((field) => Object.hasOwn(note, field) && RULES[field](note[field]));
  return valid ? note : null;
}

const answer = (status, headers = {}) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function onStats(request, env) {
  if (request.method !== 'POST') return answer(405, { Allow: 'POST' });
  if (request.headers.get('Origin') !== ORIGIN) return answer(403);
  // With no length, or too long, the body is not even read.
  const length = Number(request.headers.get('Content-Length') ?? NaN);
  if (!(length <= MOST_BYTES)) return answer(413);
  if (request.headers.get('DNT') === '1' || request.headers.get('Sec-GPC') === '1') {
    return answer(204);
  }
  const note = validate(await request.text());
  if (note === null) return answer(400);
  env.STATS.writeDataPoint({
    indexes: ['site'],
    blobs: [note.page, note.lang],
    doubles: [Number(note.play), note.v, Number(note.more)]
  });
  return answer(204);
}
