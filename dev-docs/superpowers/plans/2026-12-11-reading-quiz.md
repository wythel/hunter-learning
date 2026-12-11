# 閱讀小書（reading-quiz）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new game `/reading-quiz` where Hunter reads a PM Level 3 picture book aloud (parent taps misread words), then answers a spoken comprehension quiz; misread words persist in localStorage and show on a parent log page.

**Architecture:** Same four-file game layout as the other 17 games, plus pure modules for book data, scoring and the persistent log. `useGame` is a state machine `reading → quiz → result`. Book illustrations are static webp files under `public/reading/<bookId>/`.

**Tech Stack:** Vite + React + react-router-dom (HashRouter) + Mantine + framer-motion; vitest + @testing-library/react; `cwebp`/`pdfimages` for assets; Higgsfield MCP for Book 4 images.

**Spec:** `dev-docs/superpowers/specs/2026-12-11-reading-quiz-design.md`

## Global Constraints

- Run all npm commands in `hunter-learning/`. Tests live in `hunter-learning/src/test/`.
- Never put anything in `docs/` by hand (GitHub Pages root). Plans/specs go in `dev-docs/`.
- The game never reads the story aloud. Only single tapped words, quiz prompts and quiz options are spoken (`useSpeech`, `'en-US'`).
- Game screens: `<GameLayout>` whose first child is `<DexStrip>` (26px; do not restyle). Settings/result/log screens are inside `DexFrame` (via `SettingsPage`/`ResultScreen` or directly); no extra `overflowY`, no `env(safe-area-inset-*)`.
- Teal `#12b886` only for semantic "correct"; brand accents use `var(--dex-gold)`.
- `npm run lint` currently reports **277 problems**; must not exceed 277. Do not delete `motion` imports.
- Commit messages: English imperative, no prefix, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- PM accuracy bands (spec): ≥95% 太簡單 / 90–94% 剛好 / <90% 太難. Pass = accuracy ≥ 90% **and** comprehension ≥ 2/3 of max.
- Quiz scoring (spec): first try correct 1, correct after 「回去找找看 📖」 0.5, else 0.
- localStorage key `hunter.reading.v1`; any read/parse failure = empty log, never a crash.
- Every book has ≥1 question with `textOnly: true`.
- Do not include the PDFs' last worksheet page (warm-up / tap-it-out / cut & build).

## Review Focus

1. **localStorage unavailable or corrupted** (Safari private mode throws on `setItem`; old/garbage JSON) → game still plays, log page shows empty. Test in Task 1.
2. **Illustration 404 / offline** → page shows its `emoji` fallback instead of a broken image. Test in Task 5.
3. **Same word on many pages / tapped twice** → each occurrence is its own error; second tap un-marks; log keys are lower-cased (`Pip` and `pip` are one weak word). Tests in Tasks 1 and 4.
4. **Rapid double-tap on a quiz answer** → scored once, no skipped question. Test in Task 4.
5. **Leaving mid-book (back guard → leave) or 「再玩一次」** → nothing is written to the log until the result phase; retry remounts cleanly. Tests in Tasks 4 and 5.

---

### Task 1: Persistent reading log

**Files:**
- Create: `hunter-learning/src/utils/readingLog.js`
- Test: `hunter-learning/src/test/utils.readingLog.test.js`

**Interfaces:**
- Produces:
  - `LOG_KEY = 'hunter.reading.v1'`
  - `emptyLog() -> { words: {}, sessions: [] }`
  - `loadLog() -> Log` — `Log = { words: { [word]: { misses: number, lastDate: 'YYYY-MM-DD' } }, sessions: Session[] }`
  - `recordSession(session: Session) -> Log` — appends session, adds 1 miss per entry in `session.errors` (lower-cased), saves, returns new log. `Session = { bookId, level, date, accuracy, comp, compMax, passed, errors: string[] }`
  - `clearLog() -> void`
  - `weakWords(log, limit = 20) -> { word, misses, lastDate }[]` sorted misses desc, then lastDate desc, then word asc
  - `pickBook(books, log) -> book` — order: never read → read but never passed → most occurrences of weak words in the book's text → lowest `number`

