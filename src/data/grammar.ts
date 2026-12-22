// Grammar lessons. Sentences use the same markup as words.ts: tokens split by spaces, 食[た]べる for readings.
// In a question, {braces} mark the answer. Every sentence token needs a meaning (a test checks this).

export interface GrammarQuestion {
  /** Sentence markup without the braces. */
  jp: string;
  en: string;
  /** Position of the gap among the tokens. */
  gap: number;
  answer: string;
  wrong: string[];
}

export interface Topic {
  id: string;
  group: string;
  title: string;
  /** The rule as a formula, in Japanese. */
  pattern: string;
  explain: string[];
  /** Forms side by side, when the lesson is about endings. */
  table?: [form: string, meaning: string][];
  examples: { jp: string; en: string }[];
  /** One line shown after each answer. */
  tip: string;
  questions: GrammarQuestion[];
}

type Q = [sentence: string, en: string, wrong: string];

const topic = (
  t: Omit<Topic, 'examples' | 'questions'> & { examples: [string, string][]; questions: Q[] },
): Topic => ({
  ...t,
  examples: t.examples.map(([jp, en]) => ({ jp, en })),
  questions: t.questions.map(([s, en, wrong]) => {
    const list = s.split(' ');
    const gap = list.findIndex((x) => x.startsWith('{'));
    const answer = list[gap]!.slice(1, -1);
    return { jp: s.replace(/[{}]/g, ''), en, gap, answer, wrong: wrong.split(' ') };
  }),
});

