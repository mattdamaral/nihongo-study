// Hiragana in chart order; katakana is the same letters shifted, so it's made from these.
// A blank keeps a chart cell empty, so every row lines up under a, i, u, e, o.

export type Script = 'hiragana' | 'katakana';
export type KanaGroup = 'basic' | 'voiced' | 'combo';

export interface KanaRow {
  id: string;
  group: KanaGroup;
  /** Hiragana, one per column; '' for an empty cell. */
  kana: string[];
}

const row = (id: string, group: KanaGroup, letters: string): KanaRow => ({ id, group, kana: letters.split(' ').map((k) => (k === '_' ? '' : k)) });

export const ROWS: KanaRow[] = [
  row('a', 'basic', 'あ い う え お'),
  row('ka', 'basic', 'か き く け こ'),
  row('sa', 'basic', 'さ し す せ そ'),
  row('ta', 'basic', 'た ち つ て と'),
  row('na', 'basic', 'な に ぬ ね の'),
  row('ha', 'basic', 'は ひ ふ へ ほ'),
  row('ma', 'basic', 'ま み む め も'),
  row('ya', 'basic', 'や _ ゆ _ よ'),
  row('ra', 'basic', 'ら り る れ ろ'),
  row('wa', 'basic', 'わ _ _ _ を'),
  row('n', 'basic', 'ん _ _ _ _'),
  row('ga', 'voiced', 'が ぎ ぐ げ ご'),
  row('za', 'voiced', 'ざ じ ず ぜ ぞ'),
  row('da', 'voiced', 'だ ぢ づ で ど'),
  row('ba', 'voiced', 'ば び ぶ べ ぼ'),
  row('pa', 'voiced', 'ぱ ぴ ぷ ぺ ぽ'),
  row('kya', 'combo', 'きゃ きゅ きょ'),
  row('sha', 'combo', 'しゃ しゅ しょ'),
  row('cha', 'combo', 'ちゃ ちゅ ちょ'),
  row('nya', 'combo', 'にゃ にゅ にょ'),
  row('hya', 'combo', 'ひゃ ひゅ ひょ'),
  row('mya', 'combo', 'みゃ みゅ みょ'),
  row('rya', 'combo', 'りゃ りゅ りょ'),
  row('gya', 'combo', 'ぎゃ ぎゅ ぎょ'),
  row('ja', 'combo', 'じゃ じゅ じょ'),
  row('bya', 'combo', 'びゃ びゅ びょ'),
  row('pya', 'combo', 'ぴゃ ぴゅ ぴょ'),
];

export const GROUPS: [KanaGroup, string, string][] = [
  ['basic', 'Basic', 'あ か さ …'],
  ['voiced', 'Voiced', 'が ざ ぱ …'],
  ['combo', 'Combinations', 'きゃ しゅ …'],
];

export const toKatakana = (h: string) => h.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
export const inScript = (h: string, s: Script) => (s === 'katakana' ? toKatakana(h) : h);

/** Romaji, Hepburn style. ぢ and づ sound like じ and ず, so they're never offered side by side. */
const ROMAJI: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'wo', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
};
const SMALL: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };

/** Romaji for a hiragana letter or combination: しゃ → sha, きょ → kyo. */
export function romajiOf(h: string): string {
  const [first, small] = [...h];
  const base = ROMAJI[first!]!;
  if (!small) return base;
  return /^(sh|ch|j)i$/.test(base) ? base.slice(0, -1) + SMALL[small] : base.slice(0, -1) + 'y' + SMALL[small];
}

/** Hiragana for a letter in either script. */
export const toHiragana = (k: string) => k.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** Every single character in the charts with its stroke order, small ゃ ゅ ょ included, in both scripts. */
export const KANA_CHARS: ReadonlySet<string> = (() => {
  const h = [...new Set(ROWS.flatMap((r) => [...r.kana.join('')]))];
  return new Set([...h, ...h.map(toKatakana)]);
})();
/** "ka" for か or カ; "small ya" for ゃ. */
export const nameOf = (k: string) => {
  const h = toHiragana(k);
  return SMALL[h] ? `small y${SMALL[h]}` : romajiOf(h);
};

/** Every letter, in chart order. */
export const ALL_KANA = ROWS.flatMap((r) => r.kana.filter(Boolean));
export const ROW_OF = new Map(ROWS.flatMap((r) => r.kana.filter(Boolean).map((k) => [k, r] as const)));
/** Column a/i/u/e/o, or for combinations the small ゃ ゅ ょ. */
export const vowelOf = (h: string) => romajiOf(h).at(-1)!;

/** Letters that are easy to mix up, so they make good wrong answers. Hiragana and katakana separately. */
export const LOOKALIKES: string[][] = [
  ['さ', 'ち', 'き'], ['ぬ', 'め'], ['る', 'ろ'], ['ね', 'れ', 'わ'], ['は', 'ほ', 'け'], ['い', 'こ', 'り'],
  ['あ', 'お', 'む'], ['ま', 'も'], ['く', 'へ'], ['う', 'つ', 'ら'], ['た', 'な'], ['ぬ', 'の'], ['し', 'つ'], ['そ', 'て'],
  ['シ', 'ツ', 'ン', 'ソ'], ['ク', 'ケ', 'タ', 'ワ'], ['ウ', 'ワ', 'フ'], ['コ', 'ユ', 'ヨ'], ['チ', 'テ', 'ナ'], ['ス', 'ヌ', 'ラ'],
  ['メ', 'ナ'], ['ア', 'マ', 'ム'], ['ノ', 'メ', 'ン'], ['セ', 'サ', 'ヤ'], ['エ', 'ユ', 'ニ'], ['ル', 'レ'], ['ハ', 'ヘ'], ['カ', 'ヤ'],
];
