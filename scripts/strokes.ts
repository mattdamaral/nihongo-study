// Copies the stroke order of every kanji in the app's words, and every kana in the charts, from KanjiVG into src/data/strokes.json.
// KanjiVG (https://kanjivg.tagaini.net) is by Ulrich Apel, CC BY-SA 3.0; the JSON keeps that licence.
// Run with: npm run strokes -- <folder of KanjiVG's kanji/*.svg> (from a release's "main" zip)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORDS } from '../src/data/words.ts';
import { ROWS, toKatakana } from '../src/data/kana.ts';

const dir = process.argv[2];
if (!dir) throw new Error('Give the folder of KanjiVG svg files.');

const KANJI = /\p{Script=Han}/u;
const kanji = [...new Set(WORDS.flatMap((w) => [...w.id].filter((c) => KANJI.test(c))))].sort();
const hiragana = [...new Set(ROWS.flatMap((r) => [...r.kana.join('')]))];
const kana = [...hiragana, ...hiragana.map(toKatakana)];

/** Each stroke: its path, then where KanjiVG puts its number. */
const out: Record<string, [string, number, number][]> = {};
for (const c of [...kanji, ...kana]) {
  const svg = readFileSync(join(dir, `${c.codePointAt(0)!.toString(16).padStart(5, '0')}.svg`), 'utf8');
  const paths = [...svg.matchAll(/<path id="kvg:[^"]*-s(\d+)"[^>]*\sd="([^"]+)"/g)].map((m) => [Number(m[1]), m[2]!] as const);
  const numbers = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)<\/text>/g)].map((m) => [Number(m[3]), Number(m[1]), Number(m[2])] as const);
  paths.sort((a, b) => a[0] - b[0]);
  if (!paths.length || paths.some(([n], i) => n !== i + 1) || numbers.length !== paths.length) throw new Error(`Odd strokes in ${c}`);
  out[c] = paths.map(([n, d]) => {
    const [, x, y] = numbers.find(([k]) => k === n)!;
    return [d, x, y];
  });
}
writeFileSync(new URL('../src/data/strokes.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`${kanji.length} kanji, ${kana.length} kana`);
