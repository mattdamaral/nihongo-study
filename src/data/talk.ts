// Conversation practice: question patterns whose words change every time.
// Each pattern lists every question it can make, with every reply that answers it and every reply
// that doesn't (and why). Wrong replies are correct Japanese that answers some other question.
// A test reads the finished sentences and checks all of them. Same markup as words.ts.

export type TalkTopic = 'me' | 'food' | 'shop' | 'travel' | 'hotel';
export const TALK_TOPICS: [TalkTopic, string][] = [
  ['me', 'About you'],
  ['food', 'Eating out'],
  ['shop', 'Shopping'],
  ['travel', 'Getting around'],
  ['hotel', 'Hotel'],
];

export interface Line {
  jp: string;
  en: string;
}
export interface WrongReply extends Line {
  /** Why it doesn't answer the question. May contain Japanese markup. */
  why: string;
  /** The sort of mistake, so one question can mix different ones. */
  kind: string;
}
export interface Exchange {
  q: Line;
  /** Word id of a product shown with the question. */
  picture?: string;
  right: Line[];
  wrong: WrongReply[];
}
export interface Pattern {
  id: string;
  /** Scene questions have no topic. */
  topic?: TalkTopic;
  all: () => Exchange[];
}

export type N = readonly [jp: string, en: string];
const join = (...parts: string[]) => parts.filter(Boolean).join(' ');
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const quote = (jp: string) => jp.replaceAll(' ', '');
export const line = (jp: string, en: string): Line => ({ jp, en: cap(en) });
export const bad = (kind: string, jp: string, en: string, why: string): WrongReply => ({ ...line(jp, en), kind, why });

// --- People and days ---

interface Subject {
  /** Empty when talking about you and me, which Japanese usually leaves out. */
  jp: string;
  asked: string;
  told: string;
}
const YOU: Subject = { jp: '', asked: 'you', told: 'I' };
const FRIEND: Subject = { jp: '友[とも]だち', asked: 'your friend', told: 'my friend' };
const TEACHER: Subject = { jp: '先生[せんせい]', asked: 'your teacher', told: 'my teacher' };
const TANAKA: Subject = { jp: '田中[たなか]さん', asked: 'Tanaka', told: 'Tanaka' };
const SUBJECTS = [YOU, FRIEND, TEACHER, TANAKA];
const wa = (s: Subject) => s.jp && `${s.jp} は`;
const notAbout = (s: Subject, other: Subject) => `The question is about ${s.asked}, but this is about ${other.asked}.`;

type Form = 'habit' | 'future' | 'past' | 'want';
interface Day {
  jp: string;
  en: string;
  form: Form;
  /** Clearly past or future, so the other tense can't be right. (今日 can be either.) */
  fixed?: boolean;
  week?: boolean;
}
const EVERY_DAY: Day = { jp: '毎日[まいにち]', en: 'every day', form: 'habit' };
const TODAY: Day = { jp: '今日[きょう]', en: 'today', form: 'future' };
const TOMORROW: Day = { jp: '明日[あした]', en: 'tomorrow', form: 'future', fixed: true };
const NEXT_WEEK: Day = { jp: '来週[らいしゅう]', en: 'next week', form: 'future', fixed: true, week: true };
const YESTERDAY: Day = { jp: '昨日[きのう]', en: 'yesterday', form: 'past', fixed: true };
const LAST_WEEK: Day = { jp: '先週[せんしゅう]', en: 'last week', form: 'past', fixed: true, week: true };
/** For questions with no day in them. */
const NO_DAY: Day = { jp: '', en: '', form: 'want' };
const DAILY = [EVERY_DAY, TODAY, TOMORROW, YESTERDAY];
const SOMETIMES = [TODAY, TOMORROW, NEXT_WEEK, YESTERDAY, LAST_WEEK];

// --- Verbs and what goes with them ---

type Dim = 'what' | 'where' | 'time' | 'day' | 'who' | 'how' | 'count';
const ASKS: Record<Dim, { jp: string; en: string; says: string }> = {
  what: { jp: '何[なに]', en: 'What', says: 'what' },
  where: { jp: 'どこ', en: 'Where', says: 'where' },
  time: { jp: '何時[なんじ]', en: 'What time', says: 'what time' },
  day: { jp: 'いつ', en: 'When', says: 'when' },
  who: { jp: '誰[だれ]', en: 'Who', says: 'who' },
  how: { jp: 'どうやって', en: 'How', says: 'how' },
  count: { jp: 'いくつ', en: 'How many', says: 'how many' },
};
/** Pairs where one can pass as an answer to the other, so they're never used as wrong replies. */
const TOO_CLOSE = new Set(['day time', 'time day', 'how who', 'who how']);

interface Slot {
  /** Particle after the word. */
  p: string;
  /** Words that fit, with the English including its preposition. {my} becomes my, your or their. */
  of: N[];
  /** Ends the English question, as in “Who … with?” */
  tail?: string;
}
interface Verb {
  id: string;
  topic: TalkTopic;
  /** Everything before ます. */
  stem: string;
  en: [base: string, s: string, past: string];
  days: Day[];
  slots: Partial<Record<Dim, Slot>>;
  /** Which of the slots get asked about. */
  ask: Dim[];
  /** Named in the question when something else is asked: いつ [京都に] 行きますか. */
  context?: Dim;
  /** “it” or “them” in English replies that leave the context out. */
  it?: string;
  /** Asked as yes/no questions with this slot filled in. */
  yesNo?: Dim;
  /** Also asked with たいです, “want to”. */
  want?: (Dim | 'yesNo')[];
  /** A verb that can't pass as an answer about this one. */
  other: string;
}

const clock = (list: string) =>
  list.split(' ').map((n): N => {
    const [jp, word] = HOURS[n]!;
    return [jp, `at ${word} o’clock`];
  });
