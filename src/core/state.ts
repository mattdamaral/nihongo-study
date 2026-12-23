// Everything the app remembers. Saved to localStorage; no account, no server.
import { TOPIC_BY_ID } from '../data/grammar';
import { ALL_KANA, KANA_CHARS, toKatakana } from '../data/kana';
import { SCENE_PATTERN_IDS } from '../data/scene-talk';
import { PATTERN_IDS } from '../data/talk';
import { WORD_BY_ID, type Word } from '../data/words';
import { IS_DEV } from './build';

export type Skill = 'meaning' | 'reading' | 'recall' | 'listening';
export const SKILLS: readonly Skill[] = ['meaning', 'reading', 'recall', 'listening'];

export interface WordStat {
  /** Spaced-repetition level; see INTERVALS. */
  box: number;
  /** Epoch ms when the word is next due. */
  due: number;
  lastWrong: boolean;
  /** [right, wrong] per skill. */
  skills: Record<Skill, [number, number]>;
}

export interface State {
  version: 1;
  words: Record<string, WordStat>;
  saved: string[];
  /** Grammar topic → its answered questions (by sentence) → whether the last answer was right. */
  grammar: Record<string, Record<string, boolean>>;
  /** Conversation pattern → whether the last answer was right. */
  talk: Record<string, boolean>;
  /** Kana letter (hiragana and katakana apart) → whether the last answer was right. */
  kana: Record<string, boolean>;
  /** Handwriting: kanji or kana character → whether it was last written right, without hints. */
  kanji: Record<string, boolean>;
  /** Handwriting: kanji or kana character → times written in full on its practice pad. */
  kanjiPractice: Record<string, number>;
  /** Local day → answers given that day. */
  days: Record<string, number>;
  xp: number;
  goal: number;
  furigana: boolean;
  romaji: boolean;
  /** Play a sound after each answer. */
  sound: boolean;
  /** Say words and sentences aloud when they come up in lessons and practice. */
  autoplay: boolean;
  /** The tutorial was finished or skipped. */
  tourSeen: boolean;
}

export const GOALS = [10, 20, 40];
// Same origin as Nihongo Aidoru, so the key must be this app's own.
const LIVE_KEY = 'nihongo-study:save';
// The dev copy keeps its own save, so testing never touches real progress.
const SAVE_KEY = IS_DEV ? 'nihongo-study-dev:save' : LIVE_KEY;

/** Days until a word comes back, by box. Box 0 is due right away. */
export const INTERVALS = [0, 1, 3, 7, 14, 30, 60];
export const STRONG_BOX = 4;

