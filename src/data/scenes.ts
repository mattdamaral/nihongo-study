// The places in the Scenes tab. A place has one scene or several, such as the rooms of a hotel.
// A place without scenes shows as "Soon". Opening one takes its scenes here and a drawing of each in src/art.

export interface Shelf {
  /** Unique within its scene. */
  id: string;
  name: string;
  /** Id of the word for the shelf itself. It can also be one of the things on it. */
  title: string;
  /** Word ids of the things on it, in the order the panel goes through them. */
  words: string[];
}

export interface Scene {
  /** Used in the address, so unique across all places. */
  id: string;
  name: string;
  jp: string;
  shelves: Shelf[];
}

export interface Place {
  id: string;
  name: string;
  jp: string;
  about: string;
  scenes: Scene[];
}

export const PLACES: Place[] = [
  {
    id: 'konbini',
    name: 'Convenience store',
    jp: 'コンビニ',
    about: 'Drinks, snacks, hot food and the register',
    scenes: [
      {
        id: 'konbini',
        name: 'Convenience store',
        jp: 'コンビニ',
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
    ],
  },
  {
    id: 'sushi',
    name: 'Sushi restaurant',
    jp: '寿司屋[すしや]',
    about: 'The counter, the menu and the kitchen',
    scenes: [
      {
        id: 'sushi',
        name: 'Sushi restaurant',
        jp: '寿司屋[すしや]',
        shelves: [
          { id: 'kitchen', name: 'Kitchen', title: 'キッチン', words: ['冷蔵庫', '鍋', 'ご飯', '海苔', 'まな板', '包丁'] },
          { id: 'dishes', name: 'Tableware', title: '食器', words: ['湯のみ', 'グラス', 'お椀', 'お皿', 'お盆'] },
          { id: 'menu', name: 'Menu', title: 'メニュー', words: ['おすすめ', 'おまかせ', '握り', '巻き寿司', 'ちらし寿司'] },
          { id: 'counter', name: 'Counter', title: 'カウンター', words: ['板前', 'お酒', '椅子'] },
          { id: 'toppings', name: 'Sushi toppings', title: 'ネタ', words: ['まぐろ', 'サーモン', 'えび', 'いか', 'たこ', 'ほたて', 'うに', 'あなご'] },
          { id: 'table', name: 'Table', title: 'テーブル', words: ['おしぼり', 'お箸', 'わさび', 'ガリ', '醤油'] },
          { id: 'entrance', name: 'Entrance', title: '入口', words: ['のれん', '提灯', '看板', 'ドア'] },
        ],
      },
    ],
  },
  {
    id: 'hotel',
    name: 'Hotel',
    jp: 'ホテル',
    about: 'Check-in, your room, laundry and breakfast',
    scenes: [
      {
        id: 'hotel-reception',
        name: 'Reception',
        jp: '受付[うけつけ]',
        shelves: [
          { id: 'desk', name: 'Front desk', title: 'フロント', words: ['スタッフ', 'パスポート', '鍵', 'ベル', '電話', 'パソコン'] },
          { id: 'vending', name: 'Vending machine', title: '自動販売機', words: ['水', 'お茶', 'コーラ', 'コーヒー', 'ジュース', 'お金'] },
          { id: 'lobby', name: 'Lobby', title: 'ロビー', words: ['地図', '時計', 'ソファ', 'テーブル', '新聞', '花', 'スーツケース'] },
        ],
      },
      {
        id: 'hotel-room',
        name: 'Guest room',
        jp: '部屋[へや]',
        shelves: [
          { id: 'desk', name: 'Desk', title: '机', words: ['ランプ', 'テレビ', 'リモコン', 'ケトル', 'コンセント'] },
          { id: 'closet', name: 'Closet', title: 'クローゼット', words: ['服', 'ハンガー', '金庫', 'スリッパ'] },
          { id: 'bed', name: 'Bed', title: 'ベッド', words: ['枕', '布団', '毛布', '浴衣'] },
          { id: 'window', name: 'Window', title: '窓', words: ['カーテン', 'エアコン'] },
        ],
      },
      {
        id: 'hotel-bathroom',
        name: 'Bathroom',
        jp: 'バスルーム',
        shelves: [
          { id: 'bath', name: 'Bath', title: 'お風呂', words: ['シャワー', 'シャンプー', 'リンス', 'ボディソープ', 'お湯'] },
          { id: 'sink', name: 'Sink', title: '洗面台', words: ['鏡', '石鹸', 'コップ', '歯ブラシ', '歯磨き粉', 'ドライヤー'] },
          { id: 'toilet', name: 'Toilet', title: 'トイレ', words: ['ボタン', 'トイレットペーパー'] },
          { id: 'towels', name: 'Towels', title: 'タオル', words: ['バスタオル', 'ハンドタオル', 'バスマット'] },
        ],
      },
      {
        id: 'hotel-laundry',
        name: 'Laundry room',
        jp: 'ランドリー',
        shelves: [
          { id: 'machines', name: 'Coin laundry', title: 'コインランドリー', words: ['洗濯機', '乾燥機', '小銭'] },
          { id: 'shelf', name: 'Shelf', title: '棚', words: ['洗剤', '柔軟剤', 'アイロン'] },
          { id: 'clothes', name: 'Clothes to wash', title: '洗濯物', words: ['シャツ', 'ズボン', '靴下', 'かご'] },
        ],
      },
      {
        id: 'hotel-breakfast',
        name: 'Breakfast area',
        jp: '朝食[ちょうしょく]',
        shelves: [
          { id: 'buffet', name: 'Buffet', title: 'バイキング', words: ['ご飯', '味噌汁', '果物', '卵', 'ソーセージ', '魚', '納豆'] },
          { id: 'bread', name: 'Bread', title: 'パン', words: ['トースター', '食パン', 'バター', 'ジャム'] },
          { id: 'drinks', name: 'Drinks', title: '飲み物', words: ['ジュース', '牛乳', 'コーヒー', '紅茶'] },
          { id: 'table', name: 'Table', title: 'テーブル', words: ['ナプキン', 'フォーク', 'ナイフ', 'スプーン'] },
        ],
      },
      {
        id: 'hotel-hallway',
        name: 'Hallway',
        jp: '廊下[ろうか]',
        shelves: [
          { id: 'elevator', name: 'Elevator', title: 'エレベーター', words: ['階', '上', '下'] },
          { id: 'door', name: 'Room', title: '部屋', words: ['部屋番号', 'カードキー', '起こさないでください'] },
          { id: 'ice', name: 'Ice machine', title: '製氷機', words: ['氷', '電子レンジ'] },
          { id: 'stairs', name: 'Stairs', title: '階段', words: ['非常口', '消火器'] },
        ],
      },
    ],
  },
  {
    id: 'gym',
    name: 'Gym',
    jp: 'ジム',
    about: 'Weights, machines, cardio and the locker room',
    scenes: [
      {
        id: 'gym-reception',
        name: 'Reception',
        jp: '受付[うけつけ]',
        shelves: [
          { id: 'gate', name: 'Entrance', title: '入口', words: ['自動ドア', 'マット', 'ゲート'] },
          { id: 'desk', name: 'Front desk', title: '受付', words: ['スタッフ', 'パソコン', '会員証', '申込書'] },
          { id: 'shop', name: 'Kiosk', title: '売店', words: ['タオル', 'プロテイン', 'スポーツドリンク'] },
          { id: 'lounge', name: 'Waiting area', title: 'ソファ', words: ['観葉植物', '雑誌', '水筒'] },
        ],
      },
      {
        id: 'gym-weights',
        name: 'Weights',
        jp: '筋[きん]トレ',
        shelves: [
          { id: 'rack', name: 'Power rack', title: 'パワーラック', words: ['バーベル', 'プレート', 'ベンチ'] },
          { id: 'machine', name: 'Cable machine', title: 'マシン', words: ['懸垂', 'ロープ', '重り'] },
          { id: 'dumbbells', name: 'Dumbbells', title: 'ダンベル', words: ['ダンベル', 'ケトルベル'] },
          { id: 'break', name: 'Break', title: '休憩', words: ['水筒', 'タオル', '手袋'] },
        ],
      },
      {
        id: 'gym-cardio',
        name: 'Cardio',
        jp: '有酸素[ゆうさんそ]',
        shelves: [
          { id: 'treadmills', name: 'Treadmills', title: 'ランニングマシン', words: ['ランニングマシン', '画面', 'イヤホン'] },
          { id: 'wall', name: 'Window wall', title: '窓', words: ['テレビ', '時計', '扇風機'] },
          { id: 'bikes', name: 'Bikes', title: 'エアロバイク', words: ['エアロバイク', 'クロストレーナー', 'ペダル'] },
          { id: 'mats', name: 'Stretching', title: 'ストレッチ', words: ['ヨガマット', 'フォームローラー', 'バランスボール'] },
        ],
      },
      {
        id: 'gym-locker',
        name: 'Locker room',
        jp: '更衣室[こういしつ]',
        shelves: [
          { id: 'lockers', name: 'Lockers', title: 'ロッカー', words: ['ロッカー', '鍵', 'バスタオル'] },
          { id: 'shower', name: 'Showers', title: 'シャワー', words: ['シャンプー', 'ボディソープ'] },
          { id: 'sink', name: 'Sinks', title: '洗面台', words: ['鏡', 'ドライヤー', 'くし', '体重計'] },
          { id: 'bench', name: 'Bench', title: 'ベンチ', words: ['着替え', '運動靴', 'かご'] },
        ],
      },
    ],
  },
  {
    id: 'beach',
    name: 'Beach',
    jp: 'ビーチ',
    about: 'The sea, the sand and the beach hut',
    scenes: [
      {
        id: 'beach',
        name: 'Beach',
        jp: 'ビーチ',
        shelves: [
          { id: 'sea', name: 'Sea', title: '海', words: ['ヨット', 'ブイ', '波', '浮き輪'] },
          { id: 'lifeguard', name: 'Lifeguard stand', title: '監視台', words: ['旗', 'ライフガード', '双眼鏡', '救急箱'] },
          { id: 'hut', name: 'Beach hut', title: '海の家', words: ['メニュー', 'かき氷', '焼きそば', 'ラムネ'] },
          { id: 'parasols', name: 'Beach umbrellas', title: 'パラソル', words: ['ビーチチェア', 'タオル', 'サングラス', '日焼け止め', '帽子'] },
          { id: 'sand', name: 'Sand', title: '砂浜', words: ['砂の城', 'バケツ', 'スコップ', 'ビーチボール', '貝殻'] },
          { id: 'showers', name: 'Showers', title: 'シャワー', words: ['更衣室', '水着', 'サンダル'] },
          { id: 'rental', name: 'Rentals', title: 'レンタル', words: ['サーフボード', 'カヤック', 'パドル', 'ライフジャケット'] },
        ],
      },
    ],
  },
  { id: 'station', name: 'Train station', jp: '駅[えき]', about: 'Tickets, gates and platforms', scenes: [] },
  { id: 'airport', name: 'Airport', jp: '空港[くうこう]', about: 'Luggage, passport and boarding', scenes: [] },
  { id: 'supermarket', name: 'Supermarket', jp: 'スーパー', about: 'Fruit, vegetables, meat and fish', scenes: [] },
];

export const SCENES = PLACES.flatMap((p) => p.scenes);
export const SCENE_BY_ID = new Map(SCENES.map((s) => [s.id, s]));
export const placeOf = (s: Scene) => PLACES.find((p) => p.scenes.includes(s))!;
