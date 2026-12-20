// A study session: word cards first (lessons only), then questions, then a summary.
import type { Word } from '../data/words';
import { hasReading, plain, ruby, sameSentence, spokenSentence, spokenToken, tokens, wordKana, wordRomaji } from '../core/jp';
import { assignModes, canAsk, checkTyped, makeQuestion, pickMode, readingLabel, shuffle, SKILL_OF, type Mode, type ModeChoice, type Question } from '../core/quiz';
import { answer, introduce, markKnown } from '../core/state';
import { actions, bar, go, icon, percent, plural, save, state, waves } from './app';
import { playSound } from './sound';
import { hush, sayAll, SLOW, speakButton } from './speaker';
import { japaneseVoices } from './speech';
import { example, wordBlock } from './views';

interface Item {
  word: Word;
  mode: ModeChoice;
  /** Asked again after a miss; doesn't count toward the score. */
  again?: boolean;
}

interface Session {
  /** Question types picked in Practice; empty means mixed. */
  modes: Mode[];
  cards: Word[];
  /** Position in the cards; past the end means the questions have started. */
  card: number;
  known: Set<string>;
  queue: Item[];
  pos: number;
  q: Question | null;
  /** Index of the chosen option. */
  picked: number | null;
  /** Tile indexes placed so far. */
  built: number[];
  typed: string;
  result: boolean | null;
  score: number;
  asked: number;
  missed: Set<Word>;
  /** Set by "Can’t listen now": no listening questions or automatic speech for the rest of the session. */
  quiet: boolean;
  /** What just appeared and may need saying aloud once it's drawn. */
  cue: 'card' | 'question' | 'answer' | null;
  /** When the current question was answered (epoch ms). */
  answeredAt: number;
  /** Where it was started from, if leaving should go back there instead of Home. */
  from: string;
}

export const DOUBLE_TAP_MS = 300;

let s: Session | null = null;
export const hasSession = () => s !== null;
export const endSession = () => void (s = null);

function begin(cards: Word[], queue: Item[], modes: Mode[], from: string) {
  if (!cards.length && !queue.length) return;
  s = {
    modes,
    cards,
    card: 0,
    known: new Set(),
    queue,
    pos: 0,
    q: null,
    picked: null,
    built: [],
    typed: '',
    result: null,
    score: 0,
    asked: 0,
    missed: new Set(),
    quiet: false,
    cue: 'card',
    answeredAt: 0,
    from,
  };
  if (!cards.length) ask();
  go('session');
}

/** Shows the words as cards, then asks about them. `from` names the screen to go back to, if not Home. */
export const startLesson = (words: Word[], from = '') => begin(words, [], [], from);
/** Asks about `words` with the given question types, or a mix of all of them if none are given. */
export function startPractice(words: Word[], modes: Mode[] = [], from = '') {
  const each = modes.length ? assignModes(words, modes) : [];
  begin([], words.map((word, i) => ({ word, mode: each[i] ?? 'mixed' })), modes, from);
}

const isListening = (mode: ModeChoice) => mode === 'listen' || mode === 'dictation';
const canListen = () => !s!.quiet && japaneseVoices().length > 0;

function modeFor({ word, mode }: Item): Mode {
  if (mode !== 'mixed' && !(isListening(mode) && s!.quiet)) return mode;
  // Can't listen right now: use the other types that were picked, if any.
  const others = mode === 'mixed' ? [] : s!.modes.filter((m) => !isListening(m) && canAsk(word, m));
  return shuffle(others)[0] ?? pickMode(word, state.words[word.id], canListen());
}

function ask() {
  hush();
  const item = s!.queue[s!.pos];
  const q = item ? makeQuestion(item.word, modeFor(item), state) : null;
  Object.assign(s!, { q, picked: null, built: [], typed: '', result: null, cue: q && 'question' });
}

/** The Japanese a question is about: the whole sentence for the sentence-building modes, otherwise the word. */
const spoken = (q: Question) => (q.tiles.length ? spokenSentence(q.word.sentence!.jp) : spokenToken(q.word.jp));

