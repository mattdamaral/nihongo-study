// Short synthesized answer sounds, borrowed from Nihongo Aidoru. No audio files, so they work offline.
import { state } from './app';

const VOLUME = 0.16;

interface Note {
  freq: number;
  /** Frequency to glide to by the end of the note. */
  to?: number;
  start: number;
  length: number;
  type: OscillatorType;
}

const SOUNDS: Record<'correct' | 'wrong', Note[]> = {
  correct: [
    { freq: 659, start: 0, length: 0.12, type: 'triangle' },
    { freq: 880, start: 0.07, length: 0.22, type: 'triangle' },
  ],
  wrong: [{ freq: 260, to: 170, start: 0, length: 0.25, type: 'triangle' }],
};

let ctx: AudioContext | null = null;

/** Call from a tap or key press: browsers block sound before one. */
export function playSound(name: keyof typeof SOUNDS) {
  if (!state.sound) return;
  try {
    ctx ??= new AudioContext();
  } catch {
    return; // No audio on this device; the app works the same without it.
  }
  if (ctx.state !== 'running') void ctx.resume();
  for (const note of SOUNDS[name]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const start = ctx.currentTime + note.start;
    const end = start + note.length;
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, start);
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end);
    // A quick fade-in avoids a click; the decay sounds natural.
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(VOLUME, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env).connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}