const HOURS: Record<string, N> = {
  2: ['二時[にじ]', 'two'],
  3: ['三時[さんじ]', 'three'],
  4: ['四時[よじ]', 'four'],
  5: ['五時[ごじ]', 'five'],
  6: ['六時[ろくじ]', 'six'],
  7: ['七時[しちじ]', 'seven'],
  8: ['八時[はちじ]', 'eight'],
  9: ['九時[くじ]', 'nine'],
  10: ['十時[じゅうじ]', 'ten'],
  11: ['十一時[じゅういちじ]', 'eleven'],
  12: ['十二時[じゅうにじ]', 'twelve'],
};
const at = (hours: string): Slot => ({ p: 'に', of: clock(hours) });
const withWho: Slot = {
  p: 'と',
  tail: ' with',
  of: [
    ['友[とも]だち', 'with {my} friend'],
    ['家族[かぞく]', 'with {my} family'],
    ['先生[せんせい]', 'with {my} teacher'],
    ['田中[たなか]さん', 'with Tanaka'],
  ],
};

const FOODS: N[] = [
  ['ラーメン', 'ramen'],
  ['寿司[すし]', 'sushi'],
  ['カレー', 'curry'],
  ['うどん', 'udon'],
  ['そば', 'soba'],
  ['天[てん]ぷら', 'tempura'],
  ['焼[や]き鳥[とり]', 'yakitori'],
  ['刺身[さしみ]', 'sashimi'],
];
const DRINKS: N[] = [
  ['お茶[ちゃ]', 'tea'],
  ['コーヒー', 'coffee'],
  ['ジュース', 'juice'],
  ['牛乳[ぎゅうにゅう]', 'milk'],
  ['ビール', 'beer'],
];

const VERBS: Verb[] = [
  {
    id: 'eat', topic: 'food', stem: '食[た]べ', en: ['eat', 'eats', 'ate'], days: DAILY, other: 'drink',
    slots: {
      what: { p: 'を', of: FOODS },
      where: { p: 'で', of: [['レストラン', 'at a restaurant'], ['家[いえ]', 'at home'], ['ホテル', 'at the hotel'], ['公園[こうえん]', 'in the park']] },
      time: at('7 8 12'),
      who: withWho,
    },
    ask: ['what', 'where', 'time', 'who'], yesNo: 'what', want: ['what', 'where', 'yesNo'],
  },
  {
    id: 'drink', topic: 'food', stem: '飲[の]み', en: ['drink', 'drinks', 'drank'], days: DAILY, other: 'eat',
    slots: {
      what: { p: 'を', of: DRINKS },
      where: { p: 'で', of: [['レストラン', 'at a restaurant'], ['家[いえ]', 'at home'], ['ホテル', 'at the hotel']] },
      time: at('7 8 10'),
      who: withWho,
    },
    ask: ['what', 'where', 'who'], yesNo: 'what', want: ['what', 'yesNo'],
  },
  {
    id: 'buy', topic: 'shop', stem: '買[か]い', en: ['buy', 'buys', 'bought'], days: SOMETIMES, other: 'sleep', it: 'it',
    slots: {
      what: { p: 'を', of: [['切符[きっぷ]', 'a ticket'], ['傘[かさ]', 'an umbrella'], ['お弁当[べんとう]', 'a bento'], ['地図[ちず]', 'a map'], ['水[みず]', 'water']] },
      where: { p: 'で', of: [['コンビニ', 'at a convenience store'], ['駅[えき]', 'at the station'], ['空港[くうこう]', 'at the airport']] },
      time: at('9 10 3'),
      who: withWho,
      count: { p: '', of: [['二[ふた]つ', 'two'], ['三[みっ]つ', 'three'], ['四[よっ]つ', 'four'], ['五[いつ]つ', 'five']] },
    },
    ask: ['what', 'where'], context: 'what', yesNo: 'what', want: ['what', 'yesNo'],
  },
  {
    id: 'count', topic: 'shop', stem: '買[か]い', en: ['buy', 'buys', 'bought'], days: [TODAY, TOMORROW, YESTERDAY], other: 'sleep', it: 'them',
    slots: {
      what: { p: 'を', of: [['りんご', 'apples'], ['ケーキ', 'cakes'], ['お弁当[べんとう]', 'bentos'], ['お菓子[かし]', 'sweets']] },
      where: { p: 'で', of: [['コンビニ', 'at a convenience store'], ['スーパー', 'at a supermarket']] },
      time: at('9 10 3'),
      who: withWho,
      count: { p: '', of: [['二[ふた]つ', 'two'], ['三[みっ]つ', 'three'], ['四[よっ]つ', 'four'], ['五[いつ]つ', 'five']] },
    },
    ask: ['count'], context: 'what',
  },
  {
    id: 'pay', topic: 'shop', stem: '払[はら]い', en: ['pay', 'pays', 'paid'], days: [TODAY, TOMORROW, YESTERDAY], other: 'sleep',
    slots: {
      how: { p: 'で', of: [['カード', 'by card'], ['現金[げんきん]', 'in cash']] },
      where: { p: 'で', of: [['店[みせ]', 'at the shop'], ['ホテル', 'at the hotel'], ['駅[えき]', 'at the station']] },
      time: at('9 10 3'),
    },
    ask: ['how', 'where'],
  },
  {
    id: 'go', topic: 'travel', stem: '行[い]き', en: ['go', 'goes', 'went'], days: SOMETIMES, other: 'drink',
    slots: {
      where: { p: 'に', of: [['京都[きょうと]', 'to Kyoto'], ['東京[とうきょう]', 'to Tokyo'], ['空港[くうこう]', 'to the airport'], ['お寺[てら]', 'to the temple'], ['公園[こうえん]', 'to the park']] },
      how: { p: 'で', of: [['電車[でんしゃ]', 'by train'], ['バス', 'by bus'], ['タクシー', 'by taxi']] },
      time: at('8 9 10'),
      who: withWho,
      day: { p: '', of: [] },
    },
    ask: ['where', 'how', 'time', 'who', 'day'], context: 'where', yesNo: 'where', want: ['where', 'yesNo'],
  },
  {
    id: 'ride', topic: 'travel', stem: '乗[の]り', en: ['ride', 'rides', 'rode'], days: [TODAY, TOMORROW, YESTERDAY], other: 'drink', it: 'it',
    slots: {
      what: { p: 'に', of: [['電車[でんしゃ]', 'the train'], ['バス', 'the bus'], ['新幹線[しんかんせん]', 'the bullet train'], ['地下鉄[ちかてつ]', 'the subway']] },
      where: { p: 'で', of: [['東京[とうきょう]', 'in Tokyo'], ['京都[きょうと]', 'in Kyoto']] },
      time: at('8 9 10'),
      who: withWho,
    },
    ask: ['what', 'time'], context: 'what',
  },
  {
    id: 'stay', topic: 'hotel', stem: '泊[と]まり', en: ['stay', 'stays', 'stayed'], days: SOMETIMES, other: 'drink',
    slots: {
      where: { p: 'に', of: [['ホテル', 'at a hotel'], ['旅館[りょかん]', 'at a ryokan'], ['田中[たなか]さん の 家[いえ]', 'at Tanaka’s house']] },
      who: withWho,
      day: { p: '', of: [] },
    },
    ask: ['where', 'who', 'day'], context: 'where', yesNo: 'where', want: ['where'],
  },
  {
    id: 'watch', topic: 'me', stem: '見[み]', en: ['watch', 'watches', 'watched'], days: DAILY, other: 'drink', it: 'it',
    slots: {
      what: { p: 'を', of: [['映画[えいが]', 'a movie'], ['テレビ', 'TV']] },
      where: { p: 'で', of: [['家[いえ]', 'at home'], ['ホテル', 'at the hotel'], ['学校[がっこう]', 'at school']] },
      time: at('7 8 9'),
      who: withWho,
    },
    ask: ['what', 'where', 'who'], context: 'what', yesNo: 'what',
  },
  {
    id: 'study', topic: 'me', stem: '勉強[べんきょう]し', en: ['study', 'studies', 'studied'], days: DAILY, other: 'drink',
    slots: {
      what: { p: 'を', of: [['日本語[にほんご]', 'Japanese'], ['英語[えいご]', 'English'], ['漢字[かんじ]', 'kanji']] },
      where: { p: 'で', of: [['家[いえ]', 'at home'], ['学校[がっこう]', 'at school'], ['公園[こうえん]', 'in the park']] },
      time: at('7 8 9'),
      who: withWho,
    },
    ask: ['what', 'where', 'time'], context: 'what', yesNo: 'what',
  },
  {
    id: 'meet', topic: 'me', stem: '会[あ]い', en: ['meet', 'meets', 'met'], days: [TODAY, TOMORROW, YESTERDAY], other: 'drink', it: 'them',
    slots: {
      who: { p: 'に', of: [['友[とも]だち', '{my} friend'], ['先生[せんせい]', '{my} teacher'], ['田中[たなか]さん', 'Tanaka'], ['家族[かぞく]', '{my} family']] },
      where: { p: 'で', of: [['駅[えき]', 'at the station'], ['公園[こうえん]', 'in the park'], ['空港[くうこう]', 'at the airport'], ['レストラン', 'at a restaurant']] },
      time: at('9 10 3'),
    },
    ask: ['who', 'where', 'time'], context: 'who',
  },
  {
    id: 'wake', topic: 'me', stem: '起[お]き', en: ['wake up', 'wakes up', 'woke up'], days: DAILY, other: 'sleep',
    slots: { time: at('6 7 8') }, ask: ['time'],
  },
  {
    id: 'sleep', topic: 'me', stem: '寝[ね]', en: ['go to sleep', 'goes to sleep', 'went to sleep'], days: DAILY, other: 'wake',
    slots: { time: at('9 10 11') }, ask: ['time'],
  },
];
const VERB_BY_ID = new Map(VERBS.map((v) => [v.id, v]));