/** Lets the right/wrong sound finish before the voice starts. */
export const AFTER_CHIME_MS = 350;

/** Says what just came up, at a moment that doesn't give the answer away. */
function playCue(cue: Session['cue']) {
  const { q, cards, card, quiet } = s!;
  const find = (sel: string) => document.querySelector(sel);
  if (cue === 'question' && isListening(q!.mode)) {
    void sayAll([{ text: spoken(q!), el: find('.speak.huge') }]);
    return;
  }
  if (!cue || !state.autoplay || quiet || !japaneseVoices().length) return;
  if (cue === 'card') {
    // Just the word: the example sentence has its own button.
    void sayAll([{ text: spokenToken(cards[card]!.jp), el: find('.speak.center') }], { auto: true });
  } else if (cue === 'question') {
    if (q!.mode === 'meaning') void sayAll([{ text: spoken(q!), el: find('.question .speak') }], { auto: true });
  } else if (q!.mode !== 'meaning' && !isListening(q!.mode)) {
    void sayAll([{ text: spoken(q!), el: find('.q-actions .speak') }], { auto: true, delay: state.sound ? AFTER_CHIME_MS : 0 });
  }
}

function grade(right: boolean) {
  const { q, queue, pos } = s!;
  const item = queue[pos]!;
  s!.result = right;
  s!.answeredAt = Date.now();
  s!.cue = 'answer';
  playSound(right ? 'correct' : 'wrong');
  answer(state, q!.word.id, SKILL_OF[q!.mode], right);
  save();
  if (!item.again) {
    s!.asked++;
    if (right) s!.score++;
  }
  if (!right) {
    s!.missed.add(q!.word);
    queue.push({ word: q!.word, mode: q!.mode, again: true });
  }
  go('session');
}

function nextCard() {
  s!.card++;
  s!.cue = 'card';
  if (s!.card >= s!.cards.length) {
    // Easy round first, then a harder one.
    const words = s!.cards.filter((w) => !s!.known.has(w.id));
    const round = (modes: Mode[]): Item[] => shuffle(words).map((word, i) => ({ word, mode: modes[i % modes.length]! }));
    s!.queue = [...round(['meaning']), ...round(canListen() ? ['recall', 'listen', 'reading'] : ['recall', 'reading'])];
    ask();
  }
  go('session');
}

Object.assign(actions, {
  prevCard: () => {
    s!.card--;
    s!.cue = 'card';
    go('session');
  },
  gotIt: () => {
    const w = s!.cards[s!.card]!;
    s!.known.delete(w.id);
    introduce(state, w.id);
    save();
    nextCard();
  },
  alreadyKnow: () => {
    const w = s!.cards[s!.card]!;
    s!.known.add(w.id);
    markKnown(state, w.id);
    save();
    nextCard();
  },
  pick: (i: string) => {
    if (!s?.q || s.result !== null) return;
    s.picked = Number(i);
    grade(s.q.choices[s.picked] === s.q.word);
  },
  tile: (i: string) => {
    if (s!.result !== null) return;
    const n = Number(i);
    s!.built = s!.built.includes(n) ? s!.built.filter((x) => x !== n) : [...s!.built, n];
    go('session');
  },
  checkTiles: () => {
    const { q, built } = s!;
    const mine = built.map((i) => plain(q!.tiles[i]!));
    const answer = tokens(q!.word.sentence!.jp).map(plain);
    // What you heard has one order; a translation can have several.
    grade(q!.mode === 'dictation' ? mine.join(' ') === answer.join(' ') : sameSentence(mine, answer));
  },
  skip: () => grade(false),
  cantListen: () => {
    s!.quiet = true;
    ask();
    go('session');
  },
  nextQuestion: () => {
    // Continue appears where Check was, so a double tap must not skip the result.
    if (Date.now() - s!.answeredAt < DOUBLE_TAP_MS) return;
    s!.pos++;
    ask();
    go('session');
    window.scrollTo(0, 0);
  },
  retryMissed: () => startPractice(shuffle([...s!.missed]), s!.modes, s!.from),
} satisfies typeof actions);