export const TOPICS: Topic[] = [
  topic({
    id: 'desu',
    group: 'Basics',
    title: 'A is B',
    pattern: 'A は B です',
    explain: [
      'は (said “wa”) marks what you’re talking about. です at the end means “is”, “am” or “are”.',
      'です stays the same for I, you and they, and there’s no word for “a” or “the”.',
    ],
    examples: [
      ['私[わたし] は 学生[がくせい] です', 'I am a student.'],
      ['これ は 水[みず] です', 'This is water.'],
      ['駅[えき] は 近[ちか]い です', 'The station is close.'],
    ],
    tip: 'A は B です means “A is B”.',
    questions: [
      ['私[わたし] {は} 学生[がくせい] です', 'I am a student.', 'を で'],
      ['これ は お茶[ちゃ] {です}', 'This is tea.', 'ます を'],
      ['先生[せんせい] {は} 優[やさ]しい です', 'The teacher is kind.', 'を に'],
      ['部屋[へや] は 小[ちい]さい {です}', 'The room is small.', 'ます を'],
      ['これ {は} パスポート です', 'This is a passport.', 'で を'],
    ],
  }),
  topic({
    id: 'ka',
    group: 'Basics',
    title: 'Asking questions',
    pattern: '… です か · … ます か',
    explain: [
      'Add か to the end of a sentence to make it a question. Nothing else moves.',
      'Question words like 何[なん] (what), どこ (where) and 誰[だれ] (who) go where the answer would go.',
    ],
    examples: [
      ['これ は 豚肉[ぶたにく] です か', 'Is this pork?'],
      ['トイレ は どこ です か', 'Where is the restroom?'],
      ['お酒[さけ] を 飲[の]みます か', 'Do you drink alcohol?'],
    ],
    tip: 'か at the end makes a question. 何[なん] is “what”, どこ is “where”, 誰[だれ] is “who”.',
    questions: [
      ['カード を 使[つか]います {か}', 'Do you use a card?', 'を です'],
      ['駅[えき] は {どこ} です か', 'Where is the station?', '何[なん] 誰[だれ]'],
      ['あの 人[ひと] は {誰[だれ]} です か', 'Who is that person?', 'どこ 何[なん]'],
      ['これ は {何[なん]} です か', 'What is this?', '誰[だれ] どこ'],
      ['これ は 牛肉[ぎゅうにく] です {か}', 'Is this beef?', 'は を'],
    ],
  }),
  topic({
    id: 'janai',
    group: 'Basics',
    title: 'Saying “is not”',
    pattern: 'A は B じゃないです',
    explain: [
      'Swap です for じゃないです to say something is not.',
      'This works with nouns and な-words like きれい. Words like 高[たか]い change in another way: see “い-words and な-words”.',
    ],
    examples: [
      ['私[わたし] は 先生[せんせい] じゃないです', 'I am not a teacher.'],
      ['これ は 牛肉[ぎゅうにく] じゃないです', 'This isn’t beef.'],
      ['部屋[へや] は きれい じゃないです', 'The room isn’t clean.'],
    ],
    tip: 'です is “is”. じゃないです is “is not”.',
    questions: [
      ['私[わたし] は 学生[がくせい] {じゃないです}', 'I am not a student.', 'です ます'],
      ['これ は お酒[さけ] {じゃないです}', 'This isn’t alcohol.', 'です を'],
      ['これ は 水[みず] {です}', 'This is water.', 'じゃないです ます'],
      ['ここ は 駅[えき] {じゃないです}', 'This isn’t the station.', 'です ます'],
      ['地下鉄[ちかてつ] は 便利[べんり] {じゃないです}', 'The subway isn’t convenient.', 'です ます'],
    ],
  }),
  topic({
    id: 'no',
    group: 'Basics',
    title: 'Whose is it?',
    pattern: 'A の B',
    explain: [
      'の links two nouns, like “’s” or “of”. The owner comes first: 私[わたし]の傘[かさ] is “my umbrella”.',
      'It also says what kind of thing it is: 日本[にほん]の映画[えいが] is “a Japanese movie”.',
    ],
    examples: [
      ['これ は 私[わたし] の 傘[かさ] です', 'This is my umbrella.'],
      ['日本[にほん] の 映画[えいが] を 見[み]ます', 'I watch a Japanese movie.'],
      ['駅[えき] の 出口[でぐち] は どこ です か', 'Where is the station exit?'],
    ],
    tip: 'A の B is “A’s B”: the owner comes first.',
    questions: [
      ['これ は 私[わたし] {の} 荷物[にもつ] です', 'This is my luggage.', 'は を'],
      ['友[とも]だち {の} 家[いえ] に 行[い]きます', 'I go to my friend’s house.', 'を で'],
      ['日本[にほん] {の} お菓子[かし] が 好[す]き です', 'I like Japanese sweets.', 'を に'],
      ['先生[せんせい] {の} 本[ほん] です', 'It’s the teacher’s book.', 'を に'],
      ['ホテル {の} 入口[いりぐち] で 待[ま]ちます', 'I wait at the hotel entrance.', 'を か'],
    ],
  }),
  topic({
    id: 'mo',
    group: 'Basics',
    title: 'Also, too',
    pattern: 'A も …',
    explain: [
      'も means “also” or “too”. It takes the place of は, が or を.',
      'Other particles stay, and も follows them: 京都[きょうと]にも行[い]きます.',
    ],
    examples: [
      ['私[わたし] も 学生[がくせい] です', 'I’m a student too.'],
      ['寿司[すし] も 好[す]き です', 'I like sushi too.'],
      ['京都[きょうと] に も 行[い]きます', 'I’m going to Kyoto too.'],
    ],
    tip: 'も means “too”, and replaces は, が or を.',
    questions: [
      ['私[わたし] {も} 外国人[がいこくじん] です', 'I’m a foreigner too.', 'を に'],
      ['ラーメン {も} 食[た]べます', 'I eat ramen too.', 'を は'],
      ['これ {も} ください', 'This one too, please.', 'を に'],
      ['お母[かあ]さん {も} 来[き]ます', 'Mom is coming too.', 'は を'],
      ['東京[とうきょう] に {も} 行[い]きます', 'I’m going to Tokyo too.', 'を が'],
    ],
  }),
  topic({
    id: 'wo',
    group: 'Particles',
    title: 'Doing something to something',
    pattern: 'thing を verb',
    explain: [
      'を (said “o”) marks the thing the action is done to. The verb always comes last.',
      'You can usually leave out “I”: 水[みず]を飲[の]みます already means “I drink water”.',
    ],
    examples: [
      ['寿司[すし] を 食[た]べます', 'I eat sushi.'],
      ['写真[しゃしん] を 撮[と]ります', 'I take a photo.'],
      ['私[わたし] は 切符[きっぷ] を 買[か]います', 'I buy a ticket.'],
    ],
    tip: 'を marks what the action is done to, right before the verb.',
    questions: [
      ['水[みず] {を} 飲[の]みます', 'I drink water.', 'に で'],
      ['写真[しゃしん] {を} 撮[と]ります', 'I take a photo.', 'に と'],
      ['日本語[にほんご] を {勉強[べんきょう]します}', 'I study Japanese.', '飲[の]みます 乗[の]ります'],
      ['切符[きっぷ] {を} 買[か]います', 'I buy a ticket.', 'に で'],
      ['コーヒー を {飲[の]みます}', 'I drink coffee.', '食[た]べます 読[よ]みます'],
    ],
  }),
  topic({
    id: 'ni',
    group: 'Particles',
    title: 'Where to and when',
    pattern: 'place に 行[い]きます · time に',
    explain: [
      'に marks where you’re going: 京都[きょうと]に行[い]きます.',
      'It also marks a clock time: 六時[ろくじ]に起[お]きます. Words like 今日[きょう], 明日[あした] and 毎日[まいにち] don’t need it.',
      'Some verbs simply go with に: 乗[の]ります (ride), 入[はい]ります (enter), 会[あ]います (meet) and 泊[と]まります (stay).',
    ],
    examples: [
      ['明日[あした] 京都[きょうと] に 行[い]きます', 'I’m going to Kyoto tomorrow.'],
      ['六時[ろくじ] に 起[お]きます', 'I wake up at six.'],
      ['ホテル に 泊[と]まります', 'I stay at a hotel.'],
    ],
    tip: 'に marks where you’re going or a clock time, and goes with 乗[の]ります, 入[はい]ります, 会[あ]います and 泊[と]まります.',
    questions: [
      ['東京[とうきょう] {に} 行[い]きます', 'I’m going to Tokyo.', 'を で'],
      ['八時[はちじ] {に} 帰[かえ]ります', 'I go home at eight.', 'を で'],
      ['電車[でんしゃ] {に} 乗[の]ります', 'I take the train.', 'を で'],
      ['部屋[へや] {に} 入[はい]ります', 'I enter the room.', 'で と'],
      ['友[とも]だち {に} 会[あ]います', 'I meet a friend.', 'を で'],
    ],
  }),
  topic({
    id: 'de',
    group: 'Particles',
    title: 'Where it happens and how',
    pattern: 'place で verb · tool で verb',
    explain: [
      'で marks where an action happens: 駅[えき]で待[ま]ちます.',
      'It also marks what you use: カードで払[はら]います, バスで行[い]きます.',
      'Going to a place uses に. Doing something there uses で.',
    ],
    examples: [
      ['駅[えき] で 友[とも]だち を 待[ま]ちます', 'I wait for a friend at the station.'],
      ['現金[げんきん] で 払[はら]います', 'I pay in cash.'],
      ['バス で 行[い]きます', 'I go by bus.'],
    ],
    tip: 'で is where you do something, or what you do it with. に is where you’re going.',
    questions: [
      ['レストラン {で} 食[た]べます', 'I eat at a restaurant.', 'に を'],
      ['カード {で} 払[はら]います', 'I pay by card.', 'に を'],
      ['学校[がっこう] {に} 行[い]きます', 'I go to school.', 'で を'],
      ['新幹線[しんかんせん] {で} 京都[きょうと] に 行[い]きます', 'I go to Kyoto by bullet train.', 'を が'],
      ['コンビニ {で} 水[みず] を 買[か]います', 'I buy water at the convenience store.', 'に と'],
    ],
  }),
  topic({
    id: 'karamade',
    group: 'Particles',
    title: 'From and to',
    pattern: 'A から B まで',
    explain: ['から means “from”. まで means “to” or “until”.', 'They work for places and for times, together or alone.'],
    examples: [
      ['駅[えき] から ホテル まで 歩[ある]きます', 'I walk from the station to the hotel.'],
      ['八時[はちじ] から 働[はたら]きます', 'I work from eight.'],
      ['六時[ろくじ] まで 勉強[べんきょう]します', 'I study until six.'],
    ],
    tip: 'から is “from”. まで is “to” or “until”.',
    questions: [
      ['駅[えき] {から} 歩[ある]きます', 'I walk from the station.', 'まで と'],
      ['ホテル {まで} 歩[ある]きます', 'I walk to the hotel.', 'から で'],
      ['八時[はちじ] {から} 六時[ろくじ] まで 働[はたら]きます', 'I work from eight to six.', 'まで を'],
      ['東京[とうきょう] から 京都[きょうと] {まで} いくらですか', 'How much is it from Tokyo to Kyoto?', 'から を'],
      ['十一時[じゅういちじ] {まで} 待[ま]ちます', 'I wait until eleven.', 'から を'],
    ],
  }),
  topic({
    id: 'aru',
    group: 'Verbs',
    title: 'There is, I have',
    pattern: 'place に thing が あります / います',
    explain: [
      'あります is for things and places. います is for people and animals.',
      'が marks what is there, and に marks where.',
      'あります also means “have”: お金[かね]があります is “I have money”.',
    ],
    examples: [
      ['駅[えき] に コンビニ が あります', 'There’s a convenience store at the station.'],
      ['公園[こうえん] に 子[こ]ども が います', 'There’s a child in the park.'],
      ['お金[かね] が あります', 'I have money.'],
    ],
    tip: 'Things use あります. People and animals use います.',
    questions: [
      ['部屋[へや] に 傘[かさ] が {あります}', 'There’s an umbrella in the room.', 'います です'],
      ['駅[えき] に 友[とも]だち が {います}', 'My friend is at the station.', 'あります です'],
      ['この 近[ちか]く に 銀行[ぎんこう] {が} あります か', 'Is there a bank near here?', 'を で'],
      ['公園[こうえん] に 人[ひと] が {います}', 'There are people in the park.', 'あります 行[い]きます'],
      ['パスポート {が} あります', 'I have a passport.', 'を に'],
    ],
  }),
  topic({
    id: 'masu',
    group: 'Verbs',
    title: 'Past and negative',
    pattern: 'ます → ません · ました · ませんでした',
    explain: ['Change the end of a ます verb to change its meaning. Every verb follows the same pattern.', 'ます covers both habits and the future: “I eat” and “I will eat”.'],
    table: [
      ['食[た]べます', 'eat / will eat'],
      ['食[た]べません', 'don’t eat / won’t eat'],
      ['食[た]べました', 'ate'],
      ['食[た]べませんでした', 'didn’t eat'],
    ],
    examples: [
      ['寿司[すし] を 食[た]べました', 'I ate sushi.'],
      ['お酒[さけ] を 飲[の]みません', 'I don’t drink alcohol.'],
      ['切符[きっぷ] を 買[か]いませんでした', 'I didn’t buy a ticket.'],
    ],
    tip: 'ません is “don’t”, ました is the past, ませんでした is “didn’t”.',
    questions: [
      ['ラーメン を {食[た]べました}', 'I ate ramen.', '食[た]べます 食[た]べません'],
      ['お酒[さけ] を {飲[の]みません}', 'I don’t drink alcohol.', '飲[の]みます 飲[の]みました'],
      ['明日[あした] 京都[きょうと] に {行[い]きます}', 'I’m going to Kyoto tomorrow.', '行[い]きました 行[い]きません'],
      ['写真[しゃしん] を {撮[と]りました}', 'I took a photo.', '撮[と]ります 撮[と]りません'],
      ['水[みず] を {買[か]いませんでした}', 'I didn’t buy water.', '買[か]いました 買[か]いません'],
      ['豚肉[ぶたにく] を {食[た]べません}', 'I don’t eat pork.', '食[た]べました 食[た]べませんでした'],
    ],
  }),
  topic({
    id: 'tai',
    group: 'Verbs',
    title: 'I want to…',
    pattern: 'ます → たいです',
    explain: ['Take off ます and add たいです to say what you want to do: 食[た]べます becomes 食[た]べたいです.', 'Use it for yourself. Add か to ask a friend: 食[た]べたいですか.'],
    examples: [
      ['寿司[すし] を 食[た]べたいです', 'I want to eat sushi.'],
      ['京都[きょうと] に 行[い]きたいです', 'I want to go to Kyoto.'],
      ['写真[しゃしん] を 撮[と]りたいです', 'I want to take a photo.'],
    ],
    tip: 'Swap ます for たいです to say “I want to”.',
    questions: [
      ['ラーメン を {食[た]べたいです}', 'I want to eat ramen.', '食[た]べます 食[た]べました'],
      ['東京[とうきょう] に {行[い]きたいです}', 'I want to go to Tokyo.', '行[い]きます 行[い]きました'],
      ['水[みず] を {飲[の]みたいです}', 'I want to drink water.', '飲[の]みます 飲[の]みません'],
      ['この 傘[かさ] を {買[か]いたいです}', 'I want to buy this umbrella.', '買[か]います 買[か]いました'],
      ['ホテル で {休[やす]みたいです}', 'I want to rest at the hotel.', '休[やす]みます 休[やす]みました'],
    ],
  }),
  topic({
    id: 'kudasai',
    group: 'Verbs',
    title: 'Asking for things',
    pattern: 'thing を ください · verb-て ください',
    explain: [
      'Thing + を + ください asks for something: 水[みず]をください.',
      'To say how many, put the number before ください: ビールを二[ふた]つください.',
      'After the て-form of a verb, it asks someone to do something: 待[ま]ってください is “please wait”.',
    ],
    examples: [
      ['メニュー を ください', 'The menu, please.'],
      ['りんご を 二[ふた]つ ください', 'Two apples, please.'],
      ['ここ で 待[ま]ってください', 'Please wait here.'],
    ],
    tip: 'をください asks for a thing. 〜てください asks someone to do something.',
    questions: [
      ['水[みず] {を} ください', 'Water, please.', 'に で'],
      ['これ を {ください}', 'This one, please.', 'です あります'],
      ['ビール を {二[ふた]つ} ください', 'Two beers, please.', '一[ひと]つ 三[みっ]つ'],
      ['ちょっと {待[ま]ってください}', 'Please wait a moment.', '待[ま]ちます 待[ま]ちました'],
      ['名前[なまえ] を {書[か]いてください}', 'Please write your name.', '書[か]きます 書[か]きました'],
    ],
  }),
  topic({
    id: 'adjectives',
    group: 'Describing',
    title: 'い-words and な-words',
    pattern: '高[たか]い → 高[たか]くないです · 便利[べんり] → 便利[べんり]じゃないです',
    explain: [
      'い-words end in い. For “not”, change い to くない: 高[たか]い becomes 高[たか]くないです. Just いい is irregular: よくないです.',
      'な-words work like nouns: 便利[べんり]です, 便利[べんり]じゃないです. Right before a noun they need な: 便利[べんり]なホテル.',
      'Careful: きれい and 嫌[きら]い end in い, but they’re な-words.',
    ],
    table: [
      ['高[たか]いです', 'is expensive'],
      ['高[たか]くないです', 'isn’t expensive'],
      ['便利[べんり]です', 'is convenient'],
      ['便利[べんり]じゃないです', 'isn’t convenient'],
    ],
    examples: [
      ['この ホテル は 高[たか]くないです', 'This hotel isn’t expensive.'],
      ['静[しず]か な 旅館[りょかん] に 泊[と]まります', 'I stay at a quiet ryokan.'],
      ['駅[えき] は きれい じゃないです', 'The station isn’t clean.'],
    ],
    tip: 'い-words: 高[たか]い → 高[たか]くないです. な-words: 便利[べんり] → 便利[べんり]じゃないです, and な before a noun.',
    questions: [
      ['この 店[みせ] は {高[たか]くないです}', 'This shop isn’t expensive.', '高[たか]いです 高[たか]じゃないです'],
      ['有名[ゆうめい] {な} お寺[てら] に 行[い]きます', 'I go to a famous temple.', 'の を'],
      ['今日[きょう] は {寒[さむ]くないです}', 'It isn’t cold today.', '寒[さむ]いです 寒[さむ]じゃないです'],
      ['この 部屋[へや] は きれい {じゃないです}', 'This room isn’t clean.', 'くないです です'],
      ['{新[あたら]しい} 本[ほん] を 買[か]います', 'I buy a new book.', '新[あたら]しいな 新[あたら]しいの'],
    ],
  }),
  topic({
    id: 'numbers',
    group: 'Counting',
    title: 'Numbers',
    pattern: '一[いち] 二[に] 三[さん] 四[よん] 五[ご] 六[ろく] 七[なな] 八[はち] 九[きゅう] 十[じゅう]',
    explain: [
      'Bigger numbers are built like a sum: 十一[じゅういち] is 10 + 1, 二十[にじゅう] is 2 × 10, 二十五[にじゅうご] is 25.',
      'Then 百[ひゃく] is 100, 千[せん] is 1,000 and 万[まん] is 10,000. So 1,000 yen is 千円[せんえん], and 10,000 yen is 一万円[いちまんえん].',
      '4 is usually よん and 7 usually なな, because し and しち sound like other words. 9 is usually きゅう.',
      'Some sounds change: 三百[さんびゃく] (300), 六百[ろっぴゃく] (600), 八百[はっぴゃく] (800), 三千[さんぜん] (3,000), 八千[はっせん] (8,000).',
    ],
    table: [
      ['十[じゅう]', '10'],
      ['百[ひゃく]', '100'],
      ['千[せん]', '1,000'],
      ['一万[いちまん]', '10,000'],
    ],
    examples: [
      ['これ は 三百円[さんびゃくえん] です', 'This is 300 yen.'],
      ['切符[きっぷ] は 千円[せんえん] です', 'The ticket is 1,000 yen.'],
      ['部屋[へや] は 八百円[はっぴゃくえん] じゃないです', 'The room isn’t 800 yen.'],
    ],
    tip: 'Numbers add up left to right: 二十五[にじゅうご] is 2 × 10 + 5. Watch the sound changes in 300, 600 and 800.',
    questions: [
      ['コーヒー は {三百円[さんびゃくえん]} です', 'Coffee is 300 yen.', '三千円[さんぜんえん] 三十円[さんじゅうえん]'],
      ['この 本[ほん] は {千円[せんえん]} です', 'This book is 1,000 yen.', '百円[ひゃくえん] 一万円[いちまんえん]'],
      ['お弁当[べんとう] は {六百円[ろっぴゃくえん]} です', 'The bento is 600 yen.', '六十円[ろくじゅうえん] 六千円[ろくせんえん]'],
      ['ホテル は {一万円[いちまんえん]} です', 'The hotel is 10,000 yen.', '千円[せんえん] 百円[ひゃくえん]'],
      ['水[みず] は {百円[ひゃくえん]} です', 'Water is 100 yen.', '千円[せんえん] 十円[じゅうえん]'],
    ],
  }),
  topic({
    id: 'tsu',
    group: 'Counting',
    title: 'Counting things: 〜つ',
    pattern: 'thing を 三[みっ]つ ください',
    explain: [
      'Japanese doesn’t count things with the number alone. A counter comes after it, and which one depends on the kind of thing: people, flat things, long things and so on.',
      'When there’s no special counter, or you don’t know it, use 〜つ. It has its own numbers, from 1 to 10: ひとつ, ふたつ, みっつ, よっつ, いつつ, むっつ, ななつ, やっつ, ここのつ, とお.',
      'The number goes after the particle, right before the verb: りんごを三[みっ]つください. Ask “how many?” with いくつ.',
    ],
    table: [
      ['一[ひと]つ', 'one (thing)'],
      ['二[ふた]つ', 'two (things)'],
      ['三[みっ]つ', 'three (things)'],
      ['四[よっ]つ', 'four (things)'],
      ['五[いつ]つ', 'five (things)'],
    ],
    examples: [
      ['りんご を 三[みっ]つ ください', 'Three apples, please.'],
      ['おにぎり を 二[ふた]つ 買[か]います', 'I buy two rice balls.'],
      ['質問[しつもん] が 一[ひと]つ あります', 'I have one question.'],
    ],
    tip: '〜つ counts things that have no special counter: 一[ひと]つ, 二[ふた]つ, 三[みっ]つ… The number goes right before the verb.',
    questions: [
      ['りんご を {三[みっ]つ} ください', 'Three apples, please.', '三人[さんにん] 三枚[さんまい]'],
      ['おにぎり を {二[ふた]つ} 買[か]います', 'I buy two rice balls.', '二人[ふたり] 二本[にほん]'],
      ['質問[しつもん] が {一[ひと]つ} あります', 'I have one question.', '一人[ひとり] 一枚[いちまい]'],
      ['ケーキ を {四[よっ]つ} ください', 'Four cakes, please.', '四人[よにん] 四本[よんほん]'],
      ['肉[にく]まん を {五[いつ]つ} 買[か]いました', 'I bought five steamed buns.', '五人[ごにん] 五枚[ごまい]'],
    ],
  }),
  topic({
    id: 'nin',
    group: 'Counting',
    title: 'Counting people: 〜人',
    pattern: '一人[ひとり] · 二人[ふたり] · 三人[さんにん] · 四人[よにん]',
    explain: [
      'People are counted with 〜人[にん]: 三人[さんにん], 五人[ごにん], 十人[じゅうにん].',
      'The first two are special: one person is 一人[ひとり], two people is 二人[ふたり]. Four is 四人[よにん].',
      'Ask “how many people?” with 何人[なんにん]. In restaurants staff say it politely: 何名様[なんめいさま]ですか.',
    ],
    table: [
      ['一人[ひとり]', 'one person'],
      ['二人[ふたり]', 'two people'],
      ['三人[さんにん]', 'three people'],
      ['四人[よにん]', 'four people'],
    ],
    examples: [
      ['家族[かぞく] は 四人[よにん] です', 'There are four of us in my family.'],
      ['友[とも]だち が 二人[ふたり] 来[き]ます', 'Two friends are coming.'],
      ['一人[ひとり] です', 'Just one person.'],
    ],
    tip: 'People: 一人[ひとり], 二人[ふたり], then 三人[さんにん], 四人[よにん], 五人[ごにん]…',
    questions: [
      ['家族[かぞく] は {四人[よにん]} です', 'There are four of us in my family.', '四[よっ]つ 四枚[よんまい]'],
      ['友[とも]だち が {二人[ふたり]} 来[き]ます', 'Two friends are coming.', '二[ふた]つ 二本[にほん]'],
      ['{一人[ひとり]} です', 'Just one person.', '一[ひと]つ 一枚[いちまい]'],
      ['学生[がくせい] が {三人[さんにん]} います', 'There are three students.', '三[みっ]つ 三本[さんぼん]'],
      ['先生[せんせい] は {五人[ごにん]} います', 'There are five teachers.', '五[いつ]つ 五枚[ごまい]'],
    ],
  }),
  topic({
    id: 'mai-hon',
    group: 'Counting',
    title: 'Flat and long things: 〜枚 and 〜本',
    pattern: '切符[きっぷ] を 二枚[にまい] · 水[みず] を 一本[いっぽん]',
    explain: [
      '〜枚[まい] counts flat things: tickets, paper, shirts, plates. It’s regular: 一枚[いちまい], 二枚[にまい], 三枚[さんまい].',
      '〜本[ほん] counts long, thin things: bottles, pens, umbrellas, trains.',
      '本[ほん] changes its sound: 一本[いっぽん], 二本[にほん], 三本[さんぼん], 六本[ろっぽん], 八本[はっぽん], 十本[じゅっぽん]. Ask with 何枚[なんまい] and 何本[なんぼん].',
    ],
    table: [
      ['一枚[いちまい]', 'one (flat thing)'],
      ['一本[いっぽん]', 'one (long thing)'],
      ['二本[にほん]', 'two (long things)'],
      ['三本[さんぼん]', 'three (long things)'],
    ],
    examples: [
      ['切符[きっぷ] を 二枚[にまい] ください', 'Two tickets, please.'],
      ['水[みず] を 一本[いっぽん] 買[か]います', 'I buy a bottle of water.'],
      ['傘[かさ] が 三本[さんぼん] あります', 'There are three umbrellas.'],
    ],
    tip: 'Flat things take 〜枚[まい]; long, thin things take 〜本[ほん], which changes sound: いっぽん, さんぼん.',
    questions: [
      ['切符[きっぷ] を {二枚[にまい]} ください', 'Two tickets, please.', '二本[にほん] 二人[ふたり]'],
      ['水[みず] を {一本[いっぽん]} 買[か]います', 'I buy a bottle of water.', '一枚[いちまい] 一人[ひとり]'],
      ['傘[かさ] が {三本[さんぼん]} あります', 'There are three umbrellas.', '三枚[さんまい] 三人[さんにん]'],
      ['シャツ を {二枚[にまい]} 買[か]います', 'I buy two shirts.', '二本[にほん] 二杯[にはい]'],
      ['ビール を {二本[にほん]} ください', 'Two bottles of beer, please.', '二枚[にまい] 二人[ふたり]'],
    ],
  }),
  topic({
    id: 'counters',
    group: 'Counting',
    title: 'Cups, books, machines and animals',
    pattern: '〜杯[はい] · 〜冊[さつ] · 〜台[だい] · 〜匹[ひき]',
    explain: [
      '〜杯[はい] counts cups, glasses and bowls of something: 一杯[いっぱい], 二杯[にはい], 三杯[さんばい].',
      '〜冊[さつ] counts books and magazines: 一冊[いっさつ], 二冊[にさつ].',
      '〜台[だい] counts machines and vehicles: cars, bikes, computers. 〜匹[ひき] counts small animals: 一匹[いっぴき], 二匹[にひき], 三匹[さんびき].',
      'Each one asks “how many?” with 何[なん]: 何杯[なんばい], 何冊[なんさつ], 何台[なんだい], 何匹[なんびき].',
    ],
    table: [
      ['二杯[にはい]', 'two cups'],
      ['二冊[にさつ]', 'two books'],
      ['二台[にだい]', 'two machines'],
      ['二匹[にひき]', 'two animals'],
    ],
    examples: [
      ['コーヒー を 二杯[にはい] 飲[の]みました', 'I drank two cups of coffee.'],
      ['本[ほん] を 三冊[さんさつ] 買[か]います', 'I buy three books.'],
      ['猫[ねこ] が 二匹[にひき] います', 'There are two cats.'],
    ],
    tip: 'Cups 〜杯[はい], books 〜冊[さつ], machines 〜台[だい], small animals 〜匹[ひき].',
    questions: [
      ['コーヒー を {二杯[にはい]} 飲[の]みました', 'I drank two cups of coffee.', '二冊[にさつ] 二台[にだい]'],
      ['本[ほん] を {三冊[さんさつ]} 買[か]います', 'I buy three books.', '三杯[さんばい] 三匹[さんびき]'],
      ['猫[ねこ] が {二匹[にひき]} います', 'There are two cats.', '二台[にだい] 二冊[にさつ]'],
      ['車[くるま] が {一台[いちだい]} あります', 'There is one car.', '一冊[いっさつ] 一杯[いっぱい]'],
      ['ご飯[はん] を {一杯[いっぱい]} 食[た]べます', 'I eat a bowl of rice.', '一台[いちだい] 一匹[いっぴき]'],
    ],
  }),
];

export const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));