// --- Sentences about a verb ---

const ENDING: Record<Form, [yes: string, no: string]> = {
  habit: ['ます', 'ません'],
  future: ['ます', 'ません'],
  past: ['ました', 'ませんでした'],
  want: ['たいです', 'たくないです'],
};
const verbJp = (v: Verb, form: Form, no = false) => v.stem + ENDING[form][no ? 1 : 0];

/** “I will eat”, “my teacher doesn’t eat”… */
function told(v: Verb, who: string, third: boolean, form: Form, no = false): string {
  const [base, s, past] = v.en;
  if (form === 'future') return `${who} ${no ? 'won’t' : 'will'} ${base}`;
  if (form === 'past') return no ? `${who} didn’t ${base}` : `${who} ${past}`;
  if (no) return `${who} ${third ? 'doesn’t' : 'don’t'} ${form === 'want' ? 'want to ' : ''}${base}`;
  return form === 'want' ? `${who} want to ${base}` : `${who} ${third ? s : base}`;
}

function asked(v: Verb, s: Subject, day: Day, rest: { start?: string; context?: string; tail?: string }): string {
  const aux = { habit: s.jp ? 'does' : 'do', future: 'will', past: 'did', want: 'do' }[day.form];
  const verb = `${day.form === 'want' ? 'want to ' : ''}${v.en[0]}`;
  return cap(`${join(rest.start ?? '', aux, s.asked, verb, rest.context ?? '')}${rest.tail ?? ''}${day.en && ` ${day.en}`}?`);
}

const mine = (en: string, s: Subject, asking = false) => en.replace('{my}', s.jp ? 'their' : asking ? 'your' : 'my');
/** Words for a slot, leaving out the person the sentence is already about. */
const fitting = (slot: Slot, s: Subject) => slot.of.filter(([jp]) => !s.jp || !jp.includes(s.jp));

/** A reply that fills in one slot: 駅で 食べます. */
function reply(v: Verb, s: Subject, form: Form, dim: Dim, [jp, en]: N): Line {
  const it = v.it && dim !== 'what' && dim !== 'count' && dim !== v.context ? ` ${v.it}` : '';
  const p = dim === 'day' ? '' : v.slots[dim]!.p;
  return line(join(wa(s), jp, p, verbJp(v, form)), `${told(v, s.told, !!s.jp, form)}${it} ${mine(en, s)}.`);
}

