# Hunter Learning

小朋友學習遊戲網站。React app 原始碼在 `hunter-learning/`，所有指令（`npm run dev / test:run / lint / build`）都在該目錄下執行。

## 專案地圖（不用每次重新 explore）

技術棧：Vite + React + `react-router-dom`（**HashRouter**）+ Mantine + framer-motion，測試用 vitest + @testing-library/react。

- `src/App.jsx` — 所有路由；每個遊戲兩條 route：`/<game>`（設定頁）與 `/<game>/play`（遊戲頁）。新增遊戲要在這裡註冊 import + 兩條 `<Route>`。
- `src/pages/Lobby.jsx` — 首頁遊戲選單。最近玩過的排最前面（`src/utils/recentGames.js`，localStorage key `hunter.recent.v1`），其餘照 `GAMES` 順序。
  紀錄由 `App.jsx` 的 `RecentGameTracker` 看網址統一寫入：進 `/<game>/play` 才算玩過；**沒有設定頁的遊戲要加進 `NO_SETTINGS`**。
- `src/games/<game>/` — **每個遊戲固定四檔**：
  - `Settings.jsx` — 用共用 `SettingsPage` + `settings` 陣列宣告式產生選項，`onStart` 用 `navigate('/<game>/play', { state })` 帶設定進遊戲。
  - `Game.jsx` — 從 `location.state` 解構設定（**都給預設值**以向後相容），呼叫 `useGame`，渲染題目/選項/結果。
  - `useGame.js` — 遊戲邏輯 hook；純狀態機，題目與選項多半用 `useRef` + `useState` 在首次 render 建好。
  - `data.js` — 該遊戲的題庫（選填，有些遊戲吃 `src/utils/data/`）。
- `src/components/` — 共用 UI：`SettingsPage`、`OptionGroup`（設定選項按鈕）、`ResultScreen`、`GameLayout`、`StarField`、`TimeBar`、`ExitConfirm`（離開遊戲確認框）、`DexFrame`、`DexStrip`（後兩者見下方主題章節）。
- `src/hooks/` — `useSound`、`useSpeech`（TTS，帶語言碼如 `en-US`/`zh-TW`）、`useCountdown`（計時模式）、`useTimer`、`useBackGuard`（見下方返回守衛）。
- `src/utils/` — `math.js`（含 Fisher–Yates `shuffle`、`delay`）、`scoring.js`（`calculateStars`/`getResultTitle`）、`timedSetting.js`（共用 `TIMED_SETTING` 開關）、`pokemon.js`／`pokemonRoster.js`（見下方主題章節）、`data/`（`words.js`、`confusables.js`、`cardPairs.js`）。

### 慣例（照抄現有遊戲即可）

- **難度選項**：`useState('easy')` + `settings` 加一組 `{ value:'easy'|'hard', icon:'🌱'|'🔥', text:'簡單'|'困難', sub }`，把 `difficulty` 併入 `navigate` 的 `state`，`Game.jsx` 解構後傳進 `useGame`。範例：`chain-math`、`word-hunt`、`english-match`。
- **看圖選字類**（`word-hunt`、`english-match`）：選項按鈕只顯示文字；`buildChoices(question, pool, difficulty)` 產生 4 選項。困難模式的干擾字來自 `src/utils/data/confusables.js`（`EN_CONFUSABLES` + `pickHardDistractors`）——拼字/發音相近的真實字，讓小朋友不能只靠拼音排除。中文模式查無相近字會自動退回隨機。**新增英文單字時記得在 `EN_CONFUSABLES` 補 ≥3 個相近字**——`utils.confusables.test.js` 會斷言字池每個英文字都有涵蓋。
- **計時模式**：`Settings` 展開 `TIMED_SETTING`，`Game` 用 `useCountdown` + `<TimeBar>`。

## 閱讀小書（`reading-quiz`）

給 Hunter 練閱讀理解：他自己大聲讀、家長在旁邊點他讀錯的字（點字＝念出來＋記錯），讀完答理解題。
設計在 `dev-docs/superpowers/specs/2026-12-11-reading-quiz-design.md`。

