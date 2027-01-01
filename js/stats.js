// The anonymous count: a note when the page closes or goes to the background. It says which
// page, in which language, and whether Play was pressed. No cookie and no identifier.

/** Who asks not to be followed sends nothing; nor does a browser driven by a program. */
export const silent = (navigator) =>
  navigator.doNotTrack === '1' ||
  navigator.globalPrivacyControl === true ||
  navigator.webdriver === true;

/**
 * The first `leave` always sends a note. A later one does only if Play was pressed in the meantime,
 * with `more`, because the visit is already counted.
 */
export function createVisit({ page, lang, send }) {
  let played = false;
  let told = false;
  let counted = false;
  return {
    play() {
      played = true;
    },
    leave() {
      const play = played && !told;
      if (counted && !play) return;
      send({ v: 1, page, lang, play, more: counted });
      counted = true;
      told = played;
    }
  };
}

export function count(document) {
  if (location.hostname !== 'dinoshark.keepcalm.fun' || silent(navigator)) return;
  const { page } = document.body.dataset;
  if (!page) return;
  const visit = createVisit({
    page,
    lang: document.documentElement.lang,
    send: (note) => navigator.sendBeacon('/api/stats', JSON.stringify(note))
  });
  document.addEventListener('click', ({ target }) => {
    if (target.closest('a[href="/play/"]')) visit.play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') visit.leave();
  });
  addEventListener('pagehide', () => visit.leave());
}