const DAY_REPLIES: Partial<Record<Form, N[]>> = {
  future: [TODAY, TOMORROW, NEXT_WEEK].map((d): N => [d.jp, d.en]),
  past: [YESTERDAY, LAST_WEEK].map((d): N => [d.jp, d.en]),
};
const answersFor = (v: Verb, dim: Dim, s: Subject, form: Form) =>
  dim === 'day' ? DAY_REPLIES[form]! : fitting(v.slots[dim]!, s);

const TENSE: Partial<Record<Form, string>> = { future: 'the future', past: 'the past' };
const wrongTense = (form: Form, other: Form) => `The question is about ${TENSE[form]}, but this is about ${TENSE[other]}.`;
const otherTense = (form: Form): Form => (form === 'past' ? 'future' : 'past');

/** Questions that ask for one slot: 明日 どこで 食べますか. */
function openQuestions(v: Verb, dim: Dim, want: boolean): Exchange[] {
  const days = want ? [NO_DAY] : dim === 'day' ? [{ ...NO_DAY, form: 'future' as Form }, { ...NO_DAY, form: 'past' as Form }] : v.days.filter((d) => !(d.week && dim === 'time'));
  const out: Exchange[] = [];
  for (const s of want ? [YOU] : SUBJECTS) {
    for (const day of days) {
      const { form } = day;
      const contexts = v.context && v.context !== dim ? fitting(v.slots[v.context]!, s) : [null];
      for (const context of contexts) {
        const p = dim === 'day' || dim === 'how' || dim === 'count' ? '' : v.slots[dim]!.p;
        const ask = join(ASKS[dim].jp, p);
        const given = context ? `${context[0]} ${v.slots[v.context!]!.p}` : '';
        // いくつ goes after the thing being counted; the other question words come first.
        const middle = dim === 'count' ? join(given, ask) : join(ask, given);
        const named = context ? mine(context[1], s, true) : '';
        const q = line(
          join(wa(s), day.jp, middle, verbJp(v, form), 'か'),
          dim === 'count'
            ? asked(v, s, day, { start: `How many ${named}` })
            : asked(v, s, day, { start: ASKS[dim].en, context: named, tail: v.slots[dim]?.tail }),
        );
        const right = answersFor(v, dim, s, form).map((n) => reply(v, s, form, dim, n));
        const wrong: WrongReply[] = [];
        for (const d of Object.keys(v.slots) as Dim[]) {
          if (d === dim || d === 'day' || TOO_CLOSE.has(`${dim} ${d}`)) continue;
          for (const n of d === v.context && context ? [context] : fitting(v.slots[d]!, s)) {
            const r = reply(v, s, form, d, n);
            wrong.push(bad(d, r.jp, r.en, `${quote(ask)} asks “${ASKS[dim].says}”, but this says “${ASKS[d].says}”.`));
          }
        }
        const yes = `${told(v, s.jp ? 'they' : 'I', false, form)}${v.it ? ` ${v.it}` : ''}.`;
        wrong.push(bad('yes', join('はい、', verbJp(v, form)), `yes, ${yes}`, `はい answers a yes/no question. ${quote(ask)} asks “${ASKS[dim].says}”.`));
        for (const other of want ? [] : SUBJECTS) {
          if (other === s) continue;
          // A bare reply to a question about someone else would be understood as being about them.
          if (!other.jp) continue;
          for (const n of answersFor(v, dim, other, form)) {
            const r = reply(v, other, form, dim, n);
            wrong.push(bad('subject', r.jp, r.en, notAbout(s, other)));
          }
        }
        if (day.fixed || dim === 'day') {
          const tense = otherTense(form);
          for (const n of answersFor(v, dim, s, tense)) {
            const r = reply(v, s, tense, dim, n);
            wrong.push(bad('tense', r.jp, r.en, wrongTense(form, tense)));
          }
        }
        if (v.id === 'wake' || v.id === 'sleep') {
          const o = VERB_BY_ID.get(v.other)!;
          for (const n of answersFor(v, dim, s, form)) {
            const r = reply(o, s, form, dim, n);
            wrong.push(bad('verb', r.jp, r.en, `The question uses ${v.stem}ます (${v.en[0]}), but this uses ${o.stem}ます (${o.en[0]}).`));
          }
        }
        out.push({ q, right, wrong });
      }
    }
  }
  return out;
}

/** はい with a “not”, or いいえ with a plain yes. */
export const CLASH_YES = 'はい agrees, so “not” can’t follow it.';
export const CLASH_NO = 'いいえ disagrees, so it needs a “not” form after it.';

/** Questions answered with yes or no: 明日 寿司を 食べますか. */
function yesNoQuestions(v: Verb, dim: Dim, want: boolean): Exchange[] {
  const out: Exchange[] = [];
  const o = VERB_BY_ID.get(v.other)!;
  for (const s of want ? [YOU] : SUBJECTS) {
    for (const day of want ? [NO_DAY] : v.days) {
      for (const [jp, en] of fitting(v.slots[dim]!, s)) {
        const { form } = day;
        const who = s.jp ? 'they' : 'I';
        const say = (verb: Verb, yes: boolean, no: boolean, f = form): [string, string] => [
          join(yes ? 'はい、' : 'いいえ、', verbJp(verb, f, no)),
          `${yes ? 'yes' : 'no'}, ${told(verb, who, false, f, no)}${verb === v && v.it ? ` ${v.it}` : ''}.`,
        ];
        const differs = `The question uses ${v.stem}ます (${v.en[0]}), but this uses ${o.stem}ます (${o.en[0]}).`;
        const tense = otherTense(form);
        out.push({
          q: line(join(wa(s), day.jp, jp, v.slots[dim]!.p, verbJp(v, form), 'か'), asked(v, s, day, { context: mine(en, s, true) })),
          right: [line(...say(v, true, false)), line(...say(v, false, true))],
          wrong: [
            bad('clash', ...say(v, true, true), CLASH_YES),
            bad('clash', ...say(v, false, false), CLASH_NO),
            bad('verb', ...say(o, true, false), differs),
            bad('verb', ...say(o, false, true), differs),
            ...(day.fixed
              ? [bad('tense', ...say(v, true, false, tense), wrongTense(form, tense)), bad('tense', ...say(v, false, true, tense), wrongTense(form, tense))]
              : []),
          ],
        });
      }
    }
  }
  return out;
}

