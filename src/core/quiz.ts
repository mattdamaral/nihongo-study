// Turns words and grammar lessons into questions.
import { TOPICS } from '../data/grammar';
import { WORDS, type Word } from '../data/words';
import { hasReading, plain, sameSentence, toRomaji, tokens, wordKana, wordRomaji } from './jp';
import { accuracy, isLearned, isWeak, SKILLS, type Skill, type State, type WordStat } from './state';

export type Mode = 'meaning' | 'recall' | 'reading' | 'type' | 'sentence' | 'listen' | 'dictation';
export type ModeChoice = Mode | 'mixed';

/** Which tracked skill each kind of question counts toward. */
export const SKILL_OF: Record<Mode, Skill> = {
  meaning: 'meaning',
  reading: 'reading',
  recall: 'recall',
  type: 'recall',
  sentence: 'recall',
  listen: 'listening',
  dictation: 'listening',
};

export interface Question {
  word: Word;
  mode: Mode;
  /** Four options for the multiple-choice modes, otherwise empty. */
  choices: Word[];
  /** Shuffled pieces for the sentence-building modes, otherwise empty. */
  tiles: string[];
}

export function shuffle<T>(items: readonly T[], rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** How likely a word is to be drawn: 1 if never missed, up to 7 for one missed every time. */
export function missWeight(stat: WordStat | undefined): number {
  if (!stat) return 1;
  return 1 + (1 - (accuracy([stat]) ?? 1)) * 4 + (stat.lastWrong ? 2 : 0);
}

/** How many questions `words` can give: one each, plus a second for weak spots. */
export const questionCount = (s: State, words: Word[]) => words.length + words.filter((w) => isWeak(s, w)).length;

/** Draws up to `size` questions (0 for all). Missed words are likelier to be drawn, and weak spots can come twice. */
export function drawWords(s: State, words: Word[], size = 0, rng = Math.random): Word[] {
  const drawn = [...words, ...words.filter((w) => isWeak(s, w))]
    // Weighted draw without replacement: sort by random^(1/weight), highest first.
    .map((w) => ({ w, key: rng() ** (1 / missWeight(s.words[w.id])) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, size || undefined)
    .map((x) => x.w);
  const out = shuffle(drawn, rng);
  // Keep the two turns of a word apart where there's another word to swap in.
  for (let i = 1; i < out.length; i++) {
    if (out[i] !== out[i - 1]) continue;
    const j = out.findIndex((w, k) => w !== out[i] && out[k - 1] !== out[i] && out[k + 1] !== out[i]);
    if (j >= 0) [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Sentences shorter than this are no puzzle. */
const MIN_TILES = 3;
export const canBuild = (w: Word) => !!w.sentence && tokens(w.sentence.jp).length >= MIN_TILES;

/** Sentence modes need a sentence long enough to take apart; the others work for any word. */
export const canAsk = (w: Word, mode: Mode) => (mode !== 'sentence' && mode !== 'dictation') || canBuild(w);

/** Spreads the chosen question types evenly over `words`. A word that comes up twice gets two types if it can. */
export function assignModes(words: Word[], modes: Mode[], rng = Math.random): Mode[] {
  const used = new Map<string, number>();
  const count = (key: string) => used.get(key) ?? 0;
  return words.map((w) => {
    const options = shuffle(modes.filter((m) => canAsk(w, m)), rng);
    const mode = options.sort((a, b) => count(w.id + a) - count(w.id + b) || count(a) - count(b))[0] ?? modes[0]!;
    for (const key of [mode, w.id + mode]) used.set(key, count(key) + 1);
    return mode;
  });
}

/**
 * Mixed practice asks the weakest skill, and gets more active as the word gets stronger.
 * `canListen` is false when there's no Japanese voice, or the person can't listen right now.
 */
export function pickMode(w: Word, stat: WordStat | undefined, canListen = false, rng = Math.random): Mode {
  if (!stat) return 'meaning';
  const tried = (k: Skill) => stat.skills[k][0] + stat.skills[k][1];
  const score = (k: Skill) => (stat.skills[k][0] + 1) / (stat.skills[k][0] + stat.skills[k][1] * 3 + 2);
  const skills = SKILLS.filter((k) => k !== 'listening' || canListen);
  const untried = skills.find((k) => tried(k) === 0);
  // Words learned before listening existed all lack it; half the time is enough to catch up.
  const skill =
    untried && (untried !== 'listening' || rng() < 0.5)
      ? untried
      : shuffle(skills.filter((k) => tried(k) > 0), rng).sort((a, b) => score(a) - score(b) || tried(a) - tried(b))[0]!;
  if (skill === 'listening') return stat.box >= 2 && canBuild(w) && rng() < 0.5 ? 'dictation' : 'listen';
  if (skill !== 'recall') return skill;
  const options: Mode[] = ['recall'];
  if (stat.box >= 1 && canBuild(w)) options.push('sentence');
  if (stat.box >= 2) options.push('type');
  return options[Math.floor(rng() * options.length)]!;
}

export function makeQuestion(word: Word, wanted: Mode, s: State, rng = Math.random): Question {
  const mode = canBuild(word) ? wanted : wanted === 'sentence' ? 'recall' : wanted === 'dictation' ? 'listen' : wanted;
  const q: Question = { word, mode, choices: [], tiles: [] };
  if (mode === 'sentence' || mode === 'dictation') {
    const answer = tokens(word.sentence!.jp);
    do q.tiles = shuffle(answer, rng);
    while (sameSentence(q.tiles.map(plain), answer.map(plain)));
  } else if (mode !== 'type') {
    // Wrong options are words already learned when there are enough of them.
    // Within that: the same deck first, then words of the same kind, then anywhere.
    const others = shuffle(WORDS.filter((w) => w.id !== word.id), rng);
    const near = (w: Word) => (isLearned(s, w) ? 0 : 3) + (w.deck === word.deck ? 0 : w.pos === word.pos ? 1 : 2);
    q.choices = shuffle([word, ...others.sort((a, b) => near(a) - near(b)).slice(0, 3)], rng);
  }
  return q;
}

/** What a reading option says. Words written in kana ask for romaji as their reading. */
export const readingLabel = (q: Question, choice: Word) => (hasReading(q.word) ? wordKana(choice) : wordRomaji(choice));

const strict = (text: string) =>
  toRomaji(
    text
      .toLowerCase()
      .replace(/ā/g, 'aa')
      .replace(/ī/g, 'ii')
      .replace(/ū/g, 'uu')
      .replace(/ē/g, 'ee')
      .replace(/ō/g, 'ou')
      .replace(/wo/g, 'o')
      .replace(/[\s'’.,。、-]/g, ''),
  );
/** Ignores long vowels, so "kohi" is fine for コーヒー. */
const loose = (text: string) => strict(text).replace(/ou/g, 'o').replace(/([aiueo])\1+/g, '$1');

/** Accepts kanji, kana or romaji. */
export function checkTyped(word: Word, input: string): boolean {
  const text = input.trim();
  if (!text) return false;
  const matches = (w: Word) => text.toUpperCase() === w.id.toUpperCase() || strict(text) === strict(wordRomaji(w)) || strict(text) === strict(wordKana(w));
  if (matches(word)) return true;
  // A loose match must not be a different word: "ie" is 家, not いいえ.
  return loose(text) === loose(wordRomaji(word)) && !WORDS.some(matches);
}

/** Up to `n` questions from the lessons already started, making sure missed ones are in. */
export function drawGrammar(s: State, n: number) {
  const pool = shuffle(TOPICS.filter((t) => s.grammar[t.id]).flatMap((topic) => topic.questions.map((q) => ({ topic, q }))));
  const missed = (x: (typeof pool)[number]) => s.grammar[x.topic.id]![x.q.jp] === false;
  return shuffle([...pool.filter(missed), ...pool.filter((x) => !missed(x))].slice(0, n));
}
