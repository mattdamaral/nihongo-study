// Dev-only screen for judging the device's Japanese voice.
import { actions, icon, refresh } from './app';
import { canSpeak, japaneseVoices, onVoices, speak } from './speech';

interface Test {
  /** [text to say, how it should sound] */
  say: [string, string][];
  listen: string;
}

const TESTS: Test[] = [
  { say: [['きって', 'kit·te'], ['きつて', 'ki·tsu·te']], listen: 'Small っ is a short pause. Full つ is a clear “tsu”. (きつて isn’t a real word, it’s just for comparing.)' },
  { say: [['つくる', 'tsu·ku·ru'], ['がっこう', 'gak·koo']], listen: '“Tsu” at the start of a word, then a pause in the middle of one.' },
  { say: [['みっつ', 'mit·tsu']], listen: 'Both in one word: a pause, then “tsu”.' },
  { say: [['ビール', 'bii·ru'], ['ビル', 'bi·ru']], listen: 'Beer has a long “ii”. Building is short.' },
  { say: [['私は寿司を食べます', 'watashi wa sushi o tabemasu']], listen: 'The particle は should sound like “wa”, not “ha”.' },
  { say: [['今日はいい天気ですね', 'kyou wa ii tenki desu ne']], listen: 'Does it read the kanji right and sound natural?' },
  { say: [['箸', 'hashi (chopsticks)'], ['橋', 'hashi (bridge)']], listen: 'Same letters, different pitch: chopsticks starts high and drops, bridge starts low and rises.' },
];

let rate = 1;
let voiceName = '';

const pickedVoice = () => japaneseVoices().find((v) => v.name === voiceName);

export const voiceTest = () =>
  `<header class="page-head"><div><h1>Voice test</h1><p>Hear how your phone’s own Japanese voice sounds.</p></div>
    <button class="icon-btn" data-a="go" data-v="settings" aria-label="Back to Settings">${icon('back')}</button></header>
  <section class="card"><h3>Voice</h3><div id="voices"></div>
    <div class="opts">${[[1, 'Normal speed'], [0.7, 'Slow']]
      .map(([r, name]) => `<button class="opt ${rate === r ? 'on' : ''}" data-a="voiceRate" data-v="${r}" aria-pressed="${rate === r}"><b>${name}</b></button>`)
      .join('')}</div></section>
  <p class="voice-status" role="status"></p>
  ${TESTS.map(
    (t) => `<section class="card voice-test"><div class="row">${t.say
      .map(([text, sound]) => `<button class="btn say" data-a="say" data-v="${text}">${icon('speaker')}<span><b lang="ja">${text}</b><small>${sound}</small></span></button>`)
      .join('')}</div><p class="muted">${t.listen}</p></section>`,
  ).join('')}
  <section class="card"><h3>Try your own</h3><div class="type own"><input id="own-text" lang="ja" autocomplete="off" placeholder="Type any Japanese" aria-label="Japanese text to read aloud">
    <button class="btn gold" data-a="sayOwn">${icon('speaker')} Play</button></div></section>
  <p class="muted">To check that it works offline, turn on airplane mode and play a few again.</p>`;

/** Fills in the voice list. Voice names come from the device, so they're added as text, never as HTML. */
export function fillVoices() {
  const box = document.querySelector('#voices');
  if (!box) return;
  const voices = japaneseVoices();
  const note = document.createElement('p');
  note.className = 'muted';
  note.textContent = !canSpeak
    ? 'This browser has no text-to-speech. Try Chrome.'
    : voices.length
      ? `${voices.length} Japanese voice${voices.length === 1 ? '' : 's'} found.`
      : 'No Japanese voice listed yet. Some phones only load it after the first play, so try one below.';
  box.replaceChildren(note);
  if (voices.length < 2) return;
  const select = document.createElement('select');
  select.className = 'search';
  select.setAttribute('aria-label', 'Japanese voice');
  for (const v of voices) select.add(new Option(v.name, v.name, false, v.name === voiceName));
  select.onchange = () => (voiceName = select.value);
  box.append(select);
}
onVoices(fillVoices);

async function play(text: string, button: HTMLElement) {
  const status = document.querySelector('.voice-status')!;
  status.textContent = '';
  document.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing'));
  button.classList.add('playing');
  try {
    await speak(text, rate, pickedVoice());
  } catch (e) {
    status.textContent = (e as Error).message;
    status.scrollIntoView({ block: 'center' });
  }
  button.classList.remove('playing');
}

Object.assign(actions, {
  say: (text: string, el: HTMLElement) => void play(text, el),
  sayOwn: (_: string, el: HTMLElement) => {
    const text = document.querySelector<HTMLInputElement>('#own-text')!.value.trim();
    if (text) void play(text, el);
  },
  voiceRate: (r: string) => {
    const own = document.querySelector<HTMLInputElement>('#own-text')!.value;
    rate = Number(r);
    refresh();
    document.querySelector<HTMLInputElement>('#own-text')!.value = own;
  },
} satisfies typeof actions);