- 書在 `src/games/reading-quiz/books.js`。b1/b2/b3/b5/b6 是家長自己做的書，**文字照原 PDF 一字不改**；b4、b7–b50 是另外寫的（家長審過文字），插圖用 Higgsfield `nano_banana_3`，以既有書頁的人物當參考圖（出處寫在 `books.js` 檔頭）。
- **`level` 一律是學校用的正式 PM 分級**（家長要求，2026-12-16）。不要自己發明等級：寫新書前先看 `books.js` 的 `OFFICIAL_MEDIAN_WORDS`
  （官方〈Key to the PMs〉每級字數中位數：L5 90、L8 141、L9 167、L10 180、L11 188、L12 212…），字數要比較靠近本級中位數——
  `books.test` 用相鄰兩級中位數的中點當上下限。Red（3–5）每本 3–4 題，Yellow 以上 7 題（家長要求）。
- 現況：b1–b10 = PM 4–5（Red），b11–b22、b35–b40 = PM 7–8（Yellow），b23–b26、b41–b50 = PM 12–14（Green；b41–b44 是 12、b45–b47 是 13、b48–b50 是 14）；Blue（9–11）還沒有書。
  b27–b30 是 Red（PM 5）、b31–b34 是 Yellow（PM 8）的**自然科學知識書**（`kind: 'nonfiction'`）：第 1 頁目錄、最後一頁 Words to Know、內容頁有 `heading`／`caption`。
  頁碼＝圖檔編號，所以目錄頁 p1 沒有圖；`readLines(page)` 是一頁要讀的字（小標題＋內文＋圖說），字數和正確率都用它算。
  插圖不是水彩，是清楚偏寫實的科普畫風（prompt 開頭見設計文件）。畫影子一定要寫明太陽在哪一邊、影子朝反方向，不寫會畫反。
  這三批原本標成網站自訂的「PM 3／4／5」，後來發現實際難度高很多才改標。
- 書架依色階分（Red／Yellow／Blue／Green，`BANDS`），封面標「Book n · PM x」；只顯示有書的色階，預設打開最高的。
  **點封面就直接開始讀**（家長要求，2026-12-29），所以不傳 `onStart` 給 `SettingsPage`，就沒有「開始挑戰」鍵。
  建議的書排第一本；`Game` 離開時用 `state: { bookId }` 帶回書架，書架會開回那本的色階並捲到它。
- 沒有參考圖的配角（Sam、Lily、小貓 Smoky、老師、倉鼠 Peanut、獸醫）靠 prompt 裡一字不差的外觀描述維持一致；描述抄在設計文件最後，畫續集時照抄。
- 畫腳踏車時 prompt 要明寫 "two-wheeled, absolutely no training wheels"——不寫的話 b15 有一半的圖會自己加輔助輪，故事就不成立。
- 插圖放 **`public/reading/<bookId>/p<n>.webp`**（p0 封面、p1–p15），檔名固定不 hash，所以部署清 `docs/assets/` 時不用管它們。
  `books.test` 會檢查每本書的圖都在、且 ≤ 60KB。新書的圖：`cwebp -q 72 -resize 800 0`，超過就降 q。
- 這是**全站第一個用 localStorage 的遊戲**（key `hunter.reading.v1`，`src/utils/readingLog.js`），存弱點字與每次成績。
  讀取時逐筆過濾壞資料，存取都包 try/catch（Safari 無痕會丟例外）。改格式要升版號。
- 家長看的紀錄頁是第三條 route：`/reading-quiz/log`。

## 認字小書（`hanzi-books`）

Hunter 平常講中文，但還沒認字、也還沒學注音。所以直接把聲音、意思和字連起來：一關學 4 個字，再讀一本只用學過的字寫的小書。
設計在 `dev-docs/superpowers/specs/2026-12-29-hanzi-books-design.md`。

