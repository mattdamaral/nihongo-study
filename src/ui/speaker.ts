// Speaker buttons, and playing Japanese with feedback when it can't be played.
import { actions, icon, toast } from './app';
import { canSpeak, speak } from './speech';

export const SLOW = 0.7;

/** A "hear it" button for `text`; nothing on browsers without text-to-speech. */
export const speakButton = (text: string, cls = '', rate = 1, label = '') =>
  canSpeak
    ? `<button class="speak ${cls}" data-a="speak" data-v="${text}" data-rate="${rate}" aria-label="${label || 'Hear it'}">${icon('speaker')}${label}</button>`
    : '';

/** Says `text`, lighting up `el` while it plays. */
export async function say(text: string, el?: Element | null, rate = 1) {
  document.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing'));
  el?.classList.add('playing');
  try {
    await speak(text, rate);
  } catch (e) {
    toast((e as Error).message);
  }
  el?.classList.remove('playing');
}

actions.speak = (text, el) => void say(text, el, Number(el.dataset.rate));
