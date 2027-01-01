import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVisit, silent } from '../js/stats.js';
import { onStats, validate } from '../worker/stats.js';

const note = { v: 1, page: 'home', lang: 'en', play: false, more: false };

test('a visit is told once, with whether Play was pressed', () => {
  const sent = [];
  const visit = createVisit({ page: 'home', lang: 'it', send: (n) => sent.push(n) });
  visit.play();
  visit.leave();
  visit.leave();
  assert.deepEqual(sent, [{ v: 1, page: 'home', lang: 'it', play: true, more: false }]);
});

test('Play pressed after coming back is told too, without a second visit', () => {
  const sent = [];
  const visit = createVisit({ page: 'home', lang: 'en', send: (n) => sent.push(n) });
  visit.leave();
  visit.leave();
  visit.play();
  visit.leave();
  visit.play();
  visit.leave();
  assert.deepEqual(sent, [note, { ...note, play: true, more: true }]);
});

test('what the page sends is what the Worker accepts', () => {
  createVisit({
    page: 'amiga',
    lang: 'en',
    send: (n) => assert.deepEqual(validate(JSON.stringify(n)), n)
  }).leave();
});

test('who asks not to be followed is silent', () => {
  assert.equal(silent({ doNotTrack: '1' }), true);
  assert.equal(silent({ globalPrivacyControl: true }), true);
  assert.equal(silent({ webdriver: true }), true);
  assert.equal(silent({ doNotTrack: null, webdriver: false }), false);
});

test('a note with anything missing, wrong or extra is refused', () => {
  for (const bad of [
    'no',
    'null',
    '[]',
    '{}',
    JSON.stringify({ ...note, page: 'other' }),
    JSON.stringify({ ...note, lang: 'fr' }),
    JSON.stringify({ ...note, play: 1 }),
    JSON.stringify({ ...note, more: 1 }),
    JSON.stringify({ ...note, name: 'x' })
  ]) {
    assert.equal(validate(bad), null, bad);
  }
});

async function send(body, headers = {}, method = 'POST') {
  const written = [];
  const request = new Request('https://dinoshark.keepcalm.fun/api/stats', {
    method,
    headers: {
      Origin: 'https://dinoshark.keepcalm.fun',
      ...(body && { 'Content-Length': String(body.length) }),
      ...headers
    },
    body
  });
  const response = await onStats(request, { STATS: { writeDataPoint: (p) => written.push(p) } });
  return { status: response.status, written };
}

test('a good note is written, and only its fields', async () => {
  assert.deepEqual(await send(JSON.stringify({ ...note, play: true })), {
    status: 204,
    written: [{ indexes: ['site'], blobs: ['home', 'en'], doubles: [1, 1, 0] }]
  });
});

test('everything else writes nothing', async () => {
  const good = JSON.stringify(note);
  for (const [status, ...args] of [
    [405, undefined, {}, 'GET'],
    [403, good, { Origin: 'https://example.com' }],
    [413, 'x'.repeat(300)],
    [400, '{}'],
    [204, good, { DNT: '1' }],
    [204, good, { 'Sec-GPC': '1' }]
  ]) {
    assert.deepEqual(await send(...args), { status, written: [] });
  }
});
