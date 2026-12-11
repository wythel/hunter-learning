// 英文聽句題庫（小一程度：Dolch/Fry 一年級高頻字 + 日常名詞）。
// en 不放句尾標點，單字之間以單一空白分隔（遊戲依空白切成字卡）。
// 刻意避開人名等專有名詞：字卡一律轉小寫（除了 I），大寫字首會洩漏「這是第一個字」。
// 每句 5–6 字。
export const SENTENCES = [
  { en: 'I go to school today',     zh: '我今天去上學' },
  { en: 'The cat is on the bed',    zh: '貓在床上' },
  { en: 'I like to eat cake',       zh: '我喜歡吃蛋糕' },
  { en: 'Can you help me now',      zh: '你現在可以幫我嗎' },
  { en: 'We play in the park',      zh: '我們在公園玩' },
  { en: 'The dog can run fast',     zh: '這隻狗跑得很快' },
  { en: 'I have a red hat',         zh: '我有一頂紅帽子' },
  { en: 'My dad is very tall',      zh: '我爸爸很高' },
  { en: 'Look at the big tree',     zh: '看那棵大樹' },
  { en: 'I see two little birds',   zh: '我看到兩隻小鳥' },
  { en: 'The fish is in the water', zh: '魚在水裡' },
  { en: 'I want to play with you',  zh: '我想和你一起玩' },
  { en: 'Where is my blue ball',    zh: '我的藍色球在哪裡' },
  { en: 'She can sing a song',      zh: '她會唱一首歌' },
  { en: 'It is a sunny day',        zh: '今天是晴天' },
  { en: 'I like my new book',       zh: '我喜歡我的新書' },
  { en: 'The frog can jump high',   zh: '青蛙可以跳很高' },
  { en: 'Mom and I go home',        zh: '媽媽和我回家' },
  { en: 'Do you like ice cream',    zh: '你喜歡冰淇淋嗎' },
  { en: 'He is in the car',         zh: '他在車子裡' },
  { en: 'I see a big brown dog', zh: '我看到一隻棕色大狗' },
  { en: 'The sun is in the sky', zh: '太陽在天空中' },
  { en: 'Can I have some water', zh: '我可以喝點水嗎' },
  { en: 'My mom likes to cook', zh: '我媽媽喜歡煮飯' },
  { en: 'The pig is in the mud', zh: '豬在泥巴裡' },
  { en: 'I can ride my bike', zh: '我會騎腳踏車' },
  { en: 'We go to the zoo', zh: '我們去動物園' },
  { en: 'Where is the black cat', zh: '黑貓在哪裡' },
  { en: 'I have a little brother', zh: '我有一個弟弟' },
  { en: 'The bird is in the tree', zh: '鳥在樹上' },
  { en: 'Please open the door now', zh: '請現在打開門' },
  { en: 'I like to play ball', zh: '我喜歡玩球' },
  { en: 'She has a pink dress', zh: '她有一件粉紅色洋裝' },
  { en: 'The book is on the desk', zh: '書在書桌上' },
  { en: 'I eat an apple every day', zh: '我每天吃一顆蘋果' },
  { en: 'My friend is very nice', zh: '我的朋友人很好' },
  { en: 'Look at the yellow duck', zh: '看那隻黃色的鴨子' },
  { en: 'The baby is going to sleep', zh: '寶寶要睡覺了' },
  { en: 'I can count to ten', zh: '我會數到十' },
  { en: 'We like to go swimming', zh: '我們喜歡去游泳' },
  { en: 'It is time for bed', zh: '該睡覺了' },
  { en: 'The car is very fast', zh: '這台車很快' },
  { en: 'I want a green apple', zh: '我想要一顆綠蘋果' },
  { en: 'Do you have a pet', zh: '你有養寵物嗎' },
  { en: 'My cat likes to sleep', zh: '我的貓喜歡睡覺' },
  { en: 'Look at the pretty flower', zh: '看那朵漂亮的花' },
  { en: 'He is my best friend', zh: '他是我最好的朋友' },
  { en: 'The moon is so big', zh: '月亮好大' },
  { en: 'Can we go out to play', zh: '我們可以出去玩嗎' },
  { en: 'The pig can see the cow', zh: '小豬看得到牛' },
];

// 後備干擾字：句中單字查不到相近字時，從這裡補。
export const FILLER_WORDS = [
  'cat', 'dog', 'run', 'big', 'red', 'sun', 'egg', 'cup', 'hat', 'pen',
  'tree', 'book', 'fish', 'jump', 'blue', 'milk', 'ball', 'cake', 'door', 'bird',
];

// 句子 → 字卡用的字串陣列。除了 I 之外一律小寫。
export function toWords(sentence) {
  return sentence.split(' ').map(w => (w === 'I' ? w : w.toLowerCase()));
}
