// Kanji writing: which kanji the app's words use, and which words to ask for.
import { DECKS, WORDS, type DeckId, type Word } from '../data/words';
import { shuffle } from './quiz';
import type { State } from './state';

const HAN = /\p{Script=Han}/u;
export const isKanji = (c: string) => [...c].length === 1 && HAN.test(c);

/** Every kanji in the words, in the order they first appear. */
export const ALL_KANJI = [...new Set(WORDS.flatMap((w) => [...w.id].filter(isKanji)))];

/** The deck each kanji first appears in, for grouping the list. */
export const DECK_OF_KANJI = new Map<string, DeckId>();
for (const w of WORDS) for (const c of w.id) if (isKanji(c) && !DECK_OF_KANJI.has(c)) DECK_OF_KANJI.set(c, w.deck);
export const KANJI_BY_DECK = DECKS.map((d) => ({ deck: d, kanji: ALL_KANJI.filter((c) => DECK_OF_KANJI.get(c) === d.id) })).filter((g) => g.kanji.length);

export const hasKanji = (w: Word) => [...w.id].some(isKanji);
export const wordsWith = (c: string) => WORDS.filter((w) => w.id.includes(c));

export interface WriteCard {
  word: Word;
  /** Positions in the word (by character) to write; the rest is shown. */
  write: number[];
  /** The faint kanji to trace over. */
  guide: boolean;
}

/** `only`: just these kanji are written; the word's other kanji are shown. */
export const cardFor = (word: Word, guide: boolean, only?: ReadonlySet<string>): WriteCard => ({
  word,
  write: [...word.id].flatMap((c, i) => (isKanji(c) && (!only || only.has(c)) ? [i] : [])),
  guide,
});

/** Kanji written in full on their practice pad, or already tested. */
export const learnedKanji = (s: State) => new Set(ALL_KANJI.filter((c) => s.kanjiPractice[c] || s.kanji[c] !== undefined));

const weightOf = (s: State, c: string) => ({ false: 4, undefined: 2, true: 1 })[String(s.kanji[c]) as 'true' | 'false' | 'undefined'];

/** Up to `n` words to write (only the kanji in `only`, if given), with ones whose kanji were missed coming up most. */
export function drawWriting(s: State, words: Word[], n: number, guide: boolean, rng = Math.random, only?: ReadonlySet<string>): WriteCard[] {
  const pool = words
    .map((w) => cardFor(w, guide, only))
    .filter((card) => card.write.length)
    .map((card) => ({ card, key: rng() ** (1 / Math.max(...card.write.map((i) => weightOf(s, [...card.word.id][i]!)))) }));
  return shuffle(pool.sort((a, b) => b.key - a.key).slice(0, n), rng).map(({ card }) => card);
}

/** The test for one kanji, once it's been practised: written from memory in words that use it. */
export function drillFor(c: string, rng = Math.random): WriteCard[] {
  const words = shuffle(wordsWith(c), rng).slice(0, 3);
  const only = new Set([c]);
  const cards = words.map((w) => cardFor(w, false, only));
  if (cards.length === 1) cards.push(cardFor(words[0]!, false, only));
  return cards;
}
