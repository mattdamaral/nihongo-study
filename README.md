# Nihongo Study

A small web app for learning Japanese words and sentences in any order you like.
Live at https://mattdamaral.github.io/nihongo-study/

- `npm install`, then `npm run dev` to work on it, `npm test` to check the word data and logic.
- Words and sentences are in `src/data/words.ts`, grammar lessons in `src/data/grammar.ts`.
- Pushing to `main` deploys the live app; pushing to `dev` deploys the test copy at https://mattdamaral.github.io/nihongo-study/dev/, which has its own save. Settings switches between them.
- Progress lives in the browser's localStorage. Settings has a save code for moving it to another device.
