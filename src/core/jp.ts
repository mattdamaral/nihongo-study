// Helpers for Japanese text: reading markup, furigana and romaji.
import { GLOSS, WORD_BY_ID, type Word } from '../data/words';

/** 食[た]べる → 食べる */
export const plain = (markup: string) => markup.replace(/\[[^\]]*\]/g, '');
/** 食[た]べる → たべる */
export const kana = (markup: string) => markup.replace(/[一-龯々A-Z]+\[([^\]]*)\]/g, '$1');
export const hasKanji = (text: string) => /[一-龯々]/.test(text);
export const tokens = (sentence: string) => sentence.split(' ');

/** Markup → HTML, with the reading above each kanji when `furigana` is on. */
export const ruby = (markup: string, furigana = true) =>
  furigana ? markup.replace(/([一-龯々A-Z]+)\[([^\]]*)\]/g, '<ruby>$1<rt>$2</rt></ruby>') : plain(markup);

const ROWS: Record<string, string> = {
  あいうえお: 'a i u e o',
  かきくけこ: 'ka ki ku ke ko',
  がぎぐげご: 'ga gi gu ge go',
  さしすせそ: 'sa shi su se so',
  ざじずぜぞ: 'za ji zu ze zo',
  たちつてと: 'ta chi tsu te to',
  だぢづでど: 'da ji zu de do',
  なにぬねの: 'na ni nu ne no',
  はひふへほ: 'ha hi fu he ho',
  ばびぶべぼ: 'ba bi bu be bo',
  ぱぴぷぺぽ: 'pa pi pu pe po',
  まみむめも: 'ma mi mu me mo',
  やゆよ: 'ya yu yo',
  らりるれろ: 'ra ri ru re ro',
  わをん: 'wa o n',
};
const ROMAJI: Record<string, string> = {};
for (const [chars, sounds] of Object.entries(ROWS)) {
  const list = sounds.split(' ');
  [...chars].forEach((c, i) => (ROMAJI[c] = list[i]!));
}
const SMALL: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
/** Small vowels replace the one before them: ティ → ti, チェ → che. */
const SMALL_VOWEL: Record<string, string> = { ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };

/** Kana → romaji, spelled letter by letter: がっこう → gakkou, コーヒー → koohii. */
export function toRomaji(text: string): string {
  const hira = text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  let out = '';
  let double = false;
  for (const c of hira) {
    if (c === 'っ') {
      double = true;
    } else if (c === 'ー') {
      out += out.at(-1) ?? '';
    } else if (SMALL[c]) {
      // き+ゃ → kya, but し+ゃ → sha
      out = out.slice(0, -1) + (/(sh|ch|j)i$/.test(out) ? '' : 'y') + SMALL[c];
    } else if (SMALL_VOWEL[c]) {
      out = out.slice(0, -1) + SMALL_VOWEL[c];
    } else {
      const r = ROMAJI[c] ?? c;
      out += double ? (r.startsWith('ch') ? 't' : r[0]) + r : r;
      double = false;
    }
  }
  return out;
}

export const wordKana = (w: Word) => kana(w.jp);
/** Whether the kana says more than the word as written (kanji, or letters like ATM). */
export const hasReading = (w: Word) => wordKana(w) !== w.id;
export const wordRomaji = (w: Word) => w.romaji ?? toRomaji(kana(w.jp));

/** は and を are said "wa" and "o" when they're particles. */
export const sentenceRomaji = (s: string) =>
  tokens(s)
    .map((t) => (t === 'は' ? 'wa' : toRomaji(kana(t)).replace('、', ',')))
    .join(' ');

// Written forms a voice could read another way (辛い: karai or tsurai), so it gets the kana instead.
const AMBIGUOUS = new Set('家 私 上 下 何 何人 日本 今日 明日 昨日 辛い 開ける 開けます 降ります 入る 入ります'.split(' '));

/** What to give the voice for one word or sentence token said on its own. */
export function spokenToken(markup: string): string {
  const text = plain(markup).replace('、', '');
  if (text === 'は') return 'わ';
  if (text === 'を') return 'お';
  // A lone kanji has several readings too. Longer words sound more natural from their kanji.
  return AMBIGUOUS.has(text) || /^[一-龯]$/.test(text) ? kana(markup).replace('、', '') : text;
}

export const spokenSentence = (s: string) =>
  tokens(s)
    .map((t) => (AMBIGUOUS.has(plain(t)) ? kana(t) : plain(t)))
    .join('') + '。';

const ENDINGS: [ending: string, base: string, name: string][] = [
  ['ませんでした', 'ます', 'Past negative'],
  ['ました', 'ます', 'Past'],
  ['ません', 'ます', 'Negative'],
  ['たくないです', 'ます', '“Don’t want to” form'],
  ['たいです', 'ます', '“Want to” form'],
  ['くないです', 'い', 'Negative'],
];

/** Meaning of one sentence token, for tap-to-define. `word` is the category word it comes from, if any. */
export function define(token: string): { en: string; word?: Word } | null {
  const text = plain(token).replace('、', '');
  const word = WORD_BY_ID.get(text);
  if (word) return { en: word.en, word };
  const gloss = GLOSS[text];
  if (gloss) {
    // “ate (past of 食べます)” → 食べます → “eat (polite form of 食べる)” → 食べる
    const base = / (?:of|from) ([^\s,:)]+)/.exec(gloss)?.[1];
    const from = base && define(base)?.word;
    return { en: gloss, ...(from ? { word: from } : {}) };
  }
  for (const [ending, base, name] of ENDINGS) {
    if (!text.endsWith(ending)) continue;
    const plainForm = text.slice(0, -ending.length) + base;
    const d = define(plainForm);
    if (d) return { ...d, en: `${name} of ${plainForm}: ${d.en.replace(/ \(.*/, '')}` };
  }
  return null;
}

// A phrase like 寿司を can move around in a sentence; the verb at the end can't.
const PHRASE_END = new Set('は が を に で と まで から 毎日 明日 たくさん 一つ 二つ 二枚'.split(' '));

function phrases(list: string[]): string[] {
  const out: string[] = [];
  let part = '';
  for (const t of list) {
    part += t;
    if (PHRASE_END.has(t)) {
      out.push(part);
      part = '';
    }
  }
  return [...out, part];
}

/** True if `built` is the sentence, or the same phrases in another valid order. */
export function sameSentence(built: string[], answer: string[]): boolean {
  const a = phrases(built);
  const b = phrases(answer);
  return a.at(-1) === b.at(-1) && [...a].sort().join('|') === [...b].sort().join('|');
}
