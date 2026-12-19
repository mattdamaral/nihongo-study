// The vocabulary. Markup: 食[た]べる puts the reading た over 食.
// Sentences are split into tokens with spaces; every token needs a meaning,
// either from a word below or from GLOSS (a test checks this).

export type Pos = 'noun' | 'verb' | 'adjective' | 'phrase';
export type DeckId = 'food' | 'verbs' | 'phrases' | 'people' | 'adjectives';

export interface Word {
  /** The word as written, e.g. 食べる. Saves use it, so don't change it once released. */
  id: string;
  deck: DeckId;
  pos: Pos;
  /** Word with reading markup. */
  jp: string;
  en: string;
  sentence?: { jp: string; en: string };
  /** Only for words not said the way they're spelled (こんにちは). */
  romaji?: string;
}

export interface Deck {
  id: DeckId;
  name: string;
  jp: string;
  about: string;
}

export const DECKS: Deck[] = [
  { id: 'food', name: 'Food & Drinks', jp: '食べ物', about: 'Meals, drinks and ordering' },
  { id: 'verbs', name: 'Basic Verbs', jp: '動詞', about: 'Everyday actions' },
  { id: 'phrases', name: 'Phrases', jp: '挨拶', about: 'Greetings and polite words' },
  { id: 'people', name: 'People & Places', jp: '人と場所', about: 'Who and where' },
  { id: 'adjectives', name: 'Describing', jp: '形容詞', about: 'Big, small, tasty, fun' },
];

type Row = [jp: string, en: string, sentence?: string, sentenceEn?: string, romaji?: string];

const deck = (id: DeckId, pos: Pos, rows: Row[]): Word[] =>
  rows.map(([jp, en, s, sEn, romaji]) => ({
    id: jp.replace(/\[[^\]]*\]/g, ''),
    deck: id,
    pos,
    jp,
    en,
    ...(s && sEn ? { sentence: { jp: s, en: sEn } } : {}),
    ...(romaji ? { romaji } : {}),
  }));