export const defaultState = (): State => ({
  version: 1,
  words: {},
  saved: [],
  grammar: {},
  talk: {},
  kana: {},
  kanji: {},
  kanjiPractice: {},
  days: {},
  xp: 0,
  goal: 20,
  furigana: true,
  romaji: true,
  sound: true,
  autoplay: true,
  tourSeen: false,
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

/** Validates parsed JSON, dropping anything unknown. Returns null if it isn't a save. */
export function parseState(raw: unknown): State | null {
  if (!isObj(raw) || raw.version !== 1) return null;
  const s = defaultState();
  for (const [id, w] of Object.entries(isObj(raw.words) ? raw.words : {})) {
    if (!WORD_BY_ID.has(id) || !isObj(w)) continue;
    const stat = newStat(count(w.due));
    stat.box = Math.min(count(w.box), INTERVALS.length - 1);
    stat.lastWrong = w.lastWrong === true;
    for (const k of SKILLS) {
      const pair = isObj(w.skills) ? w.skills[k] : null;
      if (Array.isArray(pair)) stat.skills[k] = [count(pair[0]), count(pair[1])];
    }
    s.words[id] = stat;
  }
  if (Array.isArray(raw.saved)) s.saved = [...new Set(raw.saved)].filter((id): id is string => WORD_BY_ID.has(id as string));
  for (const [id, answers] of Object.entries(isObj(raw.grammar) ? raw.grammar : {})) {
    const known = TOPIC_BY_ID.get(id)?.questions.filter((q) => isObj(answers) && typeof answers[q.jp] === 'boolean') ?? [];
    if (known.length) s.grammar[id] = Object.fromEntries(known.map((q) => [q.jp, (answers as Record<string, boolean>)[q.jp]!]));
  }
  for (const [id, right] of Object.entries(isObj(raw.talk) ? raw.talk : {})) {
    if ((PATTERN_IDS.has(id) || SCENE_PATTERN_IDS.has(id)) && typeof right === 'boolean') s.talk[id] = right;
  }
  for (const [k, right] of Object.entries(isObj(raw.kana) ? raw.kana : {})) {
    if (KANA_KEYS.has(k) && typeof right === 'boolean') s.kana[k] = right;
  }
  for (const [k, right] of Object.entries(isObj(raw.kanji) ? raw.kanji : {})) {
    if (writable(k) && typeof right === 'boolean') s.kanji[k] = right;
  }
  for (const [k, n] of Object.entries(isObj(raw.kanjiPractice) ? raw.kanjiPractice : {})) {
    if (writable(k) && Number.isInteger(n) && (n as number) > 0) s.kanjiPractice[k] = n as number;
  }
  for (const [day, n] of Object.entries(isObj(raw.days) ? raw.days : {})) {
    if (/^\d{4}-\d\d-\d\d$/.test(day) && count(n)) s.days[day] = count(n);
  }
  s.xp = count(raw.xp);
  if (GOALS.includes(raw.goal as number)) s.goal = raw.goal as number;
  s.furigana = raw.furigana !== false;
  s.romaji = raw.romaji !== false;
  s.sound = raw.sound !== false;
  s.autoplay = raw.autoplay !== false;
  s.tourSeen = raw.tourSeen === true;
  return s;
}

export function load(): State {
  try {
    // Until the dev copy has a save, it starts from the live progress.
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LIVE_KEY);
    return parseState(JSON.parse(raw ?? 'null')) ?? defaultState();
  } catch {
    return defaultState();
  }
}

/** Returns false if the browser refused (storage full or blocked). */
export function store(s: State): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export const isSaveKey = (key: string | null) => key === SAVE_KEY;

// --- Days, streak, level ---

/** Local calendar day as "YYYY-MM-DD", `offset` days from now. */
export function localDay(now: number, offset = 0): string {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Days in a row with any practice. Today not being done yet doesn't break it. */
export function dayStreak(s: State, now = Date.now()): number {
  const today = s.days[localDay(now)] ? 1 : 0;
  let before = 0;
  while (s.days[localDay(now, -before - 1)]) before++;
  return today + before;
}

const XP_PER_LEVEL = 200;
export const level = (s: State) => Math.floor(s.xp / XP_PER_LEVEL) + 1;

// --- Spaced repetition ---

export const newStat = (due: number): WordStat => ({
  box: 0,
  due,
  lastWrong: false,
  skills: { meaning: [0, 0], reading: [0, 0], recall: [0, 0], listening: [0, 0] },
});

/** Start of the local day `days` from now, so reviews are ready in the morning. */
function dueIn(days: number, now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** Marks a word as met. It's due right away until it's answered correctly. */
export function introduce(s: State, id: string, now = Date.now()) {
  s.words[id] ??= newStat(now);
}

/** "I already know this": skips the early steps but still checks back later. */
export function markKnown(s: State, id: string, now = Date.now()) {
  introduce(s, id, now);
  const w = s.words[id]!;
  w.box = Math.max(w.box, STRONG_BOX);
  w.due = dueIn(INTERVALS[w.box]!, now);
  w.lastWrong = false;
}

export function answer(s: State, id: string, skill: Skill, right: boolean, now = Date.now()) {
  introduce(s, id, now);
  const w = s.words[id]!;
  w.skills[skill][right ? 0 : 1]++;
  w.lastWrong = !right;
  if (!right) {
    w.box = Math.floor(w.box / 2);
    w.due = now;
  } else if (w.due <= now) {
    // Extra practice before a word is due is free: it never pushes the next review away.
    w.box = Math.min(w.box + 1, INTERVALS.length - 1);
    w.due = dueIn(INTERVALS[w.box]!, now);
  }
  countAnswer(s, right, now);
}

/** Every answer counts toward the daily goal and streak; right ones earn XP. */
function countAnswer(s: State, right: boolean, now: number) {
  const day = localDay(now);
  s.days[day] = (s.days[day] ?? 0) + 1;
  if (right) s.xp += 10;
}

export function answerGrammar(s: State, topic: string, sentence: string, right: boolean, now = Date.now()) {
  (s.grammar[topic] ??= {})[sentence] = right;
  countAnswer(s, right, now);
}

/** A character that can be written by hand on a pad: a kanji or a kana letter. */
const writable = (k: string) => /^\p{Script=Han}$/u.test(k) || KANA_CHARS.has(k);
const KANA_KEYS = new Set(ALL_KANA.flatMap((h) => [h, toKatakana(h)]));

export function answerKana(s: State, key: string, right: boolean, now = Date.now()) {
  s.kana[key] = right;
  countAnswer(s, right, now);
}

/** A kana letter written by hand: the letter's result, as in the quiz, and each character's handwriting result. One answer. */
export function answerKanaWriting(s: State, key: string, right: boolean, now = Date.now()) {
  for (const c of key) s.kanji[c] = right;
  answerKana(s, key, right, now);
}

/** A kanji or kana written in full on its practice pad. Not scored, so not an answer. */
export function practiseKanji(s: State, kanji: string) {
  s.kanjiPractice[kanji] = (s.kanjiPractice[kanji] ?? 0) + 1;
}

/** One written word: each of its kanji, and whether it was right. Counts as one answer. */
export function answerKanji(s: State, results: [kanji: string, right: boolean][], now = Date.now()) {
  for (const [k, right] of results) s.kanji[k] = right;
  countAnswer(s, results.every(([, right]) => right), now);
}

export function answerTalk(s: State, pattern: string, right: boolean, now = Date.now()) {
  s.talk[pattern] = right;
  countAnswer(s, right, now);
}

export function accuracy(stats: WordStat[], skills: readonly Skill[] = SKILLS): number | null {
  let right = 0;
  let total = 0;
  for (const w of stats) {
    for (const k of skills) {
      right += w.skills[k][0];
      total += w.skills[k][0] + w.skills[k][1];
    }
  }
  return total ? right / total : null;
}

export const isLearned = (s: State, w: Word) => !!s.words[w.id];
export const isDue = (s: State, w: Word, now = Date.now()) => (s.words[w.id]?.due ?? Infinity) <= now;
export const isStrong = (s: State, w: Word) => (s.words[w.id]?.box ?? 0) >= STRONG_BOX;
/** Missed last time, or wrong more than 30% of the time. */
export function isWeak(s: State, w: Word): boolean {
  const stat = s.words[w.id];
  return !!stat && (stat.lastWrong || (accuracy([stat]) ?? 1) < 0.7);
}
