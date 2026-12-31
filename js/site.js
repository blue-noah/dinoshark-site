import { eat, lullaby, play, save } from './sounds.js';
import { count } from './stats.js';

/** Plays an element's CSS animation from the start, even while it is running. */
const again = (element) => {
  element.classList.remove('is-pressed');
  void element.offsetWidth;
  element.classList.add('is-pressed');
};

document.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  const { colour, critter } = button.dataset;
  if (colour) {
    play(eat(colour));
    again(button);
  } else if (critter) {
    const nice = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', nice);
    if (nice) play(save);
    again(button);
  } else if ('lullaby' in button.dataset) {
    play(lullaby);
    again(button);
  }
});

count(document);
