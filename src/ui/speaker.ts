// Speaker buttons, and playing Japanese with feedback when it can't be played.
import { actions, icon, toast } from './app';
import { canSpeak, speak, stopSpeaking } from './speech';

export const SLOW = 0.7;

/** A "hear it" button for `text`; nothing on browsers without text-to-speech. */
export const speakButton = (text: string, cls = '', rate = 1, label = '') =>
  canSpeak
    ? `<button class="speak ${cls}" data-a="speak" data-v="${text}" data-rate="${rate}" aria-label="${label || 'Hear it'}">${icon('speaker')}${label}</button>`
    : '';

export interface Line {
  text: string;
  /** Lit up while the line plays. */
  el?: Element | null;
}

// Goes up whenever something new plays or playing stops, so older lines know to give up.
let turn = 0;

/** Says the lines one after another. `auto` is for speech nobody asked for: it fails silently. */
export async function sayAll(lines: Line[], { rate = 1, delay = 0, auto = false } = {}) {
  const mine = ++turn;
  if (delay) await new Promise((r) => setTimeout(r, delay));
  for (const { text, el } of lines) {
    if (mine !== turn) return;
    document.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing'));
    el?.classList.add('playing');
    try {
      await speak(text, rate);
    } catch (e) {
      if (!auto) toast((e as Error).message);
      return;
    } finally {
      if (mine === turn) el?.classList.remove('playing');
    }
  }
}

export const say = (text: string, el?: Element | null, rate = 1) => sayAll([{ text, el }], { rate });

/** Stops what's playing and anything still waiting to play. */
export function hush() {
  turn++;
  stopSpeaking();
}

actions.speak = (text, el) => void say(text, el, Number(el.dataset.rate));