const VERB_PATTERNS: Pattern[] = VERBS.flatMap((v) => [
  ...v.ask.map((dim): Pattern => ({ id: `${v.id}-${dim}`, topic: v.topic, all: () => openQuestions(v, dim, false) })),
  ...(v.yesNo ? [{ id: `${v.id}-yesno`, topic: v.topic, all: () => yesNoQuestions(v, v.yesNo!, false) }] : []),
  ...(v.want ?? []).map(
    (w): Pattern => ({ id: `${v.id}-want-${w}`, topic: v.topic, all: () => (w === 'yesNo' ? yesNoQuestions(v, v.yesNo!, true) : openQuestions(v, w, true)) }),
  ),
]);

// --- Questions with です ---

/** Short replies that only answer one sort of question. */
type Kind = 'thing' | 'person' | 'place' | 'clock' | 'price' | 'count' | 'people' | 'quality';
const SAYS: Record<Kind, string> = {
  thing: 'what something is',
  person: 'who someone is',
  place: 'where something is',
  clock: 'what time it is',
  price: 'how much it costs',
  count: 'how many things there are',
  people: 'how many people there are',
  quality: 'what something is like',
};
export const SHORT: Record<Kind, N[]> = {
  thing: [...FOODS, ...DRINKS].map(([jp, en]): N => [jp, `it’s ${en}`]),
  person: [['友[とも]だち', 'it’s my friend'], ['先生[せんせい]', 'it’s my teacher'], ['田中[たなか]さん', 'it’s Tanaka']],
  place: [['駅[えき] の 近[ちか]く', 'it’s near the station'], ['ホテル の 近[ちか]く', 'it’s near the hotel'], ['公園[こうえん] の 近[ちか]く', 'it’s near the park'], ['あそこ', 'it’s over there']],
  clock: ['2', '3', '4', '5'].map((h): N => [HOURS[h]![0], `it’s ${HOURS[h]![1]} o’clock`]),
  price: [['二百円[にひゃくえん]', 'it’s 200 yen'], ['三百円[さんびゃくえん]', 'it’s 300 yen'], ['四百円[よんひゃくえん]', 'it’s 400 yen'], ['五百円[ごひゃくえん]', 'it’s 500 yen']],
  count: [['二[ふた]つ', 'two (things)'], ['三[みっ]つ', 'three (things)'], ['四[よっ]つ', 'four (things)'], ['五[いつ]つ', 'five (things)']],
  people: [['二人[ふたり]', 'two people'], ['三人[さんにん]', 'three people'], ['四人[よにん]', 'four people'], ['五人[ごにん]', 'five people']],
  quality: [['新[あたら]しい', 'it’s new'], ['有名[ゆうめい]', 'it’s famous'], ['きれい', 'it’s beautiful']],
};
const desu = ([jp, en]: N): [string, string] => [`${jp} です`, `${en}.`];
export const right = (n: N) => line(...desu(n));
/** Replies of other kinds, for a question that `asks` something else. */
export const unrelated = (asks: string, kinds: Kind[], skip = '') =>
  kinds.flatMap((k) => SHORT[k].filter(([jp]) => !skip || !jp.includes(skip)).map((n) => bad(k, ...desu(n), `${asks}, but this says ${SAYS[k]}.`)));
export const yesTo = (asks: string, n: N) => bad('yes', join('はい、', desu(n)[0]), `yes, ${desu(n)[1]}`, `はい answers a yes/no question. ${asks}.`);

const only = (id: string, topic: TalkTopic, all: () => Exchange[]): Pattern => ({ id, topic, all });

/** これは 豚肉ですか: yes it is, no it isn't, or no, it's something else. */
const isIt = (id: string, topic: TalkTopic, about: [jp: string, asked: string, told: string][], nouns: N[]) =>
  only(id, topic, () =>
    about.flatMap(([a, askEn, tell]) =>
      nouns.map(([jp, en]) => {
        const others = nouns.filter(([x]) => x !== jp);
        return {
          q: line(`${a} は ${jp} です か`, `${askEn} ${en}?`),
          right: [
            line(`はい、 ${jp} です`, `yes, ${tell} ${en}.`),
            line(`いいえ、 ${jp} じゃないです`, `no, ${tell} not ${en}.`),
            ...others.map(([x, xEn]) => line(`いいえ、 ${x} です`, `no, ${tell} ${xEn}.`)),
          ],
          wrong: [
            bad('clash', `はい、 ${jp} じゃないです`, `yes, ${tell} not ${en}.`, CLASH_YES),
            bad('clash', `いいえ、 ${jp} です`, `no, ${tell} ${en}.`, `いいえ disagrees, but ${jp}です says the same as the question.`),
            ...others.map(([x, xEn]) => bad('other', `はい、 ${x} です`, `yes, ${tell} ${xEn}.`, `はい agrees, but the question was about ${jp}, not ${x}.`)),
          ],
        };
      }),
    ),
  );

/** [word before い, meaning, opposite before い, opposite's meaning] */
type Pair = [string, string, string, string];
const PRICEY: Pair = ['高[たか]', 'expensive', '安[やす]', 'cheap'];
const NEW: Pair = ['新[あたら]し', 'new', '古[ふる]', 'old'];
const BIG: Pair = ['大[おお]き', 'big', '小[ちい]さ', 'small'];
const NEAR: Pair = ['近[ちか]', 'near', '遠[とお]', 'far'];

