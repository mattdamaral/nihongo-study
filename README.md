# Nihongo Study

A small web app for learning Japanese words and sentences in any order you like.
Live at https://mattdamaral.github.io/nihongo-study/

- `npm install`, then `npm run dev` to work on it, `npm test` to check the word data and logic.
- Words and sentences are in `src/data/words.ts`, grammar lessons in `src/data/grammar.ts`, conversation patterns in `src/data/talk.ts` (the tests check every question they can make).
- Places in the Scenes tab are in `src/data/scenes.ts`; their drawings are code too, in `src/art` (products in `goods*.ts`, shared pieces in `kit.ts`, one file per place).
- Pushing to `main` deploys the live app; pushing to `dev` deploys the test copy at https://mattdamaral.github.io/nihongo-study/dev/, which has its own save. Settings switches between them.
- Progress lives in the browser's localStorage. Settings has a save code for moving it to another device.