- [ ] **Step 1: Write failing tests** (`beforeEach(() => localStorage.clear())`)
  - `loadLog()` with nothing stored equals `emptyLog()`.
  - `localStorage.setItem(LOG_KEY, '{not json')` → `loadLog()` equals `emptyLog()`; `setItem(LOG_KEY, JSON.stringify({ words: 5 }))` → `emptyLog()`.
  - `recordSession({ ..., errors: ['Said', 'said', 'Pip'] })` → `log.words.said.misses === 2`, `log.words.pip.misses === 1`, `sessions.length === 1`, and survives a fresh `loadLog()`.
  - `vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })` → `recordSession` does not throw and returns the updated in-memory log.
  - `clearLog()` → `loadLog()` equals `emptyLog()`.
  - `weakWords` ordering as specified above.
  - `pickBook`: with books `[{id:'b1',number:1},{id:'b2',number:2}]` (minimal fixtures with `pages[].lines`) and an empty log → `b1`; after a failed `b1` session → `b2`; after both read, `b1` failed and `b2` passed → `b1`.

- [ ] **Step 2: Run** `npx vitest run src/test/utils.readingLog.test.js` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/utils/readingLog.js`. Validate shape on load (`words` plain object, `sessions` array) else return `emptyLog()`. Wrap every storage call in try/catch. Weak-word occurrence counting in `pickBook` uses `toTokens` from Task 2 — to avoid a cycle, `pickBook` takes the book text via `book.pages.flatMap(p => p.lines)` and lower-cases words with the same strip rule (export a tiny `normalizeWord(s)` from this file and have Task 2 reuse it).
  - `normalizeWord(s) -> string|null`: strip leading/trailing chars not in `[A-Za-z']`, lower-case; empty → `null`. (`“Woof!”` → `woof`, `Pip's` → `pip's`.)
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Commit** — `Add persistent reading log for the reading-quiz game`

---

### Task 2: Book data, tokens and the five parent books (text + assets)

**Files:**
- Create: `hunter-learning/src/games/reading-quiz/books.js`
- Create: `hunter-learning/public/reading/b1/`…`b6/` (b4 comes in Task 8) — `p0.webp` cover, `p1.webp`…`p15.webp`
- Test: `hunter-learning/src/test/games.readingQuiz.books.test.js`

**Interfaces:**
- Consumes: `normalizeWord` from Task 1.
- Produces:
  - `BOOKS: Book[]`, `booksForLevel(level) -> Book[]` (sorted by `number`)
  - `Book = { id: 'b1', number: 1, level: 3, title, pages: Page[], questions: Question[] }` — `pages[0]` is story page 1 (cover is not a page)
  - `Page = { lines: string[], emoji: string }`
  - `Question = { id, type: 'choice'|'order', prompt: string, textOnly: boolean, pages: number[], options?: { id, emoji, label }[], answer?: string }` — `choice`: `pages` = the one page holding the answer, `answer` = option id. `order`: `pages` = 3 story page numbers in correct order, no options.
  - `toTokens(line) -> { text: string, word: string|null }[]` — split on spaces; `word = normalizeWord(text)`
  - `pageImage(bookId, n) -> string` = `` `${import.meta.env.BASE_URL}reading/${bookId}/p${n}.webp` `` (n = 0 cover, 1–15 pages)
  - `wordCount(book) -> number` (tokens with a non-null word)

- [ ] **Step 1: Write failing tests**
  - `toTokens('“Come here, Pip!”')` → texts `['“Come','here,','Pip!”']`, words `['come','here','pip']`.
  - For every book in `BOOKS`: 12–16 pages; every page 1–3 lines; 70–100 words (`wordCount`; the parent's books are 77–97); 3–4 questions; ≥1 `textOnly`; every `choice` has 3 options with unique ids and `answer` among them; every `pages` entry is within 1..pages.length; `order` has exactly 3 distinct ascending-in-story pages.
  - `booksForLevel(3)` has the books sorted by number; `booksForLevel(2)` is `[]` (must not throw).
  - For every book in `BOOKS`, `public/reading/<id>/p0.webp`…`p<pages.length>.webp` exist (`fs.existsSync(path.resolve(__dirname, '../../public/reading', id, file))`). b4 joins `BOOKS` only in Task 8, together with its assets.
- [ ] **Step 2: Run** `npx vitest run src/test/games.readingQuiz.books.test.js` — Expected: FAIL.
- [ ] **Step 3: Build assets.** For n in 1 2 3 5 6:
  ```bash
  pdfimages -j ~/Downloads/Hunter_PM-Level3_Book${n}_*_illustrated.pdf /tmp/b$n/img
  # img-000 = cover, img-001..015 = pages 1..15
  cwebp -quiet -q 72 -resize 800 0 /tmp/b$n/img-0XX.jpg -o public/reading/b$n/pXX.webp   # strip leading zeros: p0..p15
  ```
  (Use the session scratchpad instead of `/tmp`.) Spot-check two images per book against the text. Each file ≤ 60KB.
- [ ] **Step 4: Write `books.js`** for b1, b2, b3, b5, b6. Text: copy exactly from `pdftotext -layout <pdf> -`, pages 1–15, keeping the PDF's line breaks as `lines`, curly quotes `“ ” ’`, and punctuation. Pick one fallback `emoji` per page. Questions (exact):

  **b1 Where Is Pip?**
  1. choice, textOnly, page 5 — "Where did Ben look first?" — `box` 📦 "in the box" ✔ / `bed` 🛏️ "in the bed" / `car` 🚗 "in the car"
  2. choice, page 10 — "Who helped Ben look for Pip?" — `mia` 👧 "Mia" ✔ / `mom` 👩 "Mom" / `cat` 🐱 "the cat"
  3. choice, page 14 — "Where was Pip?" — `bag` 👜 "in the bag" ✔ / `tub` 🛁 "in the tub" / `table` 🪑 "under the table"
  4. order, pages [4, 10, 14] — "What happened first, next, and last?"

  **b2 Mia Can Help**
  1. choice, textOnly, page 4 — "What did Mia get first?" — `cups` ☕ "the cups" ✔ / `plates` 🍽️ "the plates" / `spoons` 🥄 "the spoons"
  2. choice, page 12 — "What did Mia get for Pip?" — `bowl` 🥣 "a little bowl" ✔ / `plate` 🍽️ "a plate" / `bone` 🦴 "a bone"
  3. choice, textOnly, page 14 — "Who said, “Thank you, Mia”?" — `mom` 👩 "Mom" ✔ / `ben` 👦 "Ben" / `pip` 🐶 "Pip"
  4. order, pages [2, 6, 13]

  **b3 Up, Up, Up**
  1. choice, page 2 — "What colors is Mia's kite?" — `ry` 🔴🟡 "red and yellow" ✔ / `blue` 🔵 "blue" / `green` 🟢 "green"
  2. choice, textOnly, page 8 — "Why did the kite come down?" — `wind` 🌬️ "The wind blew." ✔ / `rain` 🌧️ "It rained." / `pip` 🐶 "Pip pulled it."
  3. choice, page 13 — "Who got the kite out of the tree?" — `dad` 👨 "Dad" ✔ / `mia` 👧 "Mia" / `ben` 👦 "Ben"
  4. order, pages [4, 10, 13]

  **b5 The Snowman**
  1. choice, textOnly, page 4 — "Who made the big ball?" — `ben` 👦 "Ben" ✔ / `mia` 👧 "Mia" / `pip` 🐶 "Pip"
  2. choice, textOnly, page 7 — "What went on the snowman first?" — `hat` 🎩 "a hat" ✔ / `scarf` 🧣 "a scarf" / `nose` 🥕 "a nose"
  3. choice, page 12 — "What did Pip take?" — `nose` 🥕 "the nose" ✔ / `hat` 🎩 "the hat" / `scarf` 🧣 "the scarf"
  4. order, pages [4, 10, 12]

  **b6 Zoom, Zoom!**
  1. choice, page 1 — "What color is Ben's car?" — `red` 🔴 "red" ✔ / `blue` 🔵 "blue" / `yellow` 🟡 "yellow"
  2. choice, textOnly, page 4 — "Where did the car go first?" — `rug` 🟫 "on the rug" ✔ / `bed` 🛏️ "under the bed" / `kitchen` 🍳 "into the kitchen"
  3. choice, page 12 — "Who sat on the car?" — `pip` 🐶 "Pip" ✔ / `cat` 🐱 "the cat" / `mom` 👩 "Mom"
  4. choice, page 15 — "How did Ben get his car back?" — `bone` 🦴 "He gave Pip a bone." ✔ / `cry` 😢 "He cried." / `mom` 👩 "Mom got it."

  (Order prompt is always "What happened first, next, and last?")
- [ ] **Step 5: Run** the test — Expected: PASS. Never edit the parent's story text to satisfy a test; if a range check fails, stop and report it.
- [ ] **Step 6: Commit** — `Add the five parent-made PM 3 books for reading-quiz`

---

### Task 3: Scoring

**Files:**
- Create: `hunter-learning/src/games/reading-quiz/scoring.js`
- Test: `hunter-learning/src/test/games.readingQuiz.scoring.test.js`

**Interfaces:**
- Produces:
  - `readingAccuracy(totalWords, errorCount) -> number` in [0,1], rounded to 2 decimals; `totalWords === 0` → 1
  - `pmBand(acc) -> 'easy'|'instructional'|'hard'` (≥0.95 / ≥0.90 / else)
  - `PM_BAND_LABEL = { easy: '太簡單', instructional: '剛好', hard: '太難' }`
  - `isPass(acc, comp, compMax) -> boolean` (acc ≥ 0.9 && comp ≥ compMax * 2/3)
  - `readingStars(acc, comp, compMax) -> 1|2|3` — 3 = pass && comp === compMax; 2 = pass; 1 otherwise (never 0: encouraging)
  - `readingTitle(stars) -> string` — `{1: '再讀一次會更棒！', 2: '過關！', 3: '完美讀懂！'}`

- [ ] **Step 1: Write failing tests** pinning: `readingAccuracy(70, 3) === 0.96`, `pmBand(0.95)==='easy'`, `pmBand(0.9)==='instructional'`, `pmBand(0.89)==='hard'`, `isPass(0.9, 2.5, 4) === false`, `isPass(0.9, 3, 4) === true`, `isPass(0.89, 4, 4)` false, `readingStars(0.95, 4, 4) === 3`, `readingStars(0.92, 3, 4) === 2`, `readingStars(0.5, 0, 4) === 1`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** — `Add PM accuracy and quiz scoring for reading-quiz`

---

### Task 4: Game state machine `useGame`

**Files:**
- Create: `hunter-learning/src/games/reading-quiz/useGame.js`
- Test: `hunter-learning/src/test/games.readingQuiz.useGame.test.js` (mock `useSound`, `useSpeech` and `utils/math` `delay` exactly like `games.wordPicture.useGame.test.js`)

**Interfaces:**
- Consumes: `toTokens`, `wordCount` (Task 2); scoring (Task 3); `recordSession` (Task 1); `shuffle`, `delay` from `utils/math`.
- Produces: `useGame({ book })` returning
  - `phase: 'reading'|'quiz'|'result'`
  - reading: `pageIdx` (0-based), `pageCount`, `nextPage()`, `prevPage()`, `marked: Set<string>` of token keys `` `${pageIdx}-${lineIdx}-${tokenIdx}` ``, `tapWord(key, word)` — speaks `word` (`'en-US'`, rate 0.8) and toggles the key (un-marking does not speak), `startQuiz()` (only allowed on the last page)
  - quiz: `qIdx`, `qCount`, `question`, `orderChoices` (the question's 3 pages shuffled, for `order`), `orderPicked: number[]`, `attempt: 1|2`, `feedback: null|'correct'|'wrong'|'reveal'`, `lookback: null|number[]` (pages to show), `answerChoice(optionId)`, `pickOrder(page)` (checks after the 3rd pick), `openLookback()`, `closeLookback()`, `speakPrompt()`
  - result: `summary = { accuracy, band, comp, compMax, passed, stars, errors: string[] }` (errors = normalized words of marked tokens, one per occurrence, in reading order)
- Behaviour: entering a question speaks `question.prompt` once. Wrong on attempt 1 → `feedback 'wrong'`, user must `openLookback()` → `closeLookback()` → attempt 2. Wrong on attempt 2 → `feedback 'reveal'` for ~1.5s then next question. Correct → `feedback 'correct'`, short `delay`, next question. Inputs ignored while `feedback !== null && feedback !== 'wrong'` (lock with a ref). Lookback pages: `choice` → `question.pages`; `order` → every page from min..max of `question.pages`. After the last question → compute summary, call `recordSession` **exactly once**, `phase 'result'`.

- [ ] **Step 1: Write failing tests** (use a small fixture book: 3 pages, 2 questions — one `choice`, one `order`)
  - starts in `reading`, page 0, nothing marked, nothing spoken.
  - `tapWord('0-0-1','can')` speaks `'can'` and marks; second call un-marks without speaking.
  - the same word on two pages marked twice → `summary.errors` contains it twice.
  - `startQuiz()` on page 0 is ignored; on last page → `quiz`, prompt spoken.
  - correct first try → comp 1; wrong → lookback → correct → comp 0.5; wrong twice → 0 and moves on.
  - `answerChoice` called twice synchronously on a correct answer → `qIdx` advances by exactly 1 and comp is 1.
  - order: picking pages in correct order scores; wrong order on attempt 1 sets `feedback 'wrong'` and `lookback` covers min..max.
  - `recordSession` (spy via `vi.mock('../utils/readingLog')`) is not called before `result` and called once with `{ bookId, level, accuracy, comp, compMax, passed, errors }` after the last question.
- [ ] **Step 2: Run** `npx vitest run src/test/games.readingQuiz.useGame.test.js` — FAIL.
- [ ] **Step 3: Implement** `useGame`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** — `Add reading-quiz game state machine`

---

### Task 5: Game screen, settings, log page, routing and roster

**Files:**
- Create: `hunter-learning/src/games/reading-quiz/Game.jsx`, `Settings.jsx`, `ReadingLog.jsx`
- Modify: `hunter-learning/src/components/SettingsPage.jsx` (optional `footer` prop rendered between the options and the start button; existing callers unaffected)
- Modify: `hunter-learning/src/App.jsx` (routes `/reading-quiz`, `/reading-quiz/play`, `/reading-quiz/log`)
- Modify: `hunter-learning/src/pages/Lobby.jsx` (game entry `{ path: '/reading-quiz', title: '閱讀小書', desc: '讀故事、答問題！' }`)
- Modify: `hunter-learning/src/utils/pokemonRoster.js` — add `{ path: '/reading-quiz', id: 63, name: '凱西', color: '#A0522D' }`
- Modify tests: `utils.pokemonRoster.test.js` (17 → 18, add `'/reading-quiz': 63` to the hard-coded mapping), `pages.Lobby.test.jsx` (17 → 18), `components.SettingsPage.test.jsx` (footer renders)
- Test: `hunter-learning/src/test/games.readingQuiz.Game.test.jsx`, `games.readingQuiz.ReadingLog.test.jsx`

**Interfaces:**
- Consumes: Tasks 1–4.
- `Settings.jsx`: `SettingsPage` title `閱讀小書`, icon `📖`; one group `等級` with `[{ value: 3, icon: '📗', text: 'PM 3', sub: '目標等級' }]` (levels come from `BOOKS`; a level with 0 books is not listed). Footer: next book (`pickBook(booksForLevel(level), loadLog())`) cover thumbnail + title, and a `📒 閱讀紀錄` button → `/reading-quiz/log`. `onStart` → `navigate('/reading-quiz/play', { state: { bookId } })`.
- `Game.jsx`: outer component keyed by `location.key` (like word-picture). `bookId` from `location.state` defaulting to `pickBook(booksForLevel(3), loadLog()).id`.
  - Reading: `DexStrip` progress `第 n / N 頁`; image `pageImage(book.id, pageIdx + 1)` 4:3 with `onError` → show `page.emoji` large; each token is a button (word text ≥ 30px, marked = red text + red underline); tokens with `word === null` are plain text; `← 上一頁` / `下一頁 →`, last page shows `開始答題 ✏️`.
  - Quiz: `DexStrip` progress `第 q / Q 題`; prompt text + 🔊; choice options are big buttons (emoji + label, with a small 🔊 that speaks the label without answering); order shows 3 thumbnails with pick numbers. On `feedback 'wrong'` show `回去找找看 📖` button → lookback view (pages from `lookback`, flip, tapping words speaks only — no marking) → `回來作答`.
  - Result: `ResultScreen` with `title = readingTitle(stars)`, stats `[{ icon:'📖', label:'閱讀理解', value:`${comp} / ${compMax}` }, { icon:'🗣️', label:'朗讀正確率', value:`${Math.round(accuracy*100)}%（${PM_BAND_LABEL[band]}）` }, { icon:'📝', label:'讀錯的字', value: errors.length ? unique(errors).join(', ') : '沒有 🎉' }]`, `onRetry` → same `bookId`, `onMenu` → `/reading-quiz`, `onLobby` → `/`.
- `ReadingLog.jsx` inside `DexFrame`: back to `/reading-quiz`; weak words (`weakWords(loadLog())`: word, `錯 n 次`, last date); per-book rows (latest session: date, accuracy %, comp, ✅/—); per level `PM 3：過關 x / 6 本`; `清除紀錄` needs two taps (`確定清除？`) then `clearLog()`. Empty state: `還沒有紀錄，讀完第一本書就會出現 📚`.

- [ ] **Step 1: Write failing tests**
  - Game: renders page 1 text tokens as buttons; tapping a token calls speak; firing `error` on the `<img>` shows the page emoji; 「開始答題」 only on the last page; full happy path through a fixture book ends on the result screen showing `閱讀理解` and `讀錯的字`.
  - Game: unmounting during reading (simulate leave) → `recordSession` not called.
  - ReadingLog: empty state text; with a seeded `localStorage` log shows `said` and `錯 2 次`; clear requires two clicks.
  - Roster/Lobby/SettingsPage updates above.
- [ ] **Step 2: Run** `npx vitest run` — FAIL on new tests.
- [ ] **Step 3: Implement** the components, routes, lobby entry and roster entry.
- [ ] **Step 4: Run** `npx vitest run` — all PASS; `npm run lint` — ≤ 277 problems.
- [ ] **Step 5: Verify in the browser** (`.claude/launch.json` dev server via preview_start): play Book 1 end-to-end on a 768×1024 viewport — tap words, lookback, result, log page; screenshot. Remember: hidden pane freezes framer-motion at opacity 0.
- [ ] **Step 6: Commit** — `Add reading-quiz game screens, log page and lobby entry`

---

### Task 6: Book 4 text — parent checkpoint

**Files:**
- Modify: `hunter-learning/src/games/reading-quiz/books.js` — **not yet**; this task only produces text for review.

Draft (Ben, Mia & Pip · Book 4 · PM Level 3) — **"Will It Float?"**, Hunter's favourite "pumpkin science sink and float":

| p | text |
|---|---|
| 1 | Ben and Mia have a big tub of water. |
| 2 | “Look at my pumpkin!” / said Ben. |
| 3 | “It is big,” said Mia. / “It will go down.” |
| 4 | Ben puts the pumpkin / in the water. |
| 5 | Oh! It did not go down. / The pumpkin floats! |
| 6 | Mia gets a little rock. |
| 7 | Mia puts the rock in the water. |
| 8 | Down, down, down it goes. |
| 9 | Ben gets a red apple. |
| 10 | The apple floats too! |
| 11 | Then Pip comes to the tub. |
| 12 | Pip looks at the pumpkin. |
| 13 | Splash! / Pip jumps in the tub! |
| 14 | “Pip can float too!” / said Ben. |
| 15 | “Silly Pip! / Now we are all wet!” |

Questions:
1. choice, textOnly, page 3 — "What did Mia think the pumpkin would do?" — `down` ⬇️ "go down" ✔ / `float` 🛟 "float" / `pop` 💥 "pop"
2. choice, page 8 — "What went down?" — `rock` 🪨 "the rock" ✔ / `pumpkin` 🎃 "the pumpkin" / `apple` 🍎 "the apple"
3. choice, page 13 — "Who jumped in the tub?" — `pip` 🐶 "Pip" ✔ / `ben` 👦 "Ben" / `mia` 👧 "Mia"
4. order, pages [4, 7, 13]

- [ ] **Step 1:** Show the text and questions to the parent; apply their edits. Do not spend image credits before approval.

---

### Task 7: Book 4 illustrations (main session only — needs the Higgsfield MCP)

**Files:**
- Create: `hunter-learning/public/reading/b4/p0.webp`…`p15.webp`

- [ ] **Step 1: Trial (≈1 credit).** Page 4 with both: `z_image` (prompt-only) and `gpt_image_2_6` `quality: 'low'`, `aspect_ratio: '4:3'`, with `b4`-style references uploaded via `media_upload` from `public/reading/b5/p4.webp` (Ben), `b2/p4.webp` (Mia), `b1/p13.webp` or `b6/p11.webp` (Pip). Prompt template: "Soft watercolor children's picture-book illustration, simple warm background, no text, no letters, no words. Characters: Ben — little boy, messy black hair, blue-and-white striped shirt, red shorts; Mia — little girl, black hair in small ponytail, yellow dress with white dots, pink shoes; Pip — small cream curly-haired puppy, brown ears, red collar. Scene: <page scene>." Show both to the parent; use the cheaper one they accept.
- [ ] **Step 2: Generate** cover + 15 pages (budget ≤ 25 credits total). Look at every image: it must match its page text and contain no letters; regenerate otherwise.
- [ ] **Step 3: Download + convert** each to `public/reading/b4/p<n>.webp` with `cwebp -q 72 -resize 800 0` (≤ 60KB).
- [ ] **Step 4:** Show the parent the finished book images.

---

### Task 8: Add Book 4 and finish

**Files:**
- Modify: `hunter-learning/src/games/reading-quiz/books.js` (b4 from Task 6, `number: 4`)
- Modify: `CLAUDE.md` — 17 → 18 games in the project map / roster notes; note `reading-quiz` is the first localStorage user (`hunter.reading.v1`); illustrations live in `public/reading/<bookId>/` (stable names, not hashed — no deploy cleanup needed); lint baseline 277.

- [ ] **Step 1:** Add b4; `npx vitest run` — all PASS (the books test now covers 6 books and b4's assets).
- [ ] **Step 2:** Browser check Book 4 end-to-end; screenshot.
- [ ] **Step 3:** `npm run lint` ≤ 277; `npm run build` succeeds and `docs/reading/b1/p1.webp` exists.
- [ ] **Step 4: Commit** — `Add Book 4 to reading-quiz and document the game` (do not commit the `docs/` build output unless the parent asks to deploy).