/** このホテルは 高いですか: yes, no, or no, the opposite. */
const isLike = (id: string, topic: TalkTopic, about: N[], pairs: Pair[]) =>
  only(id, topic, () =>
    about.flatMap(([a, aEn]) =>
      pairs.flatMap(([x, xEn, y, yEn]) => [[x, xEn, y, yEn], [y, yEn, x, xEn]] as Pair[]).map(([x, xEn, y, yEn]) => ({
        q: line(`${a} は ${x}い です か`, `is ${aEn} ${xEn}?`),
        right: [
          line(`はい、 ${x}い です`, `yes, it’s ${xEn}.`),
          line(`いいえ、 ${x}くないです`, `no, it’s not ${xEn}.`),
          line(`いいえ、 ${y}い です`, `no, it’s ${yEn}.`),
        ],
        wrong: [
          bad('clash', `はい、 ${x}くないです`, `yes, it’s not ${xEn}.`, CLASH_YES),
          bad('clash', `いいえ、 ${x}い です`, `no, it’s ${xEn}.`, `いいえ disagrees, but ${x}いです says the same as the question.`),
          bad('other', `はい、 ${y}い です`, `yes, it’s ${yEn}.`, `はい agrees, but ${y}い is the opposite of ${x}い.`),
        ],
      })),
    ),
  );

/** この近くに 銀行が ありますか, 駅に 先生が いますか. */
const isThere = (id: string, topic: TalkTopic, questions: () => Line[], verb: 'あり' | 'い') =>
  only(id, topic, () => {
    const people = verb === 'い';
    const other = people ? 'あり' : 'い';
    const why = people ? 'People use います. あります is for things and places.' : 'Things and places use あります. います is for people and animals.';
    const yes = people ? 'yes, they are.' : 'yes, there is.';
    const no = people ? 'no, they aren’t.' : 'no, there isn’t.';
    return questions().map((q) => ({
      q,
      right: [line(`はい、 ${verb}ます`, yes), line(`いいえ、 ${verb}ません`, no)],
      wrong: [
        bad('clash', `はい、 ${verb}ません`, people ? 'yes, they aren’t.' : 'yes, there isn’t.', CLASH_YES),
        bad('clash', `いいえ、 ${verb}ます`, people ? 'no, they are.' : 'no, there is.', CLASH_NO),
        bad('verb', `はい、 ${other}ます`, people ? 'yes, there is (a thing).' : 'yes, there is (a person).', why),
        bad('verb', `いいえ、 ${other}ません`, people ? 'no, there isn’t (a thing).' : 'no, there isn’t (a person).', why),
      ],
    }));
  });

/** 銀行は 何時からですか / までですか. */
const hours = (id: string, topic: TalkTopic, about: [jp: string, en: string][], from: boolean, times: string[]) =>
  only(id, topic, () => {
    const [p, en, o, oEn] = from ? ['から', 'from', 'まで', 'until'] : ['まで', 'until', 'から', 'from'];
    const asks = `何時[なんじ]${p} asks “${en} what time”`;
    return about.map(([jp, what]) => ({
      q: line(`${jp} は 何時[なんじ] ${p} です か`, `${en} what time is ${what}?`),
      right: times.map((h) => line(`${HOURS[h]![0]} ${p} です`, `${en} ${HOURS[h]![1]} o’clock.`)),
      wrong: [
        ...times.map((h) => bad('other', `${HOURS[h]![0]} ${o} です`, `${oEn} ${HOURS[h]![1]} o’clock.`, `${asks}, but ${o} means “${oEn}”.`)),
        ...unrelated(asks, ['price', 'people', 'place']),
      ],
    }));
  });

