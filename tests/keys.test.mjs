import assert from 'node:assert/strict';
import { test } from 'node:test';
import { en } from '../data/en.js';
import { it } from '../data/it.js';
import { ja } from '../data/ja.js';
import { explain } from '../data/keys.js';

const walk = [
  ['←', '→'],
  ['A', 'D']
];
const jump = [['Space'], ['Enter']];
const keys = {
  msx: { walk, choose_difficulty: walk, jump, start: jump, sound: [['M']], yes: [['Y']] }
};

test('a version shows only the actions it has, with the names of its keys in that language', () => {
  const lines = explain(keys, 'msx', it.keyboard);
  assert.deepEqual(
    lines.map(({ ways }) => ways),
    [walk, [['Spazio'], ['Invio']], [['M']]]
  );
  assert.equal(lines[2].does, it.keyboard.does.sound);
});

test('every language has words for the same actions', () => {
  const actions = Object.keys(en.keyboard.does);
  for (const { keyboard } of [it, ja]) assert.deepEqual(Object.keys(keyboard.does), actions);
});

test('a line that speaks of two actions stops the build when their keys part', () => {
  const changed = { msx: { ...keys.msx, start: [['Enter']] } };
  assert.throws(() => explain(changed, 'msx', en.keyboard), /jump and start/);
});

test('without the keys of the release the build says what to run', () => {
  assert.throws(() => explain({}, 'web', en.keyboard), /pnpm players/);
});
