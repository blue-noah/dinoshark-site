// The keys of each version come from the game itself: data/keys.json is a file of its release, which
// pnpm players downloads. Here they meet the words of a language.

/** What the pages explain, in this order. An action that a version does not have is left out. */
const explained = ['walk', 'jump', 'open_map', 'sound', 'open_settings', 'to_title', 'quit'];

/** Actions told in the same line as another: they must have its keys. */
const together = { walk: 'choose_difficulty', jump: 'start' };

/** The lines for a version: what an action does, and every way to ask for it. */
export const explain = (keys, platform, words) => {
  const table = keys[platform];
  if (!table) throw new Error(`data/keys.json has no ${platform}: run pnpm players`);
  return explained
    .filter((action) => table[action])
    .map((action) => {
      const other = together[action];
      if (other && JSON.stringify(table[other]) !== JSON.stringify(table[action])) {
        throw new Error(`${platform}: ${action} and ${other} no longer share their keys`);
      }
      const ways = table[action].map((way) => way.map((key) => words.names[key] ?? key));
      return { does: words.does[action], ways };
    });
};
