// The places in the Scenes tab. A place without shelves shows as "Soon".
// Opening one takes its shelves here and a drawing in src/art (see konbini.ts).

export interface Shelf {
  id: string;
  name: string;
  /** Id of the word for the shelf itself. It can also be one of the things on it. */
  title: string;
  /** Word ids of the things on it, in the order the panel goes through them. */
  words: string[];
}

export interface Scene {
  id: string;
  name: string;
  jp: string;
  about: string;
  shelves: Shelf[];
}

export const SCENES: Scene[] = [
  {
    id: 'konbini',
    name: 'Convenience store',
    jp: 'コンビニ',
    about: 'Drinks, snacks, hot food and the register',
    shelves: [
      { id: 'drinks', name: 'Drinks', title: '飲み物', words: ['水', 'お茶', 'コーラ', 'ジュース', 'コーヒー', '牛乳', 'ビール'] },
      { id: 'daily', name: 'Everyday items', title: '日用品', words: ['雑誌', 'マスク', 'ティッシュ', '電池', '歯ブラシ', '傘'] },
      { id: 'bread', name: 'Bread', title: 'パン', words: ['食パン', 'パン', 'メロンパン', 'カレーパン', 'あんパン'] },
      { id: 'atm', name: 'Cash & copies', title: 'ATM', words: ['カード', '現金', 'コピー機', 'ゴミ箱'] },
      { id: 'register', name: 'Register', title: 'レジ', words: ['肉まん', '唐揚げ', 'おでん', 'レジ', '店員', 'レシート', 'お箸', '袋'] },
      { id: 'snacks', name: 'Snacks', title: 'お菓子', words: ['ポテトチップス', 'チョコレート', 'クッキー', 'せんべい', '飴', 'ガム', 'お菓子'] },
      { id: 'noodles', name: 'Instant noodles', title: 'カップ麺', words: ['カップ麺', 'ラーメン', '焼きそば', 'うどん', '味噌汁'] },
      { id: 'bento', name: 'Bento', title: 'お弁当', words: ['おにぎり', 'サンドイッチ', 'サラダ', 'お弁当', '寿司', 'そば'] },
      { id: 'frozen', name: 'Frozen food', title: '冷凍食品', words: ['アイスクリーム', '氷', '冷凍食品'] },
    ],
  },
  { id: 'hotel', name: 'Hotel', jp: 'ホテル', about: 'Check-in, your room and breakfast', shelves: [] },
  { id: 'restaurant', name: 'Restaurant', jp: 'レストラン', about: 'The table, the menu and the food', shelves: [] },
  { id: 'station', name: 'Train station', jp: '駅[えき]', about: 'Tickets, gates and platforms', shelves: [] },
  { id: 'airport', name: 'Airport', jp: '空港[くうこう]', about: 'Luggage, passport and boarding', shelves: [] },
  { id: 'supermarket', name: 'Supermarket', jp: 'スーパー', about: 'Fruit, vegetables, meat and fish', shelves: [] },
];

export const SCENE_BY_ID = new Map(SCENES.map((s) => [s.id, s]));
