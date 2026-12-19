// Helpers for Japanese text: reading markup, furigana and romaji.
import { GLOSS, WORD_BY_ID, type Word } from '../data/words';

/** 食[た]べる → 食べる */
export const plain = (markup: string) => markup.replace(/\[[^\]]*\]/g, '');
/** 食[た]べる → たべる */
export const kana = (markup: string) => markup.replace(/[一-龯々]+\[([^\]]*)\]/g, '$1');
export const hasKanji = (text: string) => /[一-龯々]/.test(text);
export const tokens = (sentence: string) => sentence.split(' ');

/** Markup → HTML, with the reading above each kanji when `furigana` is on. */
export const ruby = (markup: string, furigana = true) =>
  furigana ? markup.replace(/([一-龯々]+)\[([^\]]*)\]/g, '<ruby>$1<rt>$2</rt></ruby>') : plain(markup);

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
    } else {
      const r = ROMAJI[c] ?? c;
      out += double ? (r.startsWith('ch') ? 't' : r[0]) + r : r;
      double = false;
    }
  }
  return out;
}

export const wordKana = (w: Word) => kana(w.jp);
export const wordRomaji = (w: Word) => w.romaji ?? toRomaji(kana(w.jp));

/** は and を are said "wa" and "o" when they're particles. */
export const sentenceRomaji = (s: string) =>
  tokens(s)
    .map((t) => (t === 'は' ? 'wa' : toRomaji(kana(t)).replace('、', ',')))
    .join(' ');

/** Meaning of one sentence token, for tap-to-define. */
export function define(token: string): { en: string; word?: Word } | null {
  const text = plain(token).replace('、', '');
  const word = WORD_BY_ID.get(text);
  if (word) return { en: word.en, word };
  return GLOSS[text] ? { en: GLOSS[text] } : null;
}

// A phrase like 寿司を can move around in a sentence; the verb at the end can't.
const PHRASE_END = new Set(['は', 'が', 'を', 'に', 'で', 'と', '毎日', 'たくさん', '一つ', '二つ']);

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
