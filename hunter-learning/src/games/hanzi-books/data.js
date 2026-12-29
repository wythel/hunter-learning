// 認字小書題庫。文字家長審過，一字不改。每本書只用當關為止學過的字（測試守著）。
// say：學新字時唸的口語例子，用小朋友已經會說的話把字和意思連起來。
// 插圖在 public/hanzi/<id>/p<n>.webp（p0 封面）；還沒畫的關卡 art: false，直接用 emoji。
const char = (c, say) => ({ char: c, say });
const page = (text, emoji) => ({ text, emoji });

export const LEVELS = [
  {
    id: 'h1', number: 1, title: '我有大狗', emoji: '🐕', art: true,
    pokemon: { id: 4, name: '小火龍' },
    chars: [char('我', '我們的我'), char('有', '有沒有的有'), char('大', '大小的大'), char('狗', '小狗的狗')],
    pages: [
      page('狗。', '🐕'),
      page('大狗。', '🐕'),
      page('我有狗。', '👦🐕'),
      page('我有大狗！', '👦🐕'),
      page('大狗有我！', '🐕👦'),
    ],
  },
  {
    id: 'h2', number: 2, title: '我是我', emoji: '🐈', art: false,
    pokemon: { id: 7, name: '傑尼龜' },
    chars: [char('小', '大小的小'), char('貓', '小貓的貓'), char('不', '不要的不'), char('是', '是不是的是')],
    pages: [
      page('我有小貓。', '👦🐈'),
      page('小貓不大。', '🐈'),
      page('大狗不小。', '🐕'),
      page('小貓不是狗。', '🐈'),
      page('大狗不是貓。', '🐕'),
      page('我不是貓，我不是狗。', '🐈👦🐕'),
      page('我是我！', '👦'),
    ],
  },
  {
    id: 'h3', number: 3, title: '大狗不來', emoji: '🐶', art: false,
    pokemon: { id: 133, name: '伊布' },
    chars: [char('你', '你好的你'), char('好', '好吃的好'), char('來', '過來的來'), char('看', '看書的看')],
    pages: [
      page('你好，小貓！', '👋🐈'),
      page('你好，大狗！', '👋🐕'),
      page('來，你看我！', '👦'),
      page('小貓來看我。', '🐈👦'),
      page('大狗不來。', '🐕'),
      page('你看！大狗有小狗！', '🐕🐶'),
      page('小狗好小！小狗，你好！', '🐶👋'),
    ],
  },
  {
    id: 'h4', number: 4, title: '小貓不在家', emoji: '🏠', art: false,
    pokemon: { id: 143, name: '卡比獸' },
    chars: [char('爸', '爸爸的爸'), char('媽', '媽媽的媽'), char('在', '在家的在'), char('家', '回家的家')],
    pages: [
      page('爸爸在家，媽媽在家。', '👨👩🏠'),
      page('大狗在家。', '🐕🏠'),
      page('小貓不在！', '❓'),
      page('媽媽來看，小貓不在。', '👩❓'),
      page('爸爸來看，小貓不在。', '👨❓'),
      page('大狗，你來看！', '🐕'),
      page('小貓在大狗家！', '🐈🐕'),
    ],
  },
  {
    id: 'h5', number: 5, title: '我們去吃魚', emoji: '🐟', art: false,
    pokemon: { id: 149, name: '快龍' },
    chars: [char('們', '我們的們'), char('去', '出去的去'), char('吃', '吃飯的吃'), char('魚', '小魚的魚')],
    pages: [
      page('爸爸媽媽，我們去吃魚！', '👨👩👦🐟'),
      page('小貓不去，小貓在家。', '🐈🏠'),
      page('你們看，大魚！', '🐟'),
      page('爸爸吃大魚，我吃小魚。', '👨🐟👦'),
      page('小魚不在！', '🍽️❓'),
      page('爸爸不吃小魚，媽媽不吃小魚。', '👨👩'),
      page('你們看！小貓在吃魚！', '🐈🐟'),
    ],
  },
];

const HAN = /\p{Script=Han}/u;
export const isHan = (c) => HAN.test(c);
export const hanziOf = (text) => [...text].filter(isHan);

// 到這一關為止學過的字（含這一關）
export function knownChars(levelId) {
  const at = LEVELS.findIndex(l => l.id === levelId);
  return LEVELS.slice(0, at + 1).flatMap(l => l.chars.map(c => c.char));
}

// 排句子用的短句：書裡的句子從標點切開，只留 3–6 個字的，字卡才不會多到排不下
export function clausesOf(level) {
  const parts = level.pages.flatMap(p => p.text.split(/[，。！？]/)).map(s => s.trim());
  return [...new Set(parts)].filter(s => s.length >= 3 && s.length <= 6);
}

export const pageImage = (levelId, n) => `${import.meta.env.BASE_URL}hanzi/${levelId}/p${n}.webp`;
