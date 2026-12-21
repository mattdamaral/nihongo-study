// Questions someone could ask in each scene, made from that scene's own words.
// The logic comes from the scene: which section a thing is in, who is a person, what's sold and what staff offer.
// A test reads the finished sentences and checks all of them, like the conversation ones in talk.ts.
import { PLACES, type Scene } from './scenes';
import { WORD_BY_ID } from './words';
import { bad, CLASH_NO, CLASH_YES, line, right, SHORT, unrelated, yesTo, type Exchange, type Pattern } from './talk';

/** People, who are asked about with います. */
export const PEOPLE = new Set(['店員', '板前', 'スタッフ', 'ライフガード']);
/** Not things you can point at, look for or ask for. */
const ABSTRACT = new Set(['上', '下', '階', '部屋番号', '起こさないでください', '懸垂', 'おすすめ', 'おまかせ', '休憩', 'ストレッチ', 'ネタ']);
/** Places nobody asks “is there one?” about. */
const NOT_THERE = new Set(['海', '砂浜']);
/** English that takes “any” rather than “a”. */
const MASS = /^(.*water|.*tea|cola|juice|coffee|milk|beer|.*bread|cash|fried chicken|oden|ramen|yakisoba|miso soup|sushi|salad|frozen food|ice cream|ice|rice|nori|alcohol|wasabi|pickled ginger|soy sauce|money|shampoo|hair conditioner|body wash|soap|toothpaste|toilet paper|detergent|fabric softener|natto|butter|jam|fruit|fish|protein|sports drink|shaved ice|ramune|sunscreen|chirashi|nigiri|tuna|salmon|shrimp|squid|octopus|scallop|sea urchin|sea eel|chocolate|chewing gum|hard candy|sweets|change of clothes)$/;
/** Things someone pays for here. Everything at these prices is cheap, so only small things. */
const SOLD: Record<string, string[]> = {
  konbini: ['水', 'お茶', 'コーラ', 'ジュース', 'コーヒー', '牛乳', 'ビール', '雑誌', 'マスク', 'ティッシュ', '電池', '歯ブラシ', '傘', '食パン', 'パン', 'メロンパン', 'カレーパン', 'あんパン', '肉まん', '唐揚げ', 'おでん', 'ポテトチップス', 'チョコレート', 'クッキー', 'せんべい', '飴', 'ガム', 'お菓子', 'カップ麺', 'ラーメン', '焼きそば', 'うどん', '味噌汁', 'おにぎり', 'サンドイッチ', 'サラダ', 'お弁当', '寿司', 'そば', 'アイスクリーム', '氷', '冷凍食品'],
  sushi: ['まぐろ', 'サーモン', 'えび', 'いか', 'たこ', 'ほたて', 'うに', 'あなご', 'お酒'],
  'hotel-reception': ['水', 'お茶', 'コーラ', 'コーヒー', 'ジュース'],
  'gym-reception': ['タオル', 'プロテイン', 'スポーツドリンク'],
  beach: ['かき氷', '焼きそば', 'ラムネ'],
};
/** Things staff here offer you, and how to say them in English after “Would you like”. */
const OFFERED: Record<string, [id: string, en: string][]> = {
  konbini: [['袋', 'a bag'], ['レシート', 'the receipt'], ['お箸', 'chopsticks']],
  sushi: [['おしぼり', 'a hot towel'], ['お箸', 'chopsticks'], ['わさび', 'wasabi'], ['ガリ', 'pickled ginger'], ['醤油', 'soy sauce']],
  'hotel-reception': [['地図', 'a map']],
  'hotel-bathroom': [['バスタオル', 'a bath towel'], ['歯ブラシ', 'a toothbrush']],
  'hotel-breakfast': [['スプーン', 'a spoon'], ['フォーク', 'a fork'], ['ナプキン', 'a napkin']],
  'gym-reception': [['申込書', 'a form'], ['タオル', 'a towel']],
  'gym-locker': [['バスタオル', 'a bath towel']],
  beach: [['ライフジャケット', 'a life jacket'], ['浮き輪', 'a float ring']],
};

/** The English for a word, without notes or other meanings. */
const en = (id: string) => WORD_BY_ID.get(id)!.en.split(' / ')[0]!.replace(/ \(.*?\)/g, '');
const jp = (id: string) => WORD_BY_ID.get(id)!.jp;
const plural = (x: string) => /[^s]s$/.test(x);
const isAre = (x: string) => (plural(x) ? 'are' : 'is');
/** “Is there a towel?”, “Is there any water?”, “Are there any socks?” */
const thereIs = (x: string) => (plural(x) ? `are there any ${x}?` : MASS.test(x) ? `is there any ${x}?` : `is there ${/^[aeiou]/.test(x) ? 'an' : 'a'} ${x}?`);
/** Only nouns can go before です or が. */
const noun = (id: string) => !ABSTRACT.has(id) && !/(ます|です|ください)$/.test(id);

/** What's on each section, and the sections that are just a name. */
const itemsOf = (s: Scene) => [...new Set(s.shelves.flatMap((x) => x.words))].filter(noun);
const placesOf = (s: Scene) => [...new Set([...itemsOf(s), ...s.shelves.map((x) => x.title).filter(noun)])];

