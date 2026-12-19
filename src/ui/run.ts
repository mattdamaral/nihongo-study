// A round of multiple-choice questions, shared by Grammar and Conversation.
import { shuffle } from '../core/quiz';
import { actions, go, icon, save, state, waves } from './app';
import { playSound } from './sound';
import { hush, sayAll, speakButton } from './speaker';
import { japaneseVoices } from './speech';
import { AFTER_CHIME_MS, DOUBLE_TAP_MS, top } from './session';

export interface Card {
  /** The question. `quiet` means it can't rely on sound. It must take the same space before and after answering. */
  head: (done: boolean, quiet: boolean) => string;
  prompt: string;
  /** HTML for each option. */
  options: string[];
  right: number;
  /** Full sentences need a whole row each. */
  long?: boolean;
  /** Said when the question appears. */
  ask?: string;
  /** The question is only heard, so it's said even with automatic speech off. */
  listening?: boolean;
  /** Said once answered. */
  answer: string;
  feedback: (picked: number | null) => string;
  /** For the list of misses at the end. */
  missedLine: string;
  record: (right: boolean) => void;
  /** The question to ask after a miss. */
  retry: () => Card;
}

interface Options {
  /** Shown at the top of the screen. */
  label: string;
  /** Where leaving goes. */
  back: string;
  /** Buttons at the end: [label, where to]. The last one stands out. */
  exits: [string, string][];
}

interface Run extends Options {
  queue: { card: Card; again: boolean }[];
  pos: number;
  picked: number | null;
  result: boolean | null;
  answeredAt: number;
  /** What just appeared and may need saying aloud once it's drawn. */
  cue: 'question' | 'answer' | null;
  quiet: boolean;
  score: number;
  asked: number;
  missed: Card[];
}

let run: Run | null = null;
export const hasRun = () => run !== null;
export const endRun = () => void (run = null);

export function startRun(cards: Card[], options: Options) {
  if (!cards.length) return;
  run = { ...options, queue: cards.map((card) => ({ card, again: false })), pos: 0, picked: null, result: null, answeredAt: 0, cue: 'question', quiet: false, score: 0, asked: 0, missed: [] };
  go('quiz');
}

function grade(picked: number | null) {
  const r = run!;
  const { card, again } = r.queue[r.pos]!;
  const right = picked === card.right;
  hush();
  Object.assign(r, { picked, result: right, answeredAt: Date.now(), cue: 'answer' });
  playSound(right ? 'correct' : 'wrong');
  card.record(right);
  save();
  if (!again) {
    r.asked++;
    if (right) r.score++;
    else r.missed.push(card);
  }
  if (!right) r.queue.push({ card: card.retry(), again: true });
  go('quiz');
}

Object.assign(actions, {
  runPick: (i: string) => {
    if (run?.queue[run.pos] && run.result === null) grade(Number(i));
  },
  runSkip: () => grade(null),
  runQuiet: () => {
    hush();
    run!.quiet = true;
    go('quiz');
  },
  runNext: () => {
    // Continue appears where "I don't know" was, so a double tap must not skip the result.
    if (Date.now() - run!.answeredAt < DOUBLE_TAP_MS) return;
    hush();
    Object.assign(run!, { pos: run!.pos + 1, picked: null, result: null, cue: 'question' });
    go('quiz');
    window.scrollTo(0, 0);
  },
  runRetry: () => startRun(shuffle(run!.missed.map((c) => c.retry())), run!),
} satisfies typeof actions);

document.addEventListener('keydown', (e) => {
  const i = Number(e.key) - 1;
  if (run?.queue[run.pos]?.card.options[i] && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) actions.runPick!(String(i), document.body);
});

export const runView = () =>
  `<div class="session">${waves('left')}${waves('right')}${run!.queue[run!.pos] ? questionView() : summary()}</div>`;

/** Answering must not move anything, as in session.ts: the explanation goes below. */
function questionView(): string {
  const { queue, pos, picked, result, back, label, quiet } = run!;
  const { card, again } = queue[pos]!;
  const done = result !== null;
  const choices = card.options
    .map((o, i) => {
      const cls = !done ? '' : i === card.right ? 'right' : i === picked ? 'wrong' : 'dim';
      return `<button class="choice ${cls}" data-a="runPick" data-v="${i}" ${done ? 'disabled' : ''}><kbd>${i + 1}</kbd><span class="jp" lang="ja">${o}</span>${cls === 'right' ? icon('check') : cls === 'wrong' ? icon('close') : ''}</button>`;
    })
    .join('');
  return `${top(again ? 'One more try' : label, pos, queue.length, back)}
    <main class="stage ask"><section class="card question">${card.head(done, quiet)}
      <p class="prompt ${done ? (result ? 'right' : 'wrong') : ''}" role="status">${done ? (result ? 'Correct' : 'Not quite') : card.prompt}</p>
      <div class="choices ${card.long ? 'long' : ''}">${choices}</div>
      <div class="q-actions">${
        done
          ? `<div class="continue-row">${speakButton(card.answer)}<button class="btn gold wide" data-a="runNext" data-focus>Continue ${icon('next')}</button></div>`
          : `<div class="links"><button class="link" data-a="runSkip">I don’t know</button>${card.listening && !quiet ? '<button class="link" data-a="runQuiet">Can’t listen now</button>' : ''}</div>`
      }</div></section>
      ${done ? `<section class="card feedback ${result ? 'right' : 'wrong'}">${card.feedback(picked)}</section>` : ''}</main>`;
}

function summary(): string {
  const { score, asked, missed, back, exits } = run!;
  return `${top('Done', 1, 1, back)}<main class="stage"><section class="card question">
    <h1 lang="ja">${missed.length ? 'お疲れさま！' : 'よくできました！'}</h1>
    <p class="prompt">${missed.length ? 'Good work today.' : 'Well done!'}</p>
    <p>${score} of ${asked} right on the first try.</p>
    ${missed.length ? `<ul class="missed">${missed.map((c) => `<li>${c.missedLine}</li>`).join('')}</ul>` : ''}
    <div class="row center">${missed.length ? '<button class="btn" data-a="runRetry">Practice what you missed</button>' : ''}
    ${exits.map(([name, to], i) => (i === exits.length - 1 ? `<button class="btn gold" data-a="go" data-v="${to}" data-focus>${name}</button>` : `<button class="btn" data-a="go" data-v="${to}">${name}</button>`)).join('')}</div></section></main>`;
}

/** After each draw: say what just came up, and put the keyboard on the next button. */
export function afterRunDraw() {
  const r = run!;
  const { cue, quiet } = r;
  const card = r.queue[r.pos]?.card;
  r.cue = null;
  if (card && cue === 'question' && card.ask && !quiet) {
    const line = { text: card.ask, el: document.querySelector('.question .speak') };
    if (card.listening) void sayAll([line]);
    else if (state.autoplay && japaneseVoices().length) void sayAll([line], { auto: true });
  } else if (card && cue === 'answer' && state.autoplay && !quiet && japaneseVoices().length) {
    void sayAll([{ text: card.answer, el: document.querySelector('.q-actions .speak') }], { auto: true, delay: state.sound ? AFTER_CHIME_MS : 0 });
  }
  document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
}