export const WORDS: Word[] = [
  ...deck('food', 'noun', [
    ['水[みず]', 'water', '水[みず] を ください', 'Water, please.'],
    ['ご飯[はん]', 'rice / meal', 'ご飯[はん] を 食[た]べます', 'I eat rice.'],
    ['お茶[ちゃ]', 'tea', 'お茶[ちゃ] を 飲[の]みます', 'I drink tea.'],
    ['パン', 'bread', '朝[あさ] は パン を 食[た]べます', 'In the morning, I eat bread.'],
    ['魚[さかな]', 'fish', 'この 魚[さかな] は おいしい です', 'This fish is delicious.'],
    ['肉[にく]', 'meat', '肉[にく] が 好[す]き です', 'I like meat.'],
    ['卵[たまご]', 'egg', '卵[たまご] を 二[ふた]つ 買[か]います', 'I buy two eggs.'],
    ['野菜[やさい]', 'vegetable', '野菜[やさい] を たくさん 食[た]べます', 'I eat a lot of vegetables.'],
    ['果物[くだもの]', 'fruit', '果物[くだもの] が 好[す]き です', 'I like fruit.'],
    ['りんご', 'apple', 'りんご を 一[ひと]つ ください', 'One apple, please.'],
    ['コーヒー', 'coffee', '毎日[まいにち] コーヒー を 飲[の]みます', 'I drink coffee every day.'],
    ['牛乳[ぎゅうにゅう]', 'milk', '牛乳[ぎゅうにゅう] を 買[か]います', 'I buy milk.'],
    ['寿司[すし]', 'sushi', '友[とも]だち と 寿司[すし] を 食[た]べます', 'I eat sushi with a friend.'],
    ['ラーメン', 'ramen', 'この ラーメン は 熱[あつ]い です', 'This ramen is hot.'],
    ['ケーキ', 'cake', 'ケーキ を 作[つく]ります', 'I make a cake.'],
    ['食[た]べ物[もの]', 'food', '好[す]き な 食[た]べ物[もの] は 何[なん] です か', 'What is your favorite food?'],
    ['飲[の]み物[もの]', 'drink / beverage', '飲[の]み物[もの] を ください', 'A drink, please.'],
    ['朝[あさ]ご飯[はん]', 'breakfast', '朝[あさ]ご飯[はん] を 作[つく]ります', 'I make breakfast.'],
    ['昼[ひる]ご飯[はん]', 'lunch', '学校[がっこう] で 昼[ひる]ご飯[はん] を 食[た]べます', 'I eat lunch at school.'],
    ['晩[ばん]ご飯[はん]', 'dinner', '家[いえ] で 晩[ばん]ご飯[はん] を 食[た]べます', 'I eat dinner at home.'],
  ]),
  ...deck('verbs', 'verb', [
    ['食[た]べる', 'to eat', '私[わたし] は 寿司[すし] を 食[た]べます', 'I eat sushi.'],
    ['飲[の]む', 'to drink', '水[みず] を 飲[の]みます', 'I drink water.'],
    ['行[い]く', 'to go', '学校[がっこう] に 行[い]きます', 'I go to school.'],
    ['来[く]る', 'to come', '友[とも]だち が 来[き]ます', 'A friend is coming.'],
    ['見[み]る', 'to see / watch', '映画[えいが] を 見[み]ます', 'I watch a movie.'],
    ['聞[き]く', 'to listen / ask', '音楽[おんがく] を 聞[き]きます', 'I listen to music.'],
    ['話[はな]す', 'to speak', '日本語[にほんご] を 話[はな]します', 'I speak Japanese.'],
    ['読[よ]む', 'to read', '本[ほん] を 読[よ]みます', 'I read a book.'],
    ['書[か]く', 'to write', '名前[なまえ] を 書[か]きます', 'I write my name.'],
    ['買[か]う', 'to buy', 'パン を 買[か]います', 'I buy bread.'],
    ['作[つく]る', 'to make', '晩[ばん]ご飯[はん] を 作[つく]ります', 'I make dinner.'],
    ['する', 'to do', '今日[きょう] は 何[なに] を します か', 'What are you doing today?'],
    ['起[お]きる', 'to wake up', '六時[ろくじ] に 起[お]きます', 'I wake up at six.'],
    ['寝[ね]る', 'to sleep', '十一時[じゅういちじ] に 寝[ね]ます', 'I go to sleep at eleven.'],
    ['会[あ]う', 'to meet', '友[とも]だち に 会[あ]います', 'I meet a friend.'],
    ['分[わ]かる', 'to understand', '日本語[にほんご] が 分[わ]かります', 'I understand Japanese.'],
  ]),
  ...deck('phrases', 'phrase', [
    ['こんにちは', 'hello / good afternoon', undefined, undefined, 'konnichiwa'],
    ['おはようございます', 'good morning'],
    ['こんばんは', 'good evening', undefined, undefined, 'konbanwa'],
    ['おやすみなさい', 'good night'],
    ['さようなら', 'goodbye'],
    ['ありがとうございます', 'thank you'],
    ['すみません', 'excuse me / sorry', 'すみません、 駅[えき] は どこ です か', 'Excuse me, where is the station?'],
    ['お願[ねが]いします', 'please (asking for something)', 'コーヒー を お願[ねが]いします', 'A coffee, please.'],
    ['はい', 'yes', 'はい、 分[わ]かります', 'Yes, I understand.'],
    ['いいえ', 'no', 'いいえ、 学生[がくせい] じゃないです', 'No, I’m not a student.'],
    ['いただきます', 'let’s eat (said before a meal)'],
    ['ごちそうさまでした', 'thanks for the meal (said after eating)'],
  ]),
  ...deck('people', 'noun', [
    ['私[わたし]', 'I / me', '私[わたし] は 日本語[にほんご] を 話[はな]します', 'I speak Japanese.'],
    ['友[とも]だち', 'friend', '友[とも]だち と 話[はな]します', 'I talk with a friend.'],
    ['先生[せんせい]', 'teacher', '先生[せんせい] は 優[やさ]しい です', 'The teacher is kind.'],
    ['学生[がくせい]', 'student', '私[わたし] は 学生[がくせい] です', 'I am a student.'],
    ['家族[かぞく]', 'family', '家族[かぞく] と 晩[ばん]ご飯[はん] を 食[た]べます', 'I eat dinner with my family.'],
    ['お母[かあ]さん', 'mother', 'お母[かあ]さん は 家[いえ] に います', 'Mom is at home.'],
    ['お父[とう]さん', 'father', 'お父[とう]さん は 本[ほん] を 読[よ]みます', 'Dad reads a book.'],
    ['家[いえ]', 'house / home', '家[いえ] に 帰[かえ]ります', 'I go home.'],
    ['学校[がっこう]', 'school', '学校[がっこう] は 大[おお]きい です', 'The school is big.'],
    ['駅[えき]', 'station', '駅[えき] は どこ です か', 'Where is the station?'],
    ['店[みせ]', 'shop', '店[みせ] で 果物[くだもの] を 買[か]います', 'I buy fruit at the shop.'],
    ['日本[にほん]', 'Japan', '日本[にほん] に 行[い]きます', 'I’m going to Japan.'],
  ]),
  ...deck('adjectives', 'adjective', [
    ['大[おお]きい', 'big', '大[おお]きい 家[いえ] です ね', 'It’s a big house, isn’t it?'],
    ['小[ちい]さい', 'small', '小[ちい]さい 店[みせ] です', 'It’s a small shop.'],
    ['おいしい', 'delicious', 'ケーキ は おいしい です', 'The cake is delicious.'],
    ['いい', 'good', '今日[きょう] は いい 天気[てんき] です ね', 'Nice weather today, isn’t it?'],
    ['高[たか]い', 'expensive / tall', 'この 店[みせ] は 高[たか]い です', 'This shop is expensive.'],
    ['安[やす]い', 'cheap', '野菜[やさい] は 安[やす]い です', 'Vegetables are cheap.'],
    ['新[あたら]しい', 'new', '新[あたら]しい 本[ほん] を 買[か]います', 'I buy a new book.'],
    ['古[ふる]い', 'old (things)', '駅[えき] は 古[ふる]い です', 'The station is old.'],
    ['熱[あつ]い', 'hot (to touch)', 'お茶[ちゃ] は 熱[あつ]い です', 'The tea is hot.'],
    ['冷[つめ]たい', 'cold (to touch)', '冷[つめ]たい 水[みず] を ください', 'Cold water, please.'],
    ['好[す]き', 'liked / favorite', '音楽[おんがく] が 好[す]き です', 'I like music.'],
    ['楽[たの]しい', 'fun', '日本語[にほんご] は 楽[たの]しい です', 'Japanese is fun.'],
  ]),
];

