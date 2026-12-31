// The game's own sounds, computed as it computes them (sound.rs in blue-noah/dinoshark-game): a
// sine with a light second harmonic, a quick attack and a soft end.
const PITCH = {
  red: 523.25,
  orange: 587.33,
  yellow: 659.26,
  green: 783.99,
  blue: 880,
  violet: 1046.5
};

const row = (pitches, step, length, volume) =>
  pitches.map((pitch, i) => ({ start: i * step, length, from: pitch, to: pitch, volume }));

/** Munching: two notes around the pitch of the colour. */
export const eat = (colour) => {
  const note = PITCH[colour];
  return [
    { start: 0, length: 0.08, from: note, to: note * 1.12, volume: 0.4 },
    { start: 0.1, length: 0.12, from: note * 1.12, to: note, volume: 0.4 }
  ];
};

/** A hop on a critter's head, then the sparkles of the critter turning nice. */
export const save = [
  { start: 0, length: 0.28, from: 170, to: 520, volume: 0.45 },
  ...row([1568, 2093, 2637], 0.06, 0.14, 0.22)
];

export const lullaby = row([392, 329.63, 392, 261.63], 0.4, 0.6, 0.22);

let audio;

export function play(notes) {
  // Created at the first press: before one, browsers keep it silent.
  audio ??= new AudioContext();
  audio.resume();
  for (const { start, length, from, to, volume } of notes) {
    const begin = audio.currentTime + start;
    const loud = audio.createGain();
    loud.gain.setValueAtTime(0, begin);
    loud.gain.linearRampToValueAtTime(volume, begin + 0.008);
    loud.gain.setTargetAtTime(0, begin + 0.008, length / 3.5);
    loud.connect(audio.destination);
    for (const [times, share] of [
      [1, 0.8],
      [2, 0.2]
    ]) {
      const wave = audio.createOscillator();
      const part = audio.createGain();
      part.gain.value = share;
      wave.frequency.setValueAtTime(from * times, begin);
      wave.frequency.exponentialRampToValueAtTime(to * times, begin + length);
      wave.connect(part).connect(loud);
      wave.start(begin);
      wave.stop(begin + length * 1.6);
    }
  }
}
