# Nihongo Study

A small web app for learning Japanese words and sentences in any order you like.
Live at https://mattdamaral.github.io/nihongo-study/

- `npm install`, then `npm run dev` to work on it, `npm test` to check the word data and logic.
- Words and sentences are in `src/data/words.ts`, grammar lessons in `src/data/grammar.ts`, conversation patterns in `src/data/talk.ts` (the tests check every question they can make).
- Places in the Scenes tab are in `src/data/scenes.ts`; their drawings are code too, in `src/art` (products in `goods*.ts`, shared pieces in `kit.ts`, one file per place). Kana charts and their quiz are in `src/data/kana.ts`, `src/core/kana.ts` and `src/ui/kana.ts`. The questions each scene can ask (“Practice questions”) are made in `src/data/scene-talk.ts` from that scene's words; `tests/scene-talk.test.ts` checks every one.
- Kanji and kana stroke order comes from [KanjiVG](https://kanjivg.tagaini.net) by Ulrich Apel (CC BY-SA 3.0), copied for just the kanji in the words and the kana in the charts into `src/data/strokes.json`, which keeps that licence. After adding words with new kanji, download a release's “main” zip from KanjiVG's GitHub, unzip it and run `npm run strokes -- <unzipped>/kanji`. Strokes are judged in `src/core/strokes.ts`; the stroke pages, practice pad and writing session (for Kanji and Kana) are `src/ui/kanji.ts`.
- Pushing to `main` deploys the live app; pushing to `dev` deploys the test copy at https://mattdamaral.github.io/nihongo-study/dev/, which has its own save. Settings switches between them.
- Progress lives in the browser's localStorage. Settings has a save code for moving it to another device.
