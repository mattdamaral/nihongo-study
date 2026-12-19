// A study session: word cards first (lessons only), then questions, then a summary.
import type { Word } from '../data/words';
import { hasKanji, plain, ruby, sameSentence, tokens, wordKana, wordRomaji } from '../core/jp';
import { checkTyped, makeQuestion, pickMode, readingLabel, shuffle, SKILL_OF, type Mode, type ModeChoice, type Question } from '../core/quiz';
import { answer, introduce, markKnown } from '../core/state';
import { actions, bar, go, icon, percent, plural, save, state, waves } from './app';
import { playSound } from './sound';
import { example, wordBlock } from './views';

interface Item {
  word: Word;
  mode: ModeChoice;
  /** Asked again after a miss; doesn't count toward the score. */
  again?: boolean;
}

interface Session {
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
}

let s: Session | null = null;
export const hasSession = () => s !== null;
export const endSession = () => void (s = null);

function begin(cards: Word[], queue: Item[]) {
  if (!cards.length && !queue.length) return;
  s = {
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
  };
  if (!cards.length) ask();
  go('session');
}

/** Shows the words as cards, then asks about them. */
export const startLesson = (words: Word[]) => begin(words, []);
export const startPractice = (words: Word[], mode: ModeChoice) =>
  begin(
    [],
    words.map((word) => ({ word, mode })),
  );

function ask() {
  const item = s!.queue[s!.pos];
  const mode: Mode | undefined = item && (item.mode === 'mixed' ? pickMode(item.word, state.words[item.word.id]) : item.mode);
  Object.assign(s!, { q: item ? makeQuestion(item.word, mode!, state) : null, picked: null, built: [], typed: '', result: null });
}

function grade(right: boolean) {
  const { q, queue, pos } = s!;
  const item = queue[pos]!;
  s!.result = right;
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
  if (s!.card >= s!.cards.length) {
    // Easy round first, then a harder one.
    const words = s!.cards.filter((w) => !s!.known.has(w.id));
    const round = (modes: Mode[]): Item[] => shuffle(words).map((word, i) => ({ word, mode: modes[i % modes.length]! }));
    s!.queue = [...round(['meaning']), ...round(['recall', 'reading'])];
    ask();
  }
  go('session');
}

Object.assign(actions, {
  prevCard: () => {
    s!.card--;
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
    grade(
      sameSentence(
        built.map((i) => plain(q!.tiles[i]!)),
        tokens(q!.word.sentence!.jp).map(plain),
      ),
    );
  },
  skip: () => grade(false),
  nextQuestion: () => {
    s!.pos++;
    ask();
    go('session');
  },
  retryMissed: () => startPractice(shuffle([...s!.missed]), 'mixed'),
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

const top = (label: string, done: number, total: number) =>
  `<header class="session-top"><button class="icon-btn" data-a="go" data-v="home" aria-label="Leave">${icon('close')}</button><span>${label}</span>${bar(percent(done, total), 'Session progress')}<span class="count">${Math.min(done + 1, total)} / ${total}</span></header>`;

export function session(): string {
  if (!s) return '';
  const body = s.card < s.cards.length ? cardView() : s.q ? questionView() : summary();
  return `<div class="session">${waves('left')}${waves('right')}${body}</div>`;
}

function cardView(): string {
  const w = s!.cards[s!.card]!;
  return `${top('New vocabulary', s!.card, s!.cards.length)}
    <main class="stage"><span class="chip">${w.pos}</span>
      <div class="hero big"><h1 lang="ja">${plain(w.jp)}</h1>${hasKanji(w.id) ? `<p class="kana" lang="ja">${wordKana(w)}</p>` : ''}<p class="romaji">${wordRomaji(w)}</p><p>${w.en}</p></div>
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
};

function questionView(): string {
  const { q, result } = s!;
  const { word: w, mode } = q!;
  const done = result !== null;
  const asksJapanese = mode === 'meaning' || mode === 'reading';
  const big = asksJapanese
    ? `<h1 lang="ja">${mode === 'meaning' ? ruby(w.jp, state.furigana) : plain(w.jp)}</h1>`
    : `<h1 class="latin">${mode === 'sentence' ? w.sentence!.en : w.en}</h1>`;
  const input = mode === 'sentence' ? tilesView() : mode === 'type' ? typeView() : choicesView();
  return `${top(s!.queue[s!.pos]!.again ? 'One more try' : 'Practice', s!.pos, s!.queue.length)}
    <main class="stage"><section class="card question">${big}<p class="prompt">${PROMPTS[mode]}</p>${input}
      ${done ? '' : '<button class="link" data-a="skip">I don’t know</button>'}</section>
      ${done ? feedback() : ''}</main>`;
}

function choicesView(): string {
  const { q, picked, result } = s!;
  const label = (c: Word) =>
    q!.mode === 'meaning' ? c.en : q!.mode === 'reading' ? readingLabel(q!, c) : `<span class="jp" lang="ja">${ruby(c.jp, state.furigana)}</span>`;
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
    <div class="tiles">${q!.tiles.map((_, i) => tile(i, built.includes(i) ? 'used' : '')).join('')}</div>
    ${result === null ? `<button class="btn gold wide" data-a="checkTiles" ${built.length === q!.tiles.length ? '' : 'disabled'}>Check</button>` : ''}`;
}

const typeView = () =>
  s!.result === null
    ? `<form class="type"><input data-focus lang="ja" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Romaji or kana" aria-label="Your answer"><button class="btn gold">Check</button></form>`
    : `<p class="typed ${s!.result ? 'right' : 'wrong'}"></p>`;

const feedback = () => {
  const { q, result } = s!;
  return `<section class="card feedback ${result ? 'right' : 'wrong'}" role="status"><h2>${result ? 'Correct' : 'Not quite'}</h2>
    <p class="answer">${wordBlock(q!.word)}<span>${q!.word.en}</span></p>${example(q!.word)}
    <button class="btn gold wide" data-a="nextQuestion" data-focus>Continue ${icon('next')}</button></section>`;
};

function summary(): string {
  const { score, asked, missed, cards } = s!;
  return `${top('Done', 1, 1)}<main class="stage"><section class="card question">
    <h1 lang="ja">${missed.size ? 'お疲れさま！' : 'よくできました！'}</h1>
    <p class="prompt">${missed.size ? 'Good work today.' : 'Well done!'}</p>
    <p>${asked ? `${score} of ${asked} right on the first try.` : `${plural(cards.length, 'word')} marked as known.`}</p>
    ${missed.size ? `<ul class="missed">${[...missed].map((w) => `<li>${wordBlock(w)}<span>${w.en}</span></li>`).join('')}</ul>` : ''}
    <div class="row center">${missed.size ? `<button class="btn" data-a="retryMissed">Practice ${missed.size === 1 ? 'this word' : 'these words'}</button>` : ''}
    <button class="btn gold" data-a="go" data-v="home" data-focus>Back home</button></div></section></main>`;
}

/** After each draw: show the typed text safely and put the keyboard where it's needed. */
export function afterSessionDraw() {
  const typed = document.querySelector('.typed');
  if (typed) typed.textContent = s!.typed || '–';
  document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
  document.querySelector('.feedback')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
