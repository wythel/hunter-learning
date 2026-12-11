// 閱讀小書題庫：Ben, Mia & Pip 系列（PM Level 3）。
// b1/b2/b3/b5/b6 是家長自己做的書——文字照原書 PDF 一字不改（含彎引號與換行），插圖從 PDF 抽出。
// b4 是補缺號寫的（家長審過文字），插圖用 Higgsfield nano_banana_3、以 b1/b2/b6 的角色圖當參考生成；
// 兩種都放在 public/reading/<id>/p<n>.webp（p0 封面、p1–p15 故事頁）。
//
// 題目：choice 的 pages 是答案所在的那一頁；order 的 pages 是三頁的正確先後。
// textOnly = 只看插圖答不出來、要讀了文字才知道（每本至少一題）。
import { normalizeWord } from '../../utils/readingLog';

export const ORDER_PROMPT = 'What happened first, next, and last?';

const order = (id, pages) => ({ id, type: 'order', prompt: ORDER_PROMPT, textOnly: false, pages });
const choice = (id, prompt, page, textOnly, options) => ({
  id, type: 'choice', prompt, textOnly, pages: [page],
  options: options.map(([oid, emoji, label]) => ({ id: oid, emoji, label })),
  answer: options[0][0],                       // 第一個是正解；畫面上會洗牌
});