- 字表和書在 `data.js`（家長審過，一字不改）。**每本書只能用到當關為止學過的字**，`games.hanziBooks.data.test.js` 守著。
- 一關的步驟由 `useGame.js` 的 `buildSteps` 展開：複習舊字 → 學字 → 聽音找字 → 排句子 → 讀小書。
- 進度和不熟的字在 `src/utils/hanziLog.js`（localStorage key `hunter.hanzi.v1`）。不能併進 `readingLog`：它的 `normalizeWord` 會濾掉中文字。
- 插圖在 `public/hanzi/<levelId>/p<n>.webp`（p0 封面，每張 ≤ 60KB）。目前只有 h1 有圖；畫好一關就把該關的 `art` 改成 `true`，測試會檢查圖有沒有齊。
- 「大狗」是比 Ben 還高的奶油色長毛成犬（棕耳、紅項圈），不是 Pip。Pip 是小狗崽，畫成「大狗」會教錯「大」；h3 的「小狗」才用 Pip 的樣子。畫續集用 `h1/p4` 當參考圖。
- 中文語音一定要國語：`pickVoice` 會排除 `zh-HK`／`zh-MO`（粵語），沒有國語語音時 `useVoiceMissing` 會讓畫面提示請大人唸。

## Pokémon 圖鑑機主題（2026-09 全站換膚）

全站視覺是一台紅色 Pokédex。設計與決策紀錄在 `dev-docs/superpowers/specs/2026-09-06-pokemon-theme-design.md`。

- **`DexFrame`** — 完整外殼（鏡頭＋三顆燈號＋內凹螢幕＋按鈕列），包住 `Lobby`／`SettingsPage`／`ResultScreen`。
  它是 `height:100dvh`，螢幕區 `overflow:'auto'`，**捲動由它負責**。被它包住的畫面用 `minHeight:'100%'`，
  **不要再加 `overflowY`**（會變兩條捲軸），也不要再加 `env(safe-area-inset-*)`（`DexFrame` 已經處理，重複會疊兩次）。
- **`DexStrip`** — 26px 紅色頂條，放在每個遊戲畫面 `<GameLayout>` 的第一個 child。
  `props: { onBack, progress?, right? }`；`right` 給計時模式塞 `<TimeBar>`。
  **26px 高度是 load-bearing**：遊戲畫面是 `height:100dvh` + `overflow:hidden`，頂條長高就會把遊戲擠出畫面。有測試守著。
- **`utils/pokemonRoster.js`** — 19 個遊戲對寶可夢的唯一真實來源（`path`／`id`／中文名／卡片色）。
  **新增遊戲時必須補一筆**，否則 `Lobby` 會在 `rosterByPath[path]` 解構時整頁白掉。
  `utils.pokemonRoster.test.js` 硬寫了 19 組對照，改配對要連測試一起改（刻意的）。
- **`utils/pokemon.js`** — `pokemonSprite(id)` 是 96×96 經典 sprite（約 600 bytes，大廳卡片與小圖示用）；
  `pokemonArtwork(id)` 是官方 artwork（115–200KB，hero 與對戰畫面用）。大廳 19 張若用 artwork 會是 2.3MB，別換。

### 返回守衛（誤觸返回手勢不會踢掉整局）

手機的返回手勢很容易誤觸，遊戲進行中被 pop 掉整局進度就沒了。`useBackGuard`（`src/hooks/useBackGuard.js`）
在進遊戲時往 `history` 疊一個「哨兵」entry——複製 router 寫的 `state`（`usr`/`key`/`idx`）再蓋一個標記，
**網址一個字都不改**，所以 HashRouter 完全不會察覺。返回手勢先吃掉哨兵，hook 攔到 `popstate` 後補回哨兵並跳 `ExitConfirm`。

- 掛在 `DexStrip` 裡，所以 **19 個 `Game.jsx` 都不用改**；`DexStrip` 只在遊戲進行中出現，正好就是該擋的區間。
- `DexStrip` 的 ← 按鈕也走同一個確認框。
- `ResultScreen` 掛載時呼叫 `releaseBackGuard()` 收掉哨兵，否則結算畫面第一次滑返回會「沒反應」。
  加新的結束畫面（不走 `ResultScreen` 的）記得也要收。
- `pushState` 只傳兩個參數——第三個 url 給空字串會被當相對網址解析，把 hash 洗掉。
- Teaching 畫面沒有 `DexStrip`，所以那裡沒有守衛。

