// Kana quiz: which letters to ask, how, and which wrong answers to offer.
import { ALL_KANA, inScript, KANA_CHARS, LOOKALIKES, romajiOf, ROW_OF, ROWS, vowelOf, type KanaGroup, type Script } from '../data/kana';
import { shuffle } from './quiz';
import type { State } from './state';

/** read: kana → romaji. write: romaji → kana. listen: sound → kana. match: the other script. */
export type KanaMode = 'read' | 'write' | 'listen' | 'match';

export interface KanaQuestion {
  /** The letter, in hiragana. */
  h: string;
  script: Script;
  mode: KanaMode;
  /** What's shown for each option: romaji for read, kana otherwise. */
  options: string[];
  right: number;
  /** The hiragana behind each option, to explain a wrong pick. */
  letters: string[];
}

const WRONG = 3;
const other = (s: Script): Script => (s === 'hiragana' ? 'katakana' : 'hiragana');
const isCombo = (h: string) => [...h].length > 1;
const LOOK = new Map<string, Set<string>>();
for (const set of LOOKALIKES) for (const k of set) LOOK.set(k, new Set([...(LOOK.get(k) ?? []), ...set.filter((x) => x !== k)]));

/** The letters in some groups, in chart order. */
export const lettersIn = (groups: ReadonlySet<KanaGroup>) => ROWS.filter((r) => groups.has(r.group)).flatMap((r) => r.kana.filter(Boolean));

/** Three wrong letters for `h`, shown in `script`: lookalikes first, then the same row or column. Never one that sounds the same as it, or as another. */
export function wrongFor(h: string, script: Script, rng = Math.random): string[] {
  const shown = inScript(h, script);
  const said = new Set<string>();
  const score = (x: string) =>
    (LOOK.get(shown)?.has(inScript(x, script)) ? 3 : 0) + (ROW_OF.get(x) === ROW_OF.get(h) ? 1.5 : 0) + (vowelOf(x) === vowelOf(h) ? 1 : 0) + rng() * 1.2;
  return ALL_KANA.filter((x) => x !== h && isCombo(x) === isCombo(h) && romajiOf(x) !== romajiOf(h))
    .map((x) => ({ x, s: score(x) }))
    .sort((a, b) => b.s - a.s)
    // じ and ぢ (and ず, づ) read and sound the same, so only one of each pair.
    .filter((y) => !said.has(romajiOf(y.x)) && !!said.add(romajiOf(y.x)))
    .slice(0, WRONG)
    .map((y) => y.x);
}

export function makeKana(h: string, script: Script, mode: KanaMode, rng = Math.random): KanaQuestion {
  const optionScript = mode === 'match' ? other(script) : script;
  const letters = shuffle([h, ...wrongFor(h, optionScript, rng)], rng);
  return {
    h,
    script,
    mode,
    letters,
    options: letters.map((x) => (mode === 'read' ? romajiOf(x) : inScript(x, optionScript))),
    right: letters.indexOf(h),
  };
}

/** The key a letter's last answer is saved under: each script separately. */
export const kanaKey = (h: string, script: Script) => inScript(h, script);

/** `n` letters from `letters` in the scripts given, with missed ones coming up most and ones already right least. */
function pickKana(s: State, letters: string[], scripts: Script[], n: number, rng: () => number, keep = (_h: string, _s: Script) => true): { h: string; script: Script }[] {
  const weight = (key: string) => ({ false: 4, undefined: 2, true: 1 })[String(s.kana[key]) as 'true' | 'false' | 'undefined'];
  const items = letters.flatMap((h) => scripts.filter((script) => keep(h, script)).map((script) => ({ h, script, key: rng() ** (1 / weight(kanaKey(h, script))) })));
  const picked = items.sort((a, b) => b.key - a.key).slice(0, n);
  // Small sets come round again to fill the round.
  while (picked.length < n && items.length) picked.push(items[Math.floor(rng() * items.length)]!);
  return shuffle(picked, rng);
}

/** `n` questions from `letters`, with missed ones coming up most and ones already right least. */
export function drawKana(s: State, letters: string[], scripts: Script[], modes: KanaMode[], n: number, rng = Math.random): KanaQuestion[] {
  return pickKana(s, letters, scripts, n, rng).map(({ h, script }, i) => makeKana(h, script, modes[(i + Math.floor(rng() * modes.length)) % modes.length]!, rng));
}

/** A letter to write by hand from its romaji; a combination is its two letters. */
export interface KanaWriteCard {
  h: string;
  script: Script;
  guide: boolean;
}

/** Kana characters written in full on their practice pad, or written in a test before. */
export const learnedKana = (s: State) => new Set([...KANA_CHARS].filter((c) => s.kanjiPractice[c] || s.kanji[c] !== undefined));

/** A letter counts as practised when its main character is: きゃ goes with き, as ゃ is just a small や. */
export const isPractised = (known: ReadonlySet<string>, h: string, script: Script) => known.has([...inScript(h, script)][0]!);

/** How many letters there are to write: all of them, or the practised ones. */
export const writableCount = (s: State, letters: string[], scripts: Script[], practisedOnly: boolean) => {
  const known = learnedKana(s);
  return letters.flatMap((h) => scripts.filter((script) => !practisedOnly || isPractised(known, h, script))).length;
};

/** Up to `n` letters to write, picked the same way as the quiz, so missed ones come up most. Only practised ones if asked. */
export function drawKanaWriting(s: State, letters: string[], scripts: Script[], n: number, guide: boolean, rng = Math.random, practisedOnly = false): KanaWriteCard[] {
  const known = learnedKana(s);
  // No repeats: a round is at most every letter once.
  const most = writableCount(s, letters, scripts, practisedOnly);
  return pickKana(s, letters, scripts, Math.min(n, most), rng, (h, script) => !practisedOnly || isPractised(known, h, script)).map(({ h, script }) => ({ h, script, guide }));
}