export const WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
export const wordsIn = (id: DeckId) => WORDS.filter((w) => w.deck === id);

/** Meanings for sentence tokens that aren't words in a deck. */
export const GLOSS: Record<string, string> = {
  は: 'Topic particle (said “wa”). Marks what the sentence is about, like “as for…”.',
  が: 'Subject particle. Marks who or what does something. Also marks what you like (好き) or understand (分かる).',
  を: 'Object particle (said “o”). Marks what the action is done to.',
  に: 'Particle for a destination, place or time: “to”, “in”, “at”. Also marks the person you meet or ask.',
  で: 'Particle for where an action happens (“at”, “in”) or what you use to do it (“by”, “with”).',
  と: 'Particle for “with” or “and”.',
  か: 'Question particle. Turns the sentence into a question, like “?”.',
  ね: 'Ending particle. Asks the listener to agree: “right?”, “isn’t it?”.',
  な: 'Joins a word like 好き to the noun after it.',
  です: 'is / am / are (polite)',
  じゃないです: 'is not / am not / are not',
  ください: 'please give me',
  この: 'this',
  どこ: 'where',
  何: 'what',
  たくさん: 'a lot',
  一つ: 'one (thing)',
  二つ: 'two (things)',
  毎日: 'every day',
  今日: 'today',
  朝: 'morning',
  六時: 'six o’clock',
  十一時: 'eleven o’clock',
  映画: 'movie',
  音楽: 'music',
  日本語: 'Japanese language',
  本: 'book',
  名前: 'name',
  天気: 'weather',
  優しい: 'kind',
  食べます: 'eat (polite form of 食べる)',
  飲みます: 'drink (polite form of 飲む)',
  買います: 'buy (polite form of 買う)',
  作ります: 'make (polite form of 作る)',
  行きます: 'go (polite form of 行く)',
  来ます: 'come (polite form of 来る)',
  見ます: 'see / watch (polite form of 見る)',
  聞きます: 'listen / ask (polite form of 聞く)',
  話します: 'speak (polite form of 話す)',
  読みます: 'read (polite form of 読む)',
  書きます: 'write (polite form of 書く)',
  します: 'do (polite form of する)',
  起きます: 'wake up (polite form of 起きる)',
  寝ます: 'sleep (polite form of 寝る)',
  会います: 'meet (polite form of 会う)',
  分かります: 'understand (polite form of 分かる)',
  います: 'is / exists (people and animals)',
  帰ります: 'go home / return',
};