document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!s?.q || s.result !== null) return;
  s.typed = (e.target as HTMLFormElement).querySelector('input')!.value;
  if (s.typed.trim()) grade(checkTyped(s.q.word, s.typed));
});

document.addEventListener('keydown', (e) => {
  const i = Number(e.key) - 1;
  if (s?.q?.choices[i] && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) actions.pick!(String(i), document.body);
});

/** Where leaving goes: a screen, or 'back' to where the session was started (it's one history entry). */
const exitTo = () => (s?.from ? 'back' : 'home');
const exitAction = (exit: string) => (exit === 'back' ? 'data-a="back"' : `data-a="go" data-v="${exit}"`);

export const top = (label: string, done: number, total: number, exit = exitTo()) =>
  `<header class="session-top"><button class="icon-btn" ${exitAction(exit)} aria-label="Leave">${icon('close')}</button><span>${label}</span>${bar(percent(done, total), 'Session progress')}<span class="count">${Math.min(done + 1, total)} / ${total}</span></header>`;

export function session(): string {
  if (!s) return '';
  const body = s.card < s.cards.length ? cardView() : s.q ? questionView() : summary();
  return `<div class="session">${waves('left')}${waves('right')}${body}</div>`;
}

function cardView(): string {
  const w = s!.cards[s!.card]!;
  return `${top('New vocabulary', s!.card, s!.cards.length)}
    <main class="stage"><span class="chip">${w.pos}</span>
      <div class="hero big"><h1 lang="ja">${plain(w.jp)}</h1>${hasReading(w) ? `<p class="kana" lang="ja">${wordKana(w)}</p>` : ''}<p class="romaji">${wordRomaji(w)}</p><p>${w.en}</p></div>
      ${speakButton(spokenToken(w.jp), 'center')}
      ${example(w)}
      <div class="row card-nav"><button class="btn" data-a="prevCard" ${s!.card ? '' : 'disabled'}>${icon('back')} Previous</button><button class="btn gold" data-a="gotIt" data-focus>Got it ${icon('next')}</button></div>
      <button class="link" data-a="alreadyKnow">I already know this one</button></main>`;
}

const PROMPTS: Record<Mode, string> = {
  meaning: 'What does this mean?',
  reading: 'How do you read this?',
  recall: 'Which word is it?',
  type: 'Type it in Japanese',
  sentence: 'Build the sentence',
  listen: 'What does it mean?',
  dictation: 'Build what you hear',
};

/**
 * Answering must not move anything: the result replaces the prompt, Continue takes the place
 * of the other buttons, and the explanation goes below for whoever wants to scroll to it.
 */
function questionView(): string {
  const { q, result } = s!;
  const { word: w, mode } = q!;
  const done = result !== null;
  const asksJapanese = mode === 'meaning' || mode === 'reading';
  const listening = isListening(mode);
  const big = listening
    ? `<h1 class="sr-only">Listen</h1><div class="listen">${speakButton(spoken(q!), 'huge')}${speakButton(spoken(q!), 'slow', SLOW, 'Slow')}</div>`
    : asksJapanese
    ? `<h1 lang="ja">${mode === 'meaning' ? ruby(w.jp, state.furigana) : plain(w.jp)}</h1>${mode === 'meaning' ? speakButton(spokenToken(w.jp)) : ''}`
    : `<h1 class="latin">${mode === 'sentence' ? w.sentence!.en : w.en}</h1>`;
  const input = mode === 'sentence' || mode === 'dictation' ? tilesView() : mode === 'type' ? typeView() : choicesView();
  return `${top(s!.queue[s!.pos]!.again ? 'One more try' : 'Practice', s!.pos, s!.queue.length)}
    <main class="stage ask"><section class="card question">${big}
      <p class="prompt ${done ? (result ? 'right' : 'wrong') : ''}" role="status">${done ? (result ? 'Correct' : 'Not quite') : PROMPTS[mode]}</p>${input}
      ${actionsView(listening)}</section>
      ${done ? feedback() : ''}</main>`;
}