/** これは何ですか, with a picture: it's this, not the other things in the room. */
function whatIsThis(s: Scene): Exchange[] {
  const things = itemsOf(s).filter((id) => !PEOPLE.has(id));
  const asks = '何[なん] asks “what”';
  return things.map((id) => ({
    q: line('これ は 何[なん] です か', 'what is this?'),
    picture: id,
    right: [right([jp(id), en(id)])],
    wrong: [
      ...things.filter((o) => o !== id).map((o) => bad(`not-${o}`, `${jp(o)} です`, `${en(o)}.`, `The picture shows ${jp(id)} (${en(id)}), not ${jp(o)}.`)),
      yesTo(asks, [jp(id), en(id)]),
      ...unrelated(asks, ['price', 'clock']),
    ],
  }));
}

/** Xはありますか / Xはいますか: things are there, people are. */
function isThere(s: Scene): Exchange[] {
  return placesOf(s).filter((id) => !NOT_THERE.has(id)).map((id) => {
    const person = PEOPLE.has(id);
    const [v, other] = person ? ['い', 'あり'] : ['あり', 'い'];
    const why = person ? 'People use います. あります is for things and places.' : 'Things use あります. います is for people and animals.';
    const x = en(id);
    return {
      q: line(`${jp(id)} は ${v}ます か`, person ? `is the ${x} here?` : thereIs(x)),
      right: [line(`はい、 ${v}ます`, person ? 'yes, they are.' : 'yes, there is.'), line(`いいえ、 ${v}ません`, person ? 'no, they aren’t.' : 'no, there isn’t.')],
      wrong: [
        bad('clash', `はい、 ${v}ません`, person ? 'yes, they aren’t.' : 'yes, there isn’t.', CLASH_YES),
        bad('clash', `いいえ、 ${v}ます`, person ? 'no, they are.' : 'no, there is.', CLASH_NO),
        bad('verb', `はい、 ${other}ます`, person ? 'yes, there is (a thing).' : 'yes, there is (a person).', why),
        bad('verb', `いいえ、 ${other}ません`, person ? 'no, there isn’t (a thing).' : 'no, there isn’t (a person).', why),
      ],
    };
  });
}

/** Xはどこですか: over there, or by the section it's in. */
function whereIs(s: Scene): Exchange[] {
  const asks = 'どこ asks “where”';
  return placesOf(s).map((id) => {
    const sections = s.shelves.filter((x) => x.words.includes(id) && x.title !== id && noun(x.title));
    return {
      q: line(`${jp(id)} は どこ です か`, `where ${isAre(en(id))} the ${en(id)}?`),
      right: [right(['あそこ', 'it’s over there']), ...sections.map((x) => right([`${jp(x.title)} の 近[ちか]く`, `it’s near the ${/^[A-Z]+$/.test(en(x.title)) ? en(x.title) : x.name.toLowerCase()}`]))],
      wrong: [...unrelated(asks, ['clock', 'price', 'people']), yesTo(asks, ['あそこ', 'it’s over there'])],
    };
  });
}

/** Xはいくらですか, for things sold here. */
function price(s: Scene): Exchange[] {
  return (SOLD[s.id] ?? []).map((id) => ({
    q: line(`${jp(id)} は いくら です か`, `how much ${isAre(en(id))} the ${en(id)}?`),
    right: SHORT.price.map(right),
    wrong: unrelated('いくら asks “how much”', ['count', 'clock', 'people', 'place']),
  }));
}

/** Xはいりますか: staff offering something. いります (need) is easy to mix up with います and あります. */
function offered(s: Scene): Exchange[] {
  const why = 'いります asks if you need it. あります only says something is there.';
  return (OFFERED[s.id] ?? []).map(([id, x]) => ({
    q: line(`${jp(id)} は いります か`, `would you like ${x}?`),
    right: [line('はい、 お願[ねが]いします', 'yes, please.'), line('いいえ、 大丈夫[だいじょうぶ]です', 'no, I’m fine.')],
    wrong: [
      bad('there', 'はい、 あります', 'yes, there is.', why),
      bad('there', 'いいえ、 ありません', 'no, there isn’t.', why),
      bad('person', 'はい、 います', 'yes, they are here.', 'います is for people being somewhere. いります asks if you need it.'),
      bad('thing', `${jp(id)} です`, `it’s ${x.replace(/^(a|the|some) /, '')}.`, 'いります asks if you need it, but this says what it is.'),
    ],
  }));
}

const KINDS: [string, (s: Scene) => Exchange[]][] = [
  ['what', whatIsThis],
  ['there', isThere],
  ['where', whereIs],
  ['price', price],
  ['offer', offered],
];

/** For each scene, its question patterns that have anything to ask. */
export const SCENE_PATTERNS = new Map<string, Pattern[]>(
  PLACES.flatMap((p) => p.scenes).map((s) => [
    s.id,
    KINDS.filter(([, make]) => make(s).length).map(([kind, make]): Pattern => ({ id: `${s.id}:${kind}`, all: () => make(s) })),
  ]),
);
export const SCENE_PATTERN_IDS = new Set([...SCENE_PATTERNS.values()].flat().map((p) => p.id));