**teal 的處理原則**：`#12b886` 在這個專案有兩種用途，換膚時只換了其中一種。
**品牌色**（主要按鈕、標題、裝飾漸層、`TimeBar`）已改成圖鑑金 `--dex-gold`；
**語意色**（答對、配對成功、打勾）**刻意保留 teal**——綠色代表「正確」是通用慣例，
改成金色會同時破壞慣例又和外框主色撞色。動到顏色時先分清楚是哪一種。

**已知未完成**：4 個遊戲的 `Teaching.jsx` 和 3 個訂正畫面（`ChoiceReview`／`KeypadReview`／note-staff 的 `NoteReview`）
還沒進外殼，主題在那裡會中斷。另外設定頁內容較長時，「開始挑戰」會被推到圖鑑螢幕的可視範圍外
（14 頁中約 10 頁，最糟 266px），而圓角螢幕裡的捲動沒有視覺提示——要修的話應該把開始鍵釘在底部，或加捲動提示漸層。

## ⚠️ docs/ 是 GitHub Pages 發佈根目錄——不要放任何文件進去

`docs/` 是 Vite 的 build 輸出（`vite.config.js` 的 `outDir: '../docs'`），推上 main 後由 GitHub Pages 直接發佈。

**曾發生的事故（2026-07）**：spec/plan 等 Markdown 文件被放進 `docs/superpowers/`，GitHub Pages 的 Jekyll 嘗試渲染文件中的 JSX `{{ ... }}`，被當成未閉合的 Liquid 變數，整個 Pages build 掛掉。

規則：
- 內部開發文件（spec、plan、筆記）一律放 `dev-docs/`，**絕不放 `docs/`**
- `docs/.nojekyll` 必須保留——它讓 Pages 跳過 Jekyll 直接服務靜態檔
- `docs/` 裡的東西只能由 `npm run build` 產生

## 部署流程

```bash
cd hunter-learning
npm run build        # 輸出到 ../docs
cd ..
# 刪掉 docs/assets/ 中新 index.html 沒有引用的舊 hashed 檔案
git add -A && git commit && git push   # push 到 main 即部署
```

Vite 不會清空 outDir（在專案外），舊的 `docs/assets/index-*.js` 會累積，部署時記得清理。

⚠️ **清理時不能只看 `index.html`**。它只直接引用進入點的 JS 與 CSS；lazy 載入的路由 chunk
（`PolarDay-*.js`）和它 import 的貼圖是寫在**建置後的 JS 裡面**的。只照 `index.html` 刪，
build 看起來正常但 3D 場景會在執行期壞掉。正確做法是遞移追蹤：進入點 JS → 裡面提到的 chunk → chunk 裡提到的貼圖。

⚠️ **`hunter-learning/docs/` 是一份被誤 commit 的舊建置輸出**（692K，很早以前就在了），
和真正的發佈根目錄 `docs/` 並存。在 `hunter-learning/` 底下執行 `ls docs` 會看到錯的目錄。要刪。

## 其他慣例

- Commit 訊息：英文祈使句、無 conventional-commit 前綴（例：`Add 3-note mode to note-staff game`）
- 測試在 `hunter-learning/src/test/`（vitest + @testing-library/react），命名如 `games.<name>.useGame.test.js`
- 改 UI 文案/樣式時同步更新對應的 UI 測試——它們斷言實際文字與 inline style
- **`npm run lint` 本來就有 277 個 problems（274 errors）**，散在既有遊戲檔裡。
  標準是「不要比 277 多」，不是「零錯誤」。其中大量 `'motion' is defined but never used`
  是誤報——這個專案的 flat ESLint config 沒有 `jsx-uses-vars`，認不得 `<motion.div>` 這種用法，**不要把 import 刪掉**。
- 用瀏覽器目視驗證時注意：**面板隱藏時 `requestAnimationFrame` 會暫停**，framer-motion 的進場動畫會凍結在
  `opacity: 0`，畫面看起來像是空的。那是量測環境的假象，不是 bug——先把面板叫到前景再截圖。
