// The anonymous count: one note per visit, when the page closes or goes to the background. It says
// which page, in which language, and whether Play was pressed. No cookie and no identifier.

/** Who asks not to be followed sends nothing; nor does a browser driven by a program. */
export const silent = (navigator) =>
  navigator.doNotTrack === '1' ||
  navigator.globalPrivacyControl === true ||
  navigator.webdriver === true;

/** One note at most: `leave` sends it the first time and then stays quiet. */
export function createVisit({ page, lang, send }) {
  let play = false;
  let sent = false;
  return {
    play() {
      play = true;
    },
    leave() {
      if (sent) return;
      sent = true;
      send({ v: 1, page, lang, play });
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