export const BOOKS = [
  {
    id: 'b1', number: 1, level: 3, title: 'Where Is Pip?',
    pages: [
      { lines: ['“Come here, Pip!”', 'said Ben.'], emoji: '🐶' },
      { lines: ['“We can go to the park.”'], emoji: '🌳' },
      { lines: ['But Pip did not come.'], emoji: '🤔' },
      { lines: ['“Where is Pip?”', 'said Ben.'], emoji: '❓' },
      { lines: ['Ben looks in the box.', 'No Pip!'], emoji: '📦' },
      { lines: ['Ben looks in the bed.', 'No Pip!'], emoji: '🛏️' },
      { lines: ['Ben looks in the tub.', 'No Pip!'], emoji: '🛁' },
      { lines: ['Ben looks in the car.', 'No Pip!'], emoji: '🚗' },
      { lines: ['“Mia, can you help me?”', 'said Ben.'], emoji: '👦' },
      { lines: ['“Yes, I can help,” said Mia.'], emoji: '👧' },
      { lines: ['Mia looks under the table.', 'No Pip!'], emoji: '🪑' },
      { lines: ['Then Ben and', 'Mia hear a sound.'], emoji: '👂' },
      { lines: ['“Woof! Woof!”'], emoji: '🐕' },
      { lines: ['Pip is in the bag with the ball!'], emoji: '👜' },
      { lines: ['“Silly Pip!”', 'said Ben.', '“Now we can go to the park!”'], emoji: '😄' },
    ],
    questions: [
      choice('q1', 'Where did Ben look first?', 5, true,
        [['box', '📦', 'in the box'], ['bed', '🛏️', 'in the bed'], ['car', '🚗', 'in the car']]),
      choice('q2', 'Who helped Ben look for Pip?', 10, false,
        [['mia', '👧', 'Mia'], ['mom', '👩', 'Mom'], ['cat', '🐱', 'the cat']]),
      choice('q3', 'Where was Pip?', 14, false,
        [['bag', '👜', 'in the bag'], ['tub', '🛁', 'in the tub'], ['table', '🪑', 'under the table']]),
      order('q4', [4, 10, 14]),
    ],
  },
  {
    id: 'b2', number: 2, level: 3, title: 'Mia Can Help',
    pages: [
      { lines: ['It is time for dinner.'], emoji: '🍲' },
      { lines: ['Mom is busy.', 'Mom is very busy.'], emoji: '👩‍🍳' },
      { lines: ['“I can help,” said Mia.'], emoji: '👧' },
      { lines: ['Mia gets the cups.'], emoji: '☕' },
      { lines: ['One, two, three, four cups.'], emoji: '☕' },
      { lines: ['Mia gets the plates.'], emoji: '🍽️' },
      { lines: ['One, two, three, four plates.'], emoji: '🍽️' },
      { lines: ['Mia gets the spoons.'], emoji: '🥄' },
      { lines: ['One, two, three, four spoons.'], emoji: '🥄' },
      { lines: ['“Woof!”', 'said Pip.'], emoji: '🐶' },
      { lines: ['Pip wants a plate too!'], emoji: '🐕' },
      { lines: ['Mia gets a little bowl for Pip.'], emoji: '🥣' },
      { lines: ['“Here you are, Mom.', 'Here you are, Pip.”'], emoji: '🍽️' },
      { lines: ['“Thank you, Mia!”', 'said Mom.'], emoji: '🤗' },
      { lines: ['“You are a big help!”'], emoji: '⭐' },
    ],
    questions: [
      choice('q1', 'What did Mia get first?', 4, true,
        [['cups', '☕', 'the cups'], ['plates', '🍽️', 'the plates'], ['spoons', '🥄', 'the spoons']]),
      choice('q2', 'What did Mia get for Pip?', 12, false,
        [['bowl', '🥣', 'a little bowl'], ['plate', '🍽️', 'a plate'], ['bone', '🦴', 'a bone']]),
      choice('q3', 'Who said, “Thank you, Mia”?', 14, true,
        [['mom', '👩', 'Mom'], ['ben', '👦', 'Ben'], ['pip', '🐶', 'Pip']]),
      order('q4', [2, 6, 13]),
    ],
  },
  {
    id: 'b3', number: 3, level: 3, title: 'Up, Up, Up',
    pages: [
      { lines: ['It is a windy day.'], emoji: '🌬️' },
      { lines: ['Mia has a new kite.', 'It is red and yellow.'], emoji: '🪁' },
      { lines: ['Mia and Dad go to the park.'], emoji: '🌳' },
      { lines: ['Mia runs and runs.'], emoji: '🏃‍♀️' },
      { lines: ['The kite goes up.'], emoji: '🪁' },
      { lines: ['Up, up, up it goes!'], emoji: '⬆️' },
      { lines: ['“Look at my kite, Dad!”', 'said Mia.'], emoji: '👧' },
      { lines: ['Then the wind', 'blows and blows.'], emoji: '💨' },
      { lines: ['The kite goes', 'down, down, down.'], emoji: '⬇️' },
      { lines: ['Oh no!', 'The kite is in the tree.'], emoji: '🌳' },
      { lines: ['“Dad! Dad! Come', 'and help me!”'], emoji: '🙋‍♀️' },
      { lines: ['Dad looks up at the tree.'], emoji: '👨' },
      { lines: ['Dad jumps up and gets the kite.'], emoji: '🦘' },
      { lines: ['“Here is your kite,', 'Mia,” said Dad.'], emoji: '🪁' },
      { lines: ['“Thank you, Dad!”', 'Up, up, up it goes again!'], emoji: '😄' },
    ],
    questions: [
      choice('q1', "What colors is Mia's kite?", 2, false,
        [['ry', '🔴🟡', 'red and yellow'], ['blue', '🔵', 'blue'], ['green', '🟢', 'green']]),
      choice('q2', 'Why did the kite come down?', 8, true,
        [['wind', '🌬️', 'The wind blew.'], ['rain', '🌧️', 'It rained.'], ['pip', '🐶', 'Pip pulled it.']]),
      choice('q3', 'Who got the kite out of the tree?', 13, false,
        [['dad', '👨', 'Dad'], ['mia', '👧', 'Mia'], ['ben', '👦', 'Ben']]),
      order('q4', [4, 10, 13]),
    ],
  },
  {
    id: 'b4', number: 4, level: 3, title: 'Will It Float?',
    pages: [
      { lines: ['Ben and Mia have a big tub of water.'], emoji: '🪣' },
      { lines: ['“Look at my pumpkin!”', 'said Ben.'], emoji: '🎃' },
      { lines: ['“It is big,” said Mia.', '“It will go down.”'], emoji: '👧' },
      { lines: ['Ben puts the pumpkin', 'in the water.'], emoji: '💧' },
      { lines: ['Oh! It did not go down.', 'The pumpkin floats!'], emoji: '🎃' },
      { lines: ['Mia gets a little rock.'], emoji: '🪨' },
      { lines: ['Mia puts the rock in the water.'], emoji: '💧' },
      { lines: ['Down, down, down it goes.'], emoji: '⬇️' },
      { lines: ['Ben gets a red apple.'], emoji: '🍎' },
      { lines: ['The apple floats too!'], emoji: '🍎' },
      { lines: ['Then Pip comes to the tub.'], emoji: '🐶' },
      { lines: ['Pip looks at the pumpkin.'], emoji: '👀' },
      { lines: ['Splash!', 'Pip jumps in the tub!'], emoji: '💦' },
      { lines: ['“Pip can float too!”', 'said Ben.'], emoji: '🐶' },
      { lines: ['“Silly Pip!', 'Now we are all wet!”'], emoji: '😂' },
    ],
    questions: [
      choice('q1', 'What did Mia think the pumpkin would do?', 3, true,
        [['down', '⬇️', 'go down'], ['float', '🛟', 'float'], ['pop', '💥', 'pop']]),
      choice('q2', 'What went down?', 8, false,
        [['rock', '🪨', 'the rock'], ['pumpkin', '🎃', 'the pumpkin'], ['apple', '🍎', 'the apple']]),
      choice('q3', 'Who jumped in the tub?', 13, false,
        [['pip', '🐶', 'Pip'], ['ben', '👦', 'Ben'], ['mia', '👧', 'Mia']]),
      order('q4', [4, 7, 13]),
    ],
  },
  {
    id: 'b5', number: 5, level: 3, title: 'The Snowman',
    pages: [
      { lines: ['Look!', 'It is snowing!'], emoji: '🌨️' },
      { lines: ['Ben and Mia put on', 'hats and mittens.'], emoji: '🧤' },
      { lines: ['They go out in the snow.'], emoji: '❄️' },
      { lines: ['Ben makes a big ball.'], emoji: '⚪' },
      { lines: ['Mia makes a little ball.'], emoji: '⚪' },
      { lines: ['The little ball goes', 'on the big ball.'], emoji: '⛄' },
      { lines: ['Here is a hat for the snowman.'], emoji: '🎩' },
      { lines: ['Here is a scarf.'], emoji: '🧣' },
      { lines: ['Here is a nose.'], emoji: '🥕' },
      { lines: ['“Look at our snowman!”', 'said Mia.'], emoji: '☃️' },
      { lines: ['Then Pip runs to the snowman.'], emoji: '🐶' },
      { lines: ['Oh no!', 'Pip has the nose!'], emoji: '🥕' },
      { lines: ['“Come back, Pip!”', 'said Ben.'], emoji: '👦' },
      { lines: ['Ben and Mia run and run.', 'Pip runs and runs.'], emoji: '🏃' },
      { lines: ['Pip is too fast.', 'Now the snowman has no nose!'], emoji: '⛄' },
    ],
    questions: [
      choice('q1', 'Who made the big ball?', 4, true,
        [['ben', '👦', 'Ben'], ['mia', '👧', 'Mia'], ['pip', '🐶', 'Pip']]),
      choice('q2', 'What went on the snowman first?', 7, true,
        [['hat', '🎩', 'a hat'], ['scarf', '🧣', 'a scarf'], ['nose', '🥕', 'a nose']]),
      choice('q3', 'What did Pip take?', 12, false,
        [['nose', '🥕', 'the nose'], ['hat', '🎩', 'the hat'], ['scarf', '🧣', 'the scarf']]),
      order('q4', [4, 10, 12]),
    ],
  },
  {
    id: 'b6', number: 6, level: 3, title: 'Zoom, Zoom!',
    pages: [
      { lines: ['Ben has a little red car.'], emoji: '🚗' },
      { lines: ['It is his best car.'], emoji: '⭐' },
      { lines: ['Ben pushes the car.', 'Zoom!'], emoji: '💨' },
      { lines: ['It goes on the rug.'], emoji: '🟫' },
      { lines: ['Zoom!', 'It goes under the bed.'], emoji: '🛏️' },
      { lines: ['Zoom!', 'It goes past the cat.'], emoji: '🐱' },
      { lines: ['“Stop, car, stop!”', 'said Ben.'], emoji: '✋' },
      { lines: ['Zoom!', 'It goes into the kitchen.'], emoji: '🍳' },
      { lines: ['Zoom!', 'It goes past Mom.'], emoji: '👩' },
      { lines: ['Zoom!', "It goes into Pip's bed."], emoji: '🐶' },
      { lines: ['Pip looks at the car.'], emoji: '👀' },
      { lines: ['Pip sits on the car.'], emoji: '🐕' },
      { lines: ['“Pip, can I have my car?”', 'said Ben.'], emoji: '👦' },
      { lines: ['“Woof!”', 'said Pip.', '“No!”'], emoji: '🙅' },
      { lines: ['Ben gives Pip a bone.', 'Pip gives Ben the car.'], emoji: '🦴' },
    ],
    questions: [
      choice('q1', "What color is Ben's car?", 1, false,
        [['red', '🔴', 'red'], ['blue', '🔵', 'blue'], ['yellow', '🟡', 'yellow']]),
      choice('q2', 'Where did the car go first?', 4, true,
        [['rug', '🟫', 'on the rug'], ['bed', '🛏️', 'under the bed'], ['kitchen', '🍳', 'into the kitchen']]),
      choice('q3', 'Who sat on the car?', 12, false,
        [['pip', '🐶', 'Pip'], ['cat', '🐱', 'the cat'], ['mom', '👩', 'Mom']]),
      choice('q4', 'How did Ben get his car back?', 15, false,
        [['bone', '🦴', 'He gave Pip a bone.'], ['cry', '😢', 'He cried.'], ['mom', '👩', 'Mom got it.']]),
    ],
  },
];

export function booksForLevel(level) {
  return BOOKS.filter(b => b.level === level).sort((a, b) => a.number - b.number);
}

export function toTokens(line) {
  return line.split(' ').filter(Boolean).map(text => ({ text, word: normalizeWord(text) }));
}

export function wordCount(book) {
  return book.pages.flatMap(p => p.lines).flatMap(toTokens).filter(t => t.word).length;
}

export function pageImage(bookId, n) {
  return `${import.meta.env.BASE_URL}reading/${bookId}/p${n}.webp`;
}