function actionsView(listening: boolean): string {
  const { q, built, result } = s!;
  const tiles = q!.tiles.length;
  const buttons =
    result !== null
      ? `<div class="continue-row">${speakButton(spoken(q!))}<button class="btn gold wide" data-a="nextQuestion" data-focus>Continue ${icon('next')}</button></div>`
      : `${tiles ? `<button class="btn gold wide" data-a="checkTiles" ${built.length === tiles ? '' : 'disabled'}>Check</button>` : ''}
        <div class="links"><button class="link" data-a="skip">I don’t know</button>${listening ? '<button class="link" data-a="cantListen">Can’t listen now</button>' : ''}</div>`;
  return `<div class="q-actions ${tiles ? 'tall' : ''}">${buttons}</div>`;
}

function choicesView(): string {
  const { q, picked, result } = s!;
  const label = (c: Word) =>
    q!.mode === 'meaning' || q!.mode === 'listen' ? c.en : q!.mode === 'reading' ? readingLabel(q!, c) : `<span class="jp" lang="ja">${ruby(c.jp, state.furigana)}</span>`;
  return `<div class="choices">${q!.choices
    .map((c, i) => {
      const cls = result === null ? '' : c === q!.word ? 'right' : i === picked ? 'wrong' : 'dim';
      return `<button class="choice ${cls}" data-a="pick" data-v="${i}" ${result === null ? '' : 'disabled'}><kbd>${i + 1}</kbd><span>${label(c)}</span>${cls === 'right' ? icon('check') : cls === 'wrong' ? icon('close') : ''}</button>`;
    })
    .join('')}</div>`;
}

function tilesView(): string {
  const { q, built, result } = s!;
  const tile = (i: number, cls = '') =>
    `<button class="tile ${cls}" lang="ja" data-a="tile" data-v="${i}" ${cls || result !== null ? 'disabled' : ''}>${ruby(q!.tiles[i]!, state.furigana)}</button>`;
  return `<div class="tiles line ${result === null ? '' : result ? 'right' : 'wrong'}">${built.map((i) => tile(i)).join('')}</div>
    <div class="tiles">${q!.tiles.map((_, i) => tile(i, built.includes(i) ? 'used' : '')).join('')}</div>`;
}

const typeView = () => {
  const { result } = s!;
  const done = result !== null;
  return `<form class="type"><input class="typed ${done ? (result ? 'right' : 'wrong') : ''}" ${done ? 'readonly' : 'data-focus'} lang="ja" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Romaji or kana" aria-label="Your answer"><button class="btn gold" ${done ? 'disabled' : ''}>Check</button></form>`;
};

const feedback = () => {
  const { q, result } = s!;
  return `<section class="card feedback ${result ? 'right' : 'wrong'}"><p class="answer">${wordBlock(q!.word)}<span>${q!.word.en}</span>${speakButton(spokenToken(q!.word.jp))}</p>${example(q!.word)}</section>`;
};

function summary(): string {
  const { score, asked, missed, cards } = s!;
  return `${top('Done', 1, 1)}<main class="stage"><section class="card question">
    <h1 lang="ja">${missed.size ? 'お疲れさま！' : 'よくできました！'}</h1>
    <p class="prompt">${missed.size ? 'Good work today.' : 'Well done!'}</p>
    <p>${asked ? `${score} of ${asked} right on the first try.` : `${plural(cards.length, 'word')} marked as known.`}</p>
    ${missed.size ? `<ul class="missed">${[...missed].map((w) => `<li>${wordBlock(w)}<span>${w.en}</span></li>`).join('')}</ul>` : ''}
    <div class="row center">${missed.size ? `<button class="btn" data-a="retryMissed">Practice ${missed.size === 1 ? 'this word' : 'these words'}</button>` : ''}
    <button class="btn gold" ${exitAction(exitTo())} data-focus>Back ${s!.from ? `to ${s!.from}` : 'home'}</button></div></section></main>`;
}

/** After each draw: show the typed text safely and put the keyboard where it's needed. */
export function afterSessionDraw() {
  const { cue } = s!;
  s!.cue = null;
  playCue(cue);
  const typed = document.querySelector<HTMLInputElement>('.typed');
  if (typed) typed.value = s!.typed;
  document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
}