const NOUN_PATTERNS: Pattern[] = [
  only('favorite-food', 'food', () => favorites('食[た]べ物[もの]', 'food', FOODS, DRINKS, '食[た]べ', 'eat')),
  only('favorite-drink', 'food', () => favorites('飲[の]み物[もの]', 'drink', DRINKS, FOODS, '飲[の]み', 'drink')),

  // About you
  only('like', 'me', () =>
    ([...FOODS, ...DRINKS, ['京都[きょうと]', 'Kyoto'], ['日本[にほん]', 'Japan'], ['映画[えいが]', 'movies'], ['音楽[おんがく]', 'music']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} が 好[す]き です か`, `do you like ${en}?`),
      right: [line('はい、 好[す]き です', 'yes, I do.'), line('いいえ、 好[す]き じゃないです', 'no, I don’t like it.')],
      wrong: [
        bad('clash', 'はい、 好[す]き じゃないです', 'yes, I don’t like it.', CLASH_YES),
        bad('clash', 'いいえ、 好[す]き です', 'no, I like it.', 'いいえ disagrees, but 好[す]きです says the same as the question.'),
        bad('other', 'はい、 嫌[きら]い です', 'yes, I dislike it.', 'はい agrees, but 嫌[きら]い is the opposite of 好[す]き.'),
        bad('verb', 'はい、 います', 'yes, there is (a person).', 'います says a person is there. 好[す]き asks what you like.'),
      ],
    })),
  ),
  only('who-is', 'me', () =>
    ([['あの 人[ひと]', 'that person'], ['この 人[ひと]', 'this person'], ['あの 男[おとこ]の人[ひと]', 'that man'], ['あの 女[おんな]の人[ひと]', 'that woman']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} は 誰[だれ] です か`, `who is ${en}?`),
      right: SHORT.person.map(right),
      wrong: [...unrelated('誰[だれ] asks “who”', ['thing', 'place', 'clock']), ...SHORT.person.map((n) => yesTo('誰[だれ] asks “who”', n))],
    })),
  ),
  only('whose', 'me', () =>
    ([['傘[かさ]', 'umbrella'], ['荷物[にもつ]', 'luggage'], ['切符[きっぷ]', 'ticket'], ['お弁当[べんとう]', 'bento'], ['カード', 'card']] as N[]).map(([jp, en]) => ({
      q: line(`これ は 誰[だれ] の ${jp} です か`, `whose ${en} is this?`),
      right: [line('私[わたし] の です', 'it’s mine.'), line('友[とも]だち の です', 'it’s my friend’s.'), line('先生[せんせい] の です', 'it’s my teacher’s.'), line('田中[たなか]さん の です', 'it’s Tanaka’s.')],
      wrong: [
        ...SHORT.person.map((n) => bad('person', ...desu(n), '誰[だれ]の asks “whose”. Without の, this says who it is.')),
        bad('thing', `${jp} です`, `it’s ${/^[aeiou]/.test(en) ? 'an ' : en === 'luggage' ? '' : 'a '}${en}.`, '誰[だれ]の asks “whose”, but this says what it is.'),
        ...unrelated('誰[だれ]の asks “whose”', ['place', 'price']),
      ],
    })),
  ),
  only('from', 'me', () =>
    SUBJECTS.map((s) => {
      const lands: N[] = [['ブラジル', 'Brazil'], ['アメリカ', 'the United States'], ['カナダ', 'Canada'], ['イギリス', 'the UK'], ['東京[とうきょう]', 'Tokyo']];
      const asks = 'どこから asks “from where”';
      const came = (jp: string, en: string): [string, string] => [join(wa(s), jp, '来[き]ました'), `${s.told} came ${en}.`];
      return {
        q: line(join(wa(s), 'どこ から 来[き]ました か'), `where did ${s.asked} come from?`),
        right: lands.map(([jp, en]) => line(...came(`${jp} から`, `from ${en}`))),
        wrong: [
          ...([['バス', 'by bus'], ['電車[でんしゃ]', 'by train']] as N[]).map(([jp, en]) => bad('how', ...came(`${jp} で`, en), `${asks}, but this says “how”.`)),
          bad('day', ...came(YESTERDAY.jp, YESTERDAY.en), `${asks}, but this says “when”.`),
          ...fitting(withWho, s).map(([jp, en]) => bad('who', ...came(`${jp} と`, mine(en, s)), `${asks}, but this says “who with”.`)),
          ...SUBJECTS.filter((o) => o !== s && o.jp).map((o) => bad('subject', `${o.jp} は 東京[とうきょう] から 来[き]ました`, `${o.told} came from Tokyo.`, notAbout(s, o))),
          bad('yes', 'はい、 来[き]ました', `yes, ${s.jp ? 'they' : 'I'} came.`, `はい answers a yes/no question. ${asks}.`),
        ],
      };
    }),
  ),
  only('job', 'me', () =>
    [YOU, FRIEND, TANAKA].map((s) => {
      const jobs: N[] = [['先生[せんせい]', 'a teacher'], ['駅員[えきいん]', 'a station worker'], ['会社員[かいしゃいん]', 'an office worker'], ['医者[いしゃ]', 'a doctor']];
      const asks = '仕事[しごと] asks about a job';
      const am = (en: string): string => `${s.jp ? 'they’re' : 'I’m'} ${en}`;
      return {
        q: line(join(s.jp && `${s.jp} の`, 'お仕事[しごと] は 何[なん] です か'), `what is ${s.jp ? (s === TANAKA ? 'Tanaka’s' : 'your friend’s') : 'your'} job?`),
        right: jobs.map(([jp, en]) => right([jp, am(en)])),
        wrong: [...unrelated(asks, ['thing', 'place', 'clock', 'price']), ...jobs.map(([jp, en]) => yesTo('何[なん] asks “what”', [jp, am(en)]))],
      };
    }),
  ),
  isIt('is-person', 'me', [['田中[たなか]さん', 'is Tanaka', 'they’re'], ['あの 人[ひと]', 'is that person', 'they’re']], [['学生[がくせい]', 'a student'], ['先生[せんせい]', 'a teacher'], ['駅員[えきいん]', 'a station worker'], ['医者[いしゃ]', 'a doctor']]),
  isThere('person-there', 'me', () => {
    const places: N[] = [['駅[えき]', 'at the station'], ['学校[がっこう]', 'at school'], ['公園[こうえん]', 'in the park'], ['ホテル', 'at the hotel']];
    return [FRIEND, TEACHER, TANAKA].flatMap((s) => places.map(([jp, en]) => line(`${jp} に ${s.jp} が います か`, `is ${s.asked} ${en}?`)));
  }, 'い'),

  // Eating out
  only('party', 'food', () =>
    ([['何名様[なんめいさま]', 'how many in your party?'], ['何人[なんにん]', 'how many people?']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} です か`, en),
      right: SHORT.people.map(right),
      wrong: unrelated(`${jp} asks “how many people”`, ['count', 'clock', 'price', 'place']),
    })),
  ),
  only('what-is', 'food', () =>
    ([['これ', 'this'], ['それ', 'that'], ['あれ', 'that over there']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} は 何[なん] です か`, `what is ${en}?`),
      right: SHORT.thing.map(right),
      wrong: [...unrelated('何[なん] asks “what”', ['person', 'place', 'clock', 'price', 'people']), ...SHORT.thing.map((n) => yesTo('何[なん] asks “what”', n))],
    })),
  ),
  isIt('is-meat', 'food', [['これ', 'is this', 'it’s'], ['それ', 'is that', 'it’s']], [['豚肉[ぶたにく]', 'pork'], ['牛肉[ぎゅうにく]', 'beef'], ['鶏肉[とりにく]', 'chicken'], ['魚[さかな]', 'fish'], ['豆腐[とうふ]', 'tofu']]),
  only('how-food', 'food', () =>
    FOODS.map(([jp, en]) => how(`この ${jp}`, `this ${en}`, [['おいしい', 'it’s delicious'], ['とても おいしい', 'it’s very good'], ...(jp === 'カレー' || jp === 'ラーメン' ? [['辛[から]い', 'it’s spicy'] as N] : [])])),
  ),

  // Shopping
  only('price', 'shop', () =>
    ([['この 傘[かさ]', 'this umbrella'], ['この 地図[ちず]', 'this map'], ['この お菓子[かし]', 'this snack'], ['りんご', 'an apple'], ['水[みず]', 'the water'], ['お弁当[べんとう]', 'the bento'], ['コーヒー', 'the coffee'], ['これ', 'this']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} は いくら です か`, `how much is ${en}?`),
      right: SHORT.price.map(right),
      wrong: unrelated('いくら asks “how much”', ['count', 'clock', 'people', 'place']),
    })),
  ),
  isLike('goods-like', 'shop', [['この 傘[かさ]', 'this umbrella'], ['この 店[みせ]', 'this shop'], ['その カード', 'that card']], [PRICEY, NEW]),
  hours('shop-from', 'shop', [['銀行[ぎんこう]', 'the bank open'], ['スーパー', 'the supermarket open'], ['この 店[みせ]', 'this shop open'], ['レストラン', 'the restaurant open']], true, ['8', '9', '10']),
  hours('shop-until', 'shop', [['銀行[ぎんこう]', 'the bank open'], ['スーパー', 'the supermarket open'], ['この 店[みせ]', 'this shop open'], ['レストラン', 'the restaurant open']], false, ['5', '6', '7', '8']),

  // Getting around
  only('time-now', 'travel', () => [
    {
      q: line('今[いま] 何時[なんじ] です か', 'what time is it now?'),
      right: SHORT.clock.map(right),
      wrong: unrelated('何時[なんじ] asks “what time”', ['count', 'people', 'price', 'place']),
    },
  ]),
  only('where-is', 'travel', () =>
    ([['駅[えき]', 'the station'], ['トイレ', 'the restroom'], ['銀行[ぎんこう]', 'the bank'], ['コンビニ', 'the convenience store'], ['ホテル', 'the hotel'], ['病院[びょういん]', 'the hospital'], ['お寺[てら]', 'the temple']] as N[]).map(([jp, en]) => ({
      q: line(`${jp} は どこ です か`, `where is ${en}?`),
      right: SHORT.place.filter(([x]) => !x.startsWith(jp)).map(right),
      wrong: [...unrelated('どこ asks “where”', ['clock', 'price', 'quality', 'person']), yesTo('どこ asks “where”', [jp, `it’s ${en}`])],
    })),
  ),
  isThere('nearby', 'travel', () =>
    ([['駅[えき]', 'a station'], ['コンビニ', 'a convenience store'], ['銀行[ぎんこう]', 'a bank'], ['トイレ', 'a restroom'], ['レストラン', 'a restaurant'], ['スーパー', 'a supermarket'], ['病院[びょういん]', 'a hospital']] as N[]).map(([jp, en]) =>
      line(`この 近[ちか]く に ${jp} が あります か`, `is there ${en} near here?`),
    ), 'あり'),
  isLike('distance', 'travel', [['駅[えき]', 'the station'], ['ホテル', 'the hotel'], ['空港[くうこう]', 'the airport'], ['お寺[てら]', 'the temple']], [NEAR]),

  // Hotel
  only('how-room', 'hotel', () => {
    const likes: N[] = [['きれい', 'it’s clean'], ['静[しず]か', 'it’s quiet'], ['大[おお]きい', 'it’s big'], ['小[ちい]さい', 'it’s small'], ['寒[さむ]い', 'it’s cold']];
    return [how('部屋[へや]', 'the room', likes), how('ホテル', 'the hotel', likes), how('旅館[りょかん]', 'the ryokan', likes)];
  }),
  isLike('hotel-like', 'hotel', [['この ホテル', 'this hotel'], ['この 旅館[りょかん]', 'this ryokan'], ['部屋[へや]', 'the room']], [PRICEY, NEW, BIG]),
  hours('breakfast-from', 'hotel', [['朝[あさ]ご飯[はん]', 'breakfast']], true, ['6', '7', '8']),
  hours('breakfast-until', 'hotel', [['朝[あさ]ご飯[はん]', 'breakfast']], false, ['9', '10', '11']),
  isThere('hotel-has', 'hotel', () =>
    ([['お風呂[ふろ]', 'a bath'], ['レストラン', 'a restaurant'], ['テレビ', 'a TV'], ['地図[ちず]', 'a map']] as N[]).map(([jp, en]) => line(`ホテル に ${jp} が あります か`, `is there ${en} in the hotel?`)), 'あり'),
];

function how(jp: string, en: string, likes: N[]): Exchange {
  const asks = 'どう asks “how is it”';
  return {
    q: line(`${jp} は どう です か`, `how is ${en}?`),
    right: likes.map(right),
    wrong: [...unrelated(asks, ['clock', 'person', 'people', 'place'], jp.replace(/^この /, '')), yesTo(asks, [jp.replace(/^この /, ''), `it’s ${en.replace(/^this /, '')}`])],
  };
}

function favorites(thing: string, en: string, good: N[], other: N[], stem: string, verb: string): Exchange[] {
  const asks = `好[す]きな${thing} asks for a ${en} you like`;
  const likes = (s: Subject, [jp, x]: N, word = '好[す]き', say = 'like'): [string, string] => [
    join(wa(s), jp, `が ${word} です`),
    `${s.told} ${say}${s.jp ? 's' : ''} ${x}.`,
  ];
  return SUBJECTS.map((s) => {
    const their = s.jp ? asks.replace('you like', `${s.asked} likes`) : asks;
    return {
      q: line(join(s.jp && `${s.jp} の`, `好[す]き な ${thing} は 何[なん] です か`), `what is ${s.jp ? `${s.asked}’s` : 'your'} favorite ${en}?`),
      right: [...good.map((n) => line(...likes(s, n))), ...good.map(([jp, x]) => right([jp, `it’s ${x}`]))],
      wrong: [
        ...other.map((n) => bad('category', ...likes(s, n), `${their}, but ${n[0]} isn’t a ${en}.`)),
        ...good.map((n) => bad('opposite', ...likes(s, n, '嫌[きら]い', 'dislike'), `${their}, but 嫌[きら]い means “dislike”.`)),
        bad('where', join(wa(s), `レストラン で ${stem}ます`), `${s.told} ${verb}${s.jp ? 's' : ''} at a restaurant.`, `${their}, but this says “where”.`),
        ...clock('7 8').map(([jp, x]) => bad('time', join(wa(s), `${jp} に ${stem}ます`), `${s.told} ${verb}${s.jp ? 's' : ''} ${x}.`, `${their}, but this says “what time”.`)),
        ...SUBJECTS.filter((o) => o !== s && o.jp).flatMap((o) => good.map((n) => bad('subject', ...likes(o, n), notAbout(s, o)))),
        bad('yes', 'はい、 好[す]き です', `yes, ${s.jp ? 'they' : 'I'} like it.`, 'はい answers a yes/no question. 何[なん] asks “what”.'),
      ],
    };
  });
}

export const PATTERNS: Pattern[] = [...VERB_PATTERNS, ...NOUN_PATTERNS];
export const PATTERN_IDS = new Set(PATTERNS.map((p) => p.id));
