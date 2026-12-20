// The Grammar tab: a list of lessons, one page per lesson, and fill-the-gap practice.
import { TOPIC_BY_ID, TOPICS, type GrammarQuestion, type Topic } from '../data/grammar';
import { ruby, spokenSentence, spokenToken, tokens } from '../core/jp';
import { drawGrammar, shuffle } from '../core/quiz';
import { answerGrammar } from '../core/state';
import { actions, bar, icon, percent, plural, state } from './app';
import { startRun, type Card } from './run';
import { speakButton } from './speaker';
import { learnTabs, mixed, sentenceBox, title } from './views';

const REVIEW_SIZE = 10;

const rightCount = (t: Topic) => Object.values(state.grammar[t.id] ?? {}).filter(Boolean).length;
const isStarted = (t: Topic) => !!state.grammar[t.id];

// --- Lesson list and lesson page ---

export function grammar(id = ''): string {
  const t = TOPIC_BY_ID.get(id);
  if (t) return lesson(t);
  const started = TOPICS.filter(isStarted);
  const groups = [...new Set(TOPICS.map((x) => x.group))];
  return `${learnTabs('grammar')}${title('Grammar', 'Short lessons on how sentences work. Start anywhere.')}
    ${started.length ? `<button class="btn gold wide" data-a="grammarReview">Review ${plural(started.length, 'started lesson')} ${icon('next')}</button>` : ''}
    ${groups
      .map(
        (g) => `<section class="topics"><h2>${g}</h2>${TOPICS.filter((x) => x.group === g)
          .map((x) => {
            const right = rightCount(x);
            const total = x.questions.length;
            return `<button class="card topic" data-a="go" data-v="grammar/${x.id}"><b>${x.title}</b><span class="pattern">${mixed(x.pattern)}</span>
              ${isStarted(x) ? `${bar(percent(right, total), `${x.title} progress`)}<small>${right} / ${total} right</small>` : '<small>Not started</small>'}</button>`;
          })
          .join('')}</section>`,
      )
      .join('')}`;
}

function lesson(t: Topic): string {
  const next = TOPICS[TOPICS.indexOf(t) + 1];
  return `${title(t.title, `${t.group} · ${isStarted(t) ? `${rightCount(t)} / ${t.questions.length} right` : 'Not started'}`, `<button class="icon-btn" data-a="go" data-v="grammar" aria-label="All lessons">${icon('back')}</button>`)}
    <section class="card rule"><p class="pattern big">${mixed(t.pattern)}</p>${t.explain.map((p) => `<p>${mixed(p)}</p>`).join('')}
      ${t.table ? `<ul class="forms">${t.table.map(([form, en]) => `<li><span class="jp" lang="ja">${ruby(form, state.furigana)}</span><span>${en}</span>${speakButton(spokenToken(form))}</li>`).join('')}</ul>` : ''}</section>
    <section class="card rule"><h3>Examples</h3>${t.examples.map((x) => sentenceBox(x, 'Tap a word')).join('')}</section>
    <button class="btn gold wide" data-a="grammarPractice" data-v="${t.id}">Practice ${plural(t.questions.length, 'question')} ${icon('next')}</button>
    ${next ? `<button class="btn wide" data-a="go" data-v="grammar/${next.id}">Next lesson: ${next.title}</button>` : ''}`;
}

// --- Practice ---

/** The sentence with its gap. The gap is always as wide as the longest option, so filling it moves nothing. */
function gapSentence(q: GrammarQuestion, options: string[], done: boolean): string {
  const gap = `<span class="gap ${done ? 'filled' : ''}">${options
    .map((o) => `<span ${done && o === q.answer ? '' : 'class="ghost" aria-hidden="true"'}>${ruby(o, state.furigana)}</span>`)
    .join('')}${done ? '' : '<span class="sr-only">blank</span>'}</span>`;
  return `<p class="gap-line jp" lang="ja">${tokens(q.jp)
    .map((t, i) => (i === q.gap ? gap : `<span>${ruby(t, state.furigana)}</span>`))
    .join(' ')}</p>`;
}

function card({ topic, q }: { topic: Topic; q: GrammarQuestion }): Card {
  const options = shuffle([q.answer, ...q.wrong]);
  return {
    head: (done) => `<h1 class="latin">${q.en}</h1>${gapSentence(q, options, done)}`,
    prompt: 'Fill the gap',
    options: options.map((o) => ruby(o, state.furigana)),
    right: options.indexOf(q.answer),
    answer: spokenSentence(q.jp),
    feedback: () => `<h2>${topic.title}</h2><p>${mixed(topic.tip)}</p>${sentenceBox(q, 'Tap a word')}`,
    missedLine: `<span class="jp" lang="ja">${ruby(q.jp, state.furigana)}</span><span>${q.en}</span>`,
    record: (right) => answerGrammar(state, topic.id, q.jp, right),
    retry: () => card({ topic, q }),
  };
}

Object.assign(actions, {
  grammarPractice: (id: string) => {
    const topic = TOPIC_BY_ID.get(id)!;
    const back = `grammar/${id}`;
    startRun(shuffle(topic.questions.map((q) => card({ topic, q }))), { label: 'Grammar', back, exits: [['Back to the lesson', back], ['All lessons', 'grammar']] });
  },
  grammarReview: () => startRun(drawGrammar(state, REVIEW_SIZE).map(card), { label: 'Grammar', back: 'grammar', exits: [['All lessons', 'grammar']] }),
} satisfies typeof actions);
