// Conversation practice: answer a Japanese question by picking the reply that fits.
import { TALK_TOPICS, type TalkTopic } from '../data/talk';
import { standalonePicture } from '../art/kit';
import { ruby, spokenSentence } from '../core/jp';
import { answerTalk } from '../core/state';
import { drawTalk, makeTalk, readyPatterns, type TalkQuestion } from '../core/talk';
import { actions, icon, plural, refresh, state } from './app';
import { SLOW, speakButton } from './speaker';
import { canSpeak } from './speech';
import { startRun, type Card } from './run';
import { mixed, sentenceBox, toggle } from './views';

const ROUND = 10;

/** No topics picked means all of them. */
const setup = { topics: new Set<TalkTopic>(), listen: false, includeNew: false };

export function talkCard(): string {
  const ready = (topics: ReadonlySet<TalkTopic>) => readyPatterns(state, topics, setup.includeNew).length;
  for (const t of setup.topics) if (!ready(new Set([t]))) setup.topics.delete(t);
  const n = ready(setup.topics);
  return `<section class="card talk"><h3>Conversation</h3><p class="muted">Answer a question by picking the reply that fits. The words change every time.</p>
    <div class="opts">${toggle('talkTopic', '', !setup.topics.size, 'Everything')}${TALK_TOPICS.map(([id, name]) => {
      const count = ready(new Set([id]));
      return toggle('talkTopic', id, setup.topics.has(id), name, count ? plural(count, 'question type') : 'Learn more words first', !count);
    }).join('')}</div>
    <div class="opts">${canSpeak ? toggle('talkSet', 'listen', setup.listen, 'Listen only', setup.listen ? 'On: the question isn’t written' : 'Off: you can read the question') : ''}${toggle('talkSet', 'includeNew', setup.includeNew, 'Include new words', setup.includeNew ? 'On: any word can come up' : 'Off: only words you’ve learned')}</div>
    ${
      n
        ? `<button class="btn gold wide" data-a="startTalk">Start conversation ${icon('next')}</button>`
        : '<p>You need a few more learned words for this. Learn some food words and basic verbs, or turn on “Include new words”.</p>'
    }</section>`;
}

const asQuestion = (jp: string) => spokenSentence(jp).replace('。', '？');
/** Lets the line wrap only between words, keeping particles and です with the word before them. */
const whole = (jp: string) =>
  jp
    .split(/ (?!(?:は|が|を|に|で|と|の|か|な|から|まで|です)(?: |$))/)
    .map((part) => `<span>${ruby(part.replaceAll(' ', ''), state.furigana)}</span>`)
    .join('');

/** One question as a card. `again` makes another like it, for when it was missed. */
export function talkQuestion(t: TalkQuestion, again: () => TalkQuestion | null, listen = false): Card {
  const { pattern, q, right, options } = t;
  const picture = t.picture ? `<div class="talk-picture">${standalonePicture(t.picture)}</div>` : '';
  return {
    head: (_, quiet) =>
      picture +
      (listen && !quiet
        ? `<h1 class="sr-only">Listen to the question</h1><div class="listen">${speakButton(asQuestion(q.jp), 'huge')}${speakButton(asQuestion(q.jp), 'slow', SLOW, 'Slow')}</div>`
        : `<div class="ask-line"><h1 class="jp" lang="ja">${whole(q.jp)}？</h1>${speakButton(asQuestion(q.jp))}</div>`),
    prompt: 'Pick the reply that fits',
    options: options.map((o) => whole(o.jp)),
    right: options.indexOf(right),
    long: true,
    ask: asQuestion(q.jp),
    listening: listen,
    answer: spokenSentence(right.jp),
    feedback: (picked) => {
      const why = (o: TalkQuestion['options'][number]) => ('why' in o ? mixed(o.why) : '');
      const chosen = picked === null ? null : options[picked]!;
      const others = options.filter((o) => o !== right && o !== chosen);
      return `${chosen && chosen !== right ? `<p class="why">${why(chosen)}</p>` : ''}
        ${sentenceBox(q, 'Question · tap a word')}${sentenceBox(right, 'Reply · tap a word')}
        <h3>Why not the others?</h3><ul class="others">${[...(chosen && chosen !== right ? [chosen] : []), ...others]
          .map((o) => `<li><span class="jp" lang="ja">${whole(o.jp)}</span><span>${o.en}</span>${o === chosen ? '' : `<small>${why(o)}</small>`}</li>`)
          .join('')}</ul>`;
    },
    missedLine: `<span class="jp" lang="ja">${whole(q.jp)}？</span><span>${q.en}</span>`,
    record: (ok) => answerTalk(state, pattern.id, ok),
    // The same pattern with other words, so it's the question that has to be understood.
    retry: () => talkQuestion(again() ?? t, again, listen),
  };
}

Object.assign(actions, {
  talkTopic: (id: string) => {
    if (!id) setup.topics.clear();
    else if (!setup.topics.delete(id as TalkTopic)) setup.topics.add(id as TalkTopic);
    refresh();
  },
  talkSet: (key: string) => {
    if (key !== 'listen' && key !== 'includeNew') return;
    setup[key] = !setup[key];
    refresh();
  },
  startTalk: () =>
    startRun(drawTalk(state, setup.topics, setup.includeNew, ROUND).map((t) => talkQuestion(t, () => makeTalk(state, t.pattern, setup.includeNew), setup.listen)), {
      label: 'Conversation',
      back: 'practice',
      exits: [['Back to Practice', 'practice']],
    }),
} satisfies typeof actions);
