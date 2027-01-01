# 閱讀小書（reading-quiz）設計

日期：2026-12-11

## 為什麼要做

Hunter 小一 Term 1 的成績單（Learning Update，2026-12-10）寫：

- 閱讀「高於 PM level 2」，但 Term 1 的達標是 **PM level 3 以上，且要讀得懂**（with comprehension）。
- ELL 老師：「開始會拼讀/分解 CVC 字」、「認得一些 sight words」。Term 2 會繼續字族、用自然發音拼新字、讀更多高頻字。
- 閱讀理解要看的能力：提問、用插圖和背景知識做預測與連結；故事元素——角色、場景、開頭/中間/結尾。
- 個性：喜歡快快做完，需要提醒慢下來、仔細做。ELL 支援策略是「建立背景知識」「用清楚的語言下指令和提問」。
- 他喜歡：南瓜科學（沉浮）、萬聖節、美術、生物與非生物、動物。

家長的目標：**讓他下一次 benchmark 讀到 PM 3 而且讀得懂**。這是一個「閱讀測驗」——理解是主角，唸對是輔助。
家長通常在旁邊陪讀。

## 目標

1. 用 PM 程度的原創小書，讓他**自己大聲讀**（遊戲不念故事）。**第一版只做 PM 3（6 本）**；PM 2、PM 4 之後再補。
2. 讀完做閱讀測驗，題目設計成**看圖猜不到**，只有讀了文字才答得出來。
3. 家長在旁邊用一個點擊記錄他讀錯/需要幫忙的字，**跨次記住**，累積成弱點字清單。
4. 結算讓家長看出：這本書對他是太難、剛好、還是太簡單（PM 的正確率門檻）。

## 非目標

- 語音辨識自動判斷他讀得對不對（小朋友＋ELL 的辨識太不準，iPad Safari 支援不穩）。
- 遊戲把故事念出來（那會變成聽力理解，練不到他卡住的「自己讀字」）。
- 中文故事、計時模式、多裝置同步紀錄。
- 使用 PM 官方書的內容或角色（版權）。故事一律原創。

## 反目標（做出來但這樣就算失敗）

- 他能靠看插圖答對**所有**理解題（見「插圖與題目的分工」：每本至少 1–2 題只有文字裡有答案）。
- 他能靠快速亂按通過（他天性求快）。
- 故事太短、太像單句重複的句型書（家長明確說「故事不要太短」）。
- 感覺像嚴厲的考試、讓他挫折到不想讀——結算語氣要鼓勵，錯字紀錄是給家長看的，不是拿來責備他。

## 做法比較（已選定）

插圖：

| 做法 | 取捨 | 結果 |
|---|---|---|
| **A. 故事頁 Higgsfield 水彩繪本插圖，答題選項用 emoji** | 故事頁能表達動作/情緒/位置；選項清楚一致，不會讓他用「比對同一張圖」答題 | **選定** |
| B. 全部用 Higgsfield，含選項 | 選項風格難統一；若選項直接用故事圖，比對圖片就能答 | 不採用 |
| C. 全部 emoji | 免費、快，但畫不出動作與情緒，「推想」題出不了 | 不採用 |

朗讀方式：選 A「他自己讀，點字可以聽」；不選「先念給他聽再答」。
陪讀方式：家長在旁邊，點他讀錯的字（不選「自己玩、只做理解題」）。
回看故事：選**折衷**——第一次作答不能翻回去；答錯才出現「回去找找看 📖」，翻到相關那頁再答一次，答對算半分。
錯字紀錄：**跨次記住**。

插圖與題目的分工（家長選 b）：

| 做法 | 取捨 | 結果 |
|---|---|---|
| (a) 插圖故意不畫出答案 | 防猜最強，但拿掉了 PM 書靠插圖支援認字的功能，他現在正需要這個線索 | 不採用 |
| **(b) 插圖照文字畫；靠題目設計防猜** | 家長在旁邊確認他有讀，看圖能答的題目可以留（老師說的「用插圖做連結」）；每本至少 1–2 題答案只在文字裡（順序、數量、誰說了什麼、最後的轉折） | **選定** |

上線順序（家長同意）：先做遊戲＋收錄家長的 5 本書與題目 → 寫 Book 4 文字與題目 → 家長過目 → 試畫 1 頁 → 家長看效果 → 畫完 Book 4 → 上線。

## 遊戲流程

設定頁 → 讀故事 → 閱讀測驗 → 結算

### 1. 設定頁

- 選等級：第一版只有 PM 3。資料結構要支援之後加 PM 2／PM 4（沒有書的等級不顯示或顯示「即將推出」，由實作決定）；測試要能接受某等級 0 本書。沿用共用 `SettingsPage` + `OptionGroup`。
- 遊戲自動挑書（同等級中：沒讀過的優先 → 沒過關的 → 含最多弱點字的）。不需要選書清單。
- 要有入口到「閱讀紀錄」頁（見下方）。`SettingsPage` 目前只吃 `settings` 陣列，怎麼加入口由實作決定（例如加一個選填的 footer prop）。

### 2. 讀故事（一頁一頁）

```
┌──────────────────────────┐
│ DexStrip  ←     頁 2/6    │
│ ┌──────────────────────┐ │
│ │   （水彩插圖）         │ │
│ └──────────────────────┘ │
│   I  can  see  a  bat .   │  ← 每個字都是可點的字塊，字要大
│                          │
│   [ ← 上一頁 ]  [ 下一頁 → ] │
└──────────────────────────┘
```

- 遊戲**不自動念**故事。
- **點一個字＝念出那個字＋標成紅色（算一個錯字）**；再點一次取消標記。
  - 理由：同一個手勢同時給孩子「求助」和家長「標錯」用。PM running record 的規則本來就是「被告知的字算錯」，所以求助算錯是對的；家長標錯時順便念出正確發音，也剛好是糾正回饋。（這是設計者的決定，可改。）
- 標點不是字塊、不可點。
- 讀故事時可以前後翻頁；進入測驗後不能回來（除非走「回去找找看」）。
- 遊戲畫面照慣例：`GameLayout` 第一個 child 是 `DexStrip`（26px，返回守衛自動生效）。

### 3. 閱讀測驗

- 每題題目以**英文 TTS 念出**（`useSpeech`，`en-US`），同時顯示文字，有 🔊 重播鍵。理由：老師測 PM 時理解題是口頭問的；若連題目都要他讀，難度超過 PM 3，就分不清他是讀不懂故事還是讀不懂題目。
- 選項是 emoji 或很短的字（3 個選項），點選項時也可以念出選項。
- 題型（每本書從中出題，對應成績單裡老師看的能力）：

| 題型 | 例子 | 對應 |
|---|---|---|
| 細節 who/what | Who went to the park? | 角色 |
| 地點 where | Where did the cat hide? | 場景 |
| 順序 | 把 3 張故事縮圖排成先後 | 開頭/中間/結尾 |
| 推想 feel/why/next | How does the boy feel? 😊 😢 😠 | 預測、連結 |

- **防看圖猜（做法 b）**：插圖照文字畫，看圖能答的題可以出；但每本書**至少 1–2 題答案只在文字裡**——順序（先拿什麼）、數量、誰說了哪句話、最後的轉折或原因。每題在資料裡標 `textOnly: true/false`，測試斷言每本至少有 1 題 `textOnly`。
- 順序題用故事頁縮圖，考的是「開頭/中間/結尾」的回想（這是報告裡的 retell 能力），可以接受。
- 每本 3–4 題。
- **不做**家長 PDF 最後一頁那種讀前/讀後複習（暖身字卡、拼音點、剪句子）——家長明確說不需要。
- 計分：
  - 第一次答對：1 分。
  - 答錯：出現「回去找找看 📖」→ 打開該題對應的那一頁（唯讀，可以點字聽）→ 回來再答，答對 0.5 分。
  - 第二次也錯：顯示正確答案，0 分，下一題。
- 每題要有「對應頁」欄位，供「回去找找看」使用。

### 4. 結算

用共用 `ResultScreen`（會自動 `releaseBackGuard()`）。順序：

1. 閱讀理解：x / y 分（主角，放最前）。
2. 朗讀正確率：(總字數 − 錯字數) / 總字數，附 PM 判讀：≥95% 太簡單／90–94% 剛好（適合練習）／<90% 太難。
3. 這次的錯字列表。
4. 星星與標題：過關 = 正確率 ≥90% 且理解 ≥ 2/3 分數。星數規則由實作決定，但要讓「過關」和「理解滿分」看得出差別。

### 5. 閱讀紀錄頁（給家長）

- 弱點字：依累積錯誤次數排序，顯示每個字錯了幾次、最近一次日期。
- 每本書的紀錄：日期、等級、正確率、理解分數、有沒有過關。
- 每個等級過關了幾本（讓家長看出「PM 3 已經穩了沒」）。
- 要能清除紀錄（需二次確認）。
- 這是全站**第一個**用 localStorage 的功能。key 加版本號（如 `hunter.reading.v1`），讀取失敗或格式不符時當作空紀錄，不能讓頁面白掉。紀錄只存在該裝置。

## 故事內容

**範本：家長自己做的《Mia Can Help》**（`~/Downloads/Hunter_PM-Level3_Book2_Mia-Can-Help_illustrated.pdf`，「Ben, Mia & Pip · Book 2 · PM Level 3」）。PM 3 的長度、句型、語氣都以它為準：

- 15 頁、每頁 1–2 行、全書約 70 字。
- 句型重複中帶變化（Mia gets the cups. / One, two, three, four cups. ×3 種餐具）。
- 有對話與引號（"I can help," said Mia. / "Woof!" said Pip.）。
- 結尾有小轉折與溫暖收尾（Pip wants a plate too! → Mia gets a little bowl for Pip → "You are a big help!"）。

規格（第一版 PM 3）：

- **6 本**。家長已經做好 5 本（「Ben, Mia & Pip」系列，都在 `~/Downloads/Hunter_PM-Level3_Book<n>_<名稱>_illustrated.pdf`），文字照 PDF、插圖從 PDF 抽出來用，不必重畫：
  - Book 1《Where Is Pip?》——要去公園但 Pip 不見了，Ben 和 Mia 到處找，最後在包包裡跟球在一起
  - Book 2《Mia Can Help》——晚餐幫忙擺杯子、盤子、湯匙，Pip 也要一個盤子
  - Book 3《Up, Up, Up》——放風箏，風箏卡在樹上，爸爸幫忙拿下來
  - Book 5《The Snowman》——堆雪人，Pip 叼走紅蘿蔔鼻子
  - Book 6《Zoom, Zoom!》——小紅車一路滑進 Pip 的床，用骨頭換回來
  - 每本 PDF 都是：封面（第 1 頁，書名＋插圖）＋ 15 頁故事＋最後一頁讀前讀後學習單（不收錄）。學習單上的 Retell 參考答案與 💬 討論題可以當出題素材。
  - **Book 4 由我新寫**（家長確認沒有 Book 4），風格比照上面 5 本，需要生圖。主題提議用他成績單上最喜歡的「南瓜沉浮實驗」。故事文字與題目先給家長過目再生圖。
- 每本 **12–16 頁、每頁 1–3 行、全書約 70–100 字**（家長的 5 本是 77–97 字）——「故事不要太短」。
- 角色沿用家長的系列：**Ben**（男孩，藍白條紋上衣、紅短褲）、**Mia**（女孩，黑髮綁小馬尾、黃色白點洋裝、粉紅鞋）、**Pip**（奶油色捲毛小狗、咖啡色耳朵、紅項圈）、**Mom**（黑色中長髮、綠毛衣、白圍裙）。
- 主題取他熟悉/喜歡的：南瓜與沉浮、萬聖節、公園、上學、下雨天、動物。
- 用字：高頻 sight words（Dolch pre-primer/primer）＋ CVC 字＋有插圖支援的名詞＋角色名。
- 家長之前做的《Level 3 Reading & Writing 7 天》那組句型書（I Can See、My Toys…，每頁單句重複）比較短，之後做 PM 2 時可以參考。
- 用測試守住：每本頁數、每頁行數在範圍內；每題正確答案在選項中、對應頁存在、選項不重複；每本至少 1 題 `textOnly`。

## 插圖

- 風格：**水彩繪本**，柔和、背景簡單。圖上**不能出現任何文字**（不然他會照圖上的字唸）。
- 每頁一張，4:3。圖要和該頁文字**完全一致**（文字說在床上，圖就畫在床上）；生成後逐張目視檢查，不符就重生。
- 角色要和《Mia Can Help》的插圖大致一致（家長那本本身的一致度就是可接受的標準：髮型小差異沒關係，衣服顏色、小狗外型要對）。
- 模型：**盡量便宜**（家長指定，品質不必很好，表達對就好）。
  - `z_image`：每張 0.15 點，但不吃參考圖，只能靠每個 prompt 寫一樣的角色描述。
  - `gpt_image_2_6` `quality: low`：每張 0.75 點，可以把《Mia Can Help》裡的角色圖上傳當參考圖。
  - 試畫時同一頁兩個模型各畫一張（約 1 點），選便宜且角色/內容對得上的那個。
  - 只有 Book 4 要生圖：封面＋15 頁 ≈ 16 張，加重畫空間，預算上限約 25 點（帳號目前 730 點）。
- 家長 5 本書的圖：`pdfimages -j` 從 PDF 抽出（每本 16 張 1200×900 JPEG：`img-000` 是封面、`img-001`～`img-015` 對應第 1～15 頁，已抽查對應正確），`cwebp -q 72 -resize 800 0` 轉成 webp，每張約 30–40KB、每本約 0.5MB。封面可當選書縮圖。
- 檔案：下載後轉 webp、寬約 800px、每張 ≤ 60KB。放在 `hunter-learning/public/reading/<bookId>/p<n>.webp`（public 的檔名穩定、不 hash，部署時不會碰到 CLAUDE.md 說的「lazy chunk 資產被誤刪」問題）。只在讀那本書時載入。
- 圖載入失敗時，顯示該頁的 emoji 後備圖（每頁資料裡帶一個 `emoji` 欄位）。

## 專案慣例（照 CLAUDE.md）

- 新遊戲 `src/games/reading-quiz/`，四檔：`Settings.jsx`、`Game.jsx`、`useGame.js`、`data.js`（書多可拆成 `books/` 目錄，由實作決定）。紀錄頁與 localStorage 存取放在合適位置（例如 `src/utils/readingLog.js` + 一個頁面元件）。
- `App.jsx` 註冊 `/reading-quiz`、`/reading-quiz/play`（以及紀錄頁 route）。
- `utils/pokemonRoster.js` 補一筆寶可夢（寶可夢與卡片色由實作挑，顏色要和現有 17 張可分辨），`utils.pokemonRoster.test.js` 的硬寫對照同步改成 18 組。
- 測試放 `src/test/`，命名 `games.readingQuiz.*.test.js`。
- lint 不能超過現有 275 個 problems。
- Commit 訊息英文祈使句。部署照 CLAUDE.md 流程（部署由家長決定時機）。

## 留給實作決定的事

- 寶可夢與卡片色、畫面細節、動畫、星數公式。
- 自動挑書的確切排序。
- 書的資料結構與檔案拆法。
- 紀錄頁入口的做法。

## PM 4（之後加的，2026-12-11）

家長讓 Hunter 讀過幾本 PM 3，覺得他很穩，於是加 PM 4。

- 4 本（Book 11–14：Ben's Red Kite、Mia's Wobbly Tooth、A Night in the Tent、Pip's Big Bone），文字家長審過。
- 跟 PM 3 的差別：每頁 2–3 行、一本 100–150 字（實際 121–145）、過去式敘述、有 but / when / so 這類連接詞、情節有「遇到問題 → 解決」。
- **每本 7 題**（家長要求比 4 題多）：6 題選擇＋1 題排順序，至少一題只能靠文字回答，另含「為什麼」推論題。過關門檻不變（理解 ≥ 2/3，7 題約 5 分）。PM 3 維持 4 題。
- `books.test` 的字數與題數上下限改成依等級分開設定（`LIMITS`）。
- 設定頁預設打開最高等級；PM 3 標「複習」、PM 4 標「目標等級」。
- 第二批 4 本（2026-12-13，Book 15–18：Ben Can Ride!、The Lemonade Stand、The Baby Bird、Pip Needs a Bath），規格同上，實際 144–148 字，文字家長審過。主角輪流：Ben、Ben 和 Mia、Mia、Pip。
- 第三批 4 本（2026-12-16，Book 19–22：The Rainy Day、The Big Race、The Big Pumpkin、Pip and the Kitten），規格同上，實際 143–147 字，文字家長審過。主角輪流：Ben 和 Mia、Ben、Mia、Pip。
  新配角沒有參考圖，prompt 裡固定用這幾句描述（續集照抄才會長得一樣）：
  - Sam：`boy with curly brown hair, light brown skin, green t-shirt, black shorts`
  - Lily：`girl (long reddish-brown hair in a ponytail, purple t-shirt, jeans)`
  - Smoky：`little fluffy grey kitten with a blue collar`
  - 老師：`woman teacher (curly brown hair, orange cardigan, a whistle around her neck)`
  - Higgsfield 偶爾有 job 卡在 queued 好幾分鐘不動，直接用同樣參數重送一次比乾等快（舊的那張完成了也不用）。

## PM 5（之後加的，2026-12-16）

家長說「再做 4 本 PM 5」。Book 23–26：The Lost Mitten（Mia）、The Class Hamster（Ben）、The Snow Fort（Ben、Mia、Sam）、Pip's Sore Paw（Pip），文字家長審過。

- 跟 PM 4 的差別：一本 210–220 字（`LIMITS` 定 170–230），一樣 15 頁、多數每頁 3 行；句子較長，有 so / because / this time / after a long time；情節多了角色吵架、感覺、自己想辦法。
- 一樣 7 題（6 選擇＋1 排順序），「為什麼」與「覺得怎樣」的推論題變多。
- 設定頁預設打開 PM 5，標「挑戰」；PM 4 仍標「目標等級」。
- 冬天的書主角換穿冬裝，prompt 固定用：
  - Ben：`boy, short black hair, blue puffy winter jacket, red snow pants, red-and-white striped wool hat`
  - Mia：`girl, black hair in two small pigtails, yellow puffy winter jacket with white dots, white snow pants, white wool hat`
  - Dad：`man, short black hair, round glasses, navy winter jacket, jeans`
  - Sam：`boy with curly brown hair and no hat, light brown skin, green puffy winter jacket, black snow pants`——**一定要寫 "no hat"**，不寫的話每張帽子都不一樣。
- 新配角：
  - 倉鼠 Peanut：`a small round golden-brown hamster with a white tummy`
  - 獸醫：`a kind man vet (short grey hair, light-blue scrubs)`（眼鏡有時有有時沒有，沒有硬修）
- 這批遇到 Higgsfield 整個掛掉約 10 分鐘（502／無回應）。斷線那次的 batch 其實有 6 張生成成功：用 `show_generations(only_completed=false)` 找回來、看圖對頁碼，就不用重畫。

## 改標正式 PM 分級（2026-12-16）

家長問「PM 4 和 5 差在哪」，查了才發現網站的 PM 3／4／5 是 Claude 自己一級級加長的，不是學校的正式分級。家長要求：**做書時就要符合學校的正式分級**。

- 依據：Scholastic〈Key to the PMs〉Red–Green 版，每級 18 本故事書的字數中位數：L3 60、L4 75、L5 90、L6 113、L7 127、L8 141、L9 167、L10 180、L11 188、L12 212、L13 222、L14 235。另外：Red 結束約認得 50 個常見字、Yellow 結束約 100、Blue 結束約 160、Green 結束約 250；Yellow 的新字比例約每 21 個舊字 1 個新字；Green 才出現「開頭片語＋兩個子句」的長句。
- 改法（家長選「改標」而不是重寫）：書的文字和圖都不動，只依字數改 `level`：Book 2 → PM 4；Book 1、3–10 → PM 5；Book 13–14 → PM 7；Book 11–12、15–22 → PM 8；Book 24–26 → PM 12；Book 23 → PM 13。
- 書架改依色階分（Red 3–5、Yellow 6–8、Blue 9–11、Green 12–14），封面標各自的 PM 級數；紀錄頁也依色階算過關本數。舊紀錄裡存的 `level` 是舊數字，但畫面一律用 bookId 對回書，所以不受影響、不用升版號。
- 已知限制：只按字數和句型定級，沒有像出版社那樣嚴格控制常見字表和新字比例，所以同一級裡我們的書可能偏難一點。
- BC 參考（Abbotsford 學區給家長的 PM Benchmark 表）：一年級「達標」十一月 5–13、三月 11–16、六月 16–17。


## Red 知識類書 Book 27–30（2026-12-16，家長審過文字）

**為什麼：** 家長要 Red 等級、自然科學主題的書，目的是讓 Hunter **練讀知識類文章的方法**（看目錄、標題、圖說、詞彙頁），不只是換主題的故事書。家長選了做法 B：加上知識書的基本版面。

**考慮過的做法**
- A：只改寫法、版面不動。最快，但練不到目錄／標題／圖說，等於換主題的故事書。不選。
- **B（選了）：** 加目錄頁、每段小標題、圖說、最後的 Words to Know 詞彙頁；部分題目練這些方法。
- C：B 再加有箭頭標示的圖解。AI 每張圖不同，標示很難對準。這批不做。

**規格**
- 正式 PM 5（83–101 字）。官方 Red 的知識類書標在 PM 5–6，用 Red 學過的常見字加少數 Yellow 字；主題字（tadpole、shadow…）收進詞彙頁。每本 3–4 題。
- 4 本各用一種知識書寫法：27 How to Grow a Bean（教步驟）、28 Frogs（介紹）、29 Where Did the Ice Go?（解釋）、30 My Shadow（記錄，Mia 第一人稱）。
- 字數算「小標題＋內文＋圖說」，不算目錄和詞彙頁（那兩頁是重複的字）。

**資料格式**（`books.js`）
- 書加 `kind: 'nonfiction'`。內容頁可以有 `heading`（段落開頭那頁才有）和 `caption`（圖下一行小字）。兩者的字都可以點、都算進朗讀正確率。
- 第一頁是目錄頁 `{ contents: true }`，內容由各頁 `heading` 自動產生（標題＋頁碼），點一列就跳到那頁。最後一頁是詞彙頁 `{ glossary: [{ word, page }] }`，每個字配那一頁的圖當小縮圖、標頁碼，點字會念。這兩頁沒有自己的插圖、不算朗讀正確率。
- 知識書每頁右下角顯示頁碼（目錄才有用）。圖檔名 = 頁碼：`p0` 封面、`p2` 起是內容頁（`p1` 是目錄頁，沒圖）。
- 題目沿用 `choice`／`order`。目錄題的 `pages` 指向目錄頁，「回去找找看」會翻到目錄。`order` 可以帶自己的 prompt（教步驟的書要問 "What do you do first, next, and last?"）。

**插圖**
- 不用水彩繪本風，改用清楚、偏寫實的兒童科普書插畫風（正式知識書多用照片），一眼看出是知識書。主角是植物、動物和現象；Ben、Mia 出現在 29、30（照舊用參考圖），27 只畫小孩的手。
- 約 46 張，nano_banana_3，約 23 credits。

**書架：** 4 本都是 PM 5，放在 Red 色階裡，封面卡加一個「📘 知識」小標，跟故事書分得出來。

**做完後補記（插圖）**
- 知識書的 prompt 開頭：`Clear, realistic children's science book illustration: bright natural colors, clean detailed painting, true-to-life plants, animals and objects, simple uncluttered background, no text, no letters, no words, no labels.` 有 Ben／Mia 時加 `Ben is the boy and Mia is the girl in the reference images: keep their faces, hair and clothes, painted in the same clear style as the rest of the picture.`（人物還是會偏繪本風，可以接受）。
- **影子一定要寫方向**：「太陽在畫面最左邊、她背對太陽面向右、影子往右延伸」。第一版封面只寫 "the low sun behind her"，影子畫成朝向太陽，科學書不能這樣，重畫了。
- 青蛙 p9「The tail gets little.」第一版看不到尾巴，重畫時要寫 "still has a SHORT stubby tail … clearly visible"。
- 共 48 張（46 張＋2 張重畫），約 24 credits。

## Yellow 知識類書 Book 31–34（2026-12-16，家長審過文字）

官方 Yellow 知識書分在 PM 8–9（給 Yellow 要升 Blue 的孩子），所以這批標 **PM 8**：每本 134–154 字、7 題，
格式和 Red 知識書相同（目錄／小標題／圖說／Words to Know），但每頁 2–3 行、句子較長，並換了四種文體：

- Book 31 Spiders（介紹，152 字）
- Book 32 Make a Rain Gauge（教步驟，141 字；Ben、Mia、爸爸動手做）
- Book 33 Where Does Rain Come From?（解釋，151 字；水循環）
- Book 34 We Need Bees!（說服文，138 字；第 2 題問「這本書想讓你怎麼想」）

插圖 49 張，prompt 開頭沿用 Red 知識書的科普畫風。注意事項：
- 蜘蛛要寫 "Accurate but not scary"，否則會畫得太嚇人。
- 雨量計要寫明「瓶口剪下、倒過來塞進瓶身當漏斗」「尺直立貼在瓶身」，模型才畫得對。
- 有一張蜘蛛網圖自己加了白邊，重畫時 prompt 加 "no white border, no frame"。
- 圖表、筆記本頁面要寫 "no numbers"、"only simple drawn bars, no writing"，避免出現亂碼字。

## Yellow 故事書 Book 35–40（2026-12-25，家長審過文字）

全部標 **PM 8**，每本 150–153 字、15 頁、7 題（6 題選擇＋1 題排順序）：

- Book 35 The Big Box（151 字）：兄妹搶紙箱，箱子破了，最後一起做成城堡火箭
- Book 36 The New Boy（153 字）：Leo 剛來、還在學英文，Ben 用畫圖約他踢球
- Book 37 The Library Book（150 字）：Pip 咬壞圖書館的書，Mia 說實話
- Book 38 The Lights Go Out（152 字）：停電，廚房有怪聲，結果是 Pip
- Book 39 Pip and the Ducks（152 字）：五隻小鴨少一隻，Pip 找到牠
- Book 40 Lost at the Store（151 字）：Mia 在店裡走丟，留在原地找店員幫忙

**新配角的外觀描述**（沒有參考圖，畫續集時照抄）
- Leo：`boy with short wavy dark-brown hair, light tan skin, teal hoodie, beige pants`
- 老師：`woman teacher (curly brown hair, orange cardigan, a whistle around her neck)`
- 圖書館員：`a kind man librarian (short white beard, brown sweater vest over a light-blue shirt)`
- 店員：`a woman store worker (black hair in a bun, green apron over a white shirt)`
- Mia 借的書：`a picture book with a brown bear on its blue cover, no writing`

**插圖注意事項**（96 張＋10 張重畫，約 53 credits）
- 會重複出現的東西，每一頁都要重寫外觀。只寫 "an open picture book" 時，藍色的書變成紅色。
- 停電的場景要寫 "INDOORS … every lamp off"。只寫暗，門口會有燈；只寫 "a very dark house"，人會跑到屋外。
- 晚上的故事，每張有窗戶的圖都要寫窗外是夜空。
- 數量要寫死："exactly five … in total"；只要一隻時加 "only one duckling in the whole picture"。
- 「走去圖書館」要寫 "seen from behind, going toward the door"，不然會畫成走出來。

## Green 故事書 Book 41–50（2026-12-31，家長審過文字）

每本 7 題（6 題選擇＋1 題排順序），15 頁（Book 49 是 16 頁）：

- **PM 12**
  - Book 41 Pip Goes to School（214 字）：Pip 溜出門跟到學校，被准許留下來聽故事
  - Book 42 The Sandwich Thief（213 字）：野餐的三明治不見了，Pip 被冤枉，靠腳印找到浣熊
  - Book 43 Mia Learns to Swim（217 字）：Mia 怕水，一步一步學會游泳
  - Book 44 The Sleepover（213 字）：Sam 來過夜想家，Ben 把舊熊借他
- **PM 13**
  - Book 45 Who Ate the Carrots?（225 字）：紅蘿蔔一直少，晚上守著發現是兔子一家
  - Book 46 The School Play（222 字）：Ben 只演一棵樹，結果撐住了快倒的磚屋
  - Book 47 Stuck in the Elevator（219 字）：電梯卡住、寶寶大哭，Mia 扮機器人逗笑他
- **PM 14**
  - Book 48 Too Many Tomatoes（233 字）：番茄吃不完，拿去跟鄰居分享，換回蛋、蜂蜜和麵包
  - Book 49 The Whale Trip（238 字）：坐船等了很久，終於看到虎鯨
  - Book 50 Grandma's Treasure Hunt（235 字）：三個謎語找寶藏，找到奶奶的舊相簿

**新配角的外觀描述**（沒有參考圖，畫續集時照抄）
- Grandma：`kind old woman, short wavy silver hair, no glasses, lavender cardigan over a white blouse, long grey skirt`
- Uncle Jack：`man, short black hair, short black beard, no glasses, green sweater`
- 游泳老師 Amy：`young woman, short blonde hair, red long-sleeved swim shirt, black swim shorts`
- Sam 的媽媽：`woman with long curly brown hair, light brown skin, orange dress`
- 電梯裡的女人和寶寶：`young woman (long straight brown hair, pink coat)`、`baby boy (light-blue romper, a little tuft of brown hair)`
- Mr. Lee：`old man, white hair, straw hat, blue overalls`；Mrs. Hill：`old woman, grey hair in a bun, yellow apron over a blue dress`
- 賞鯨船船長：`woman, blonde hair in a braid, white captain hat, navy jacket`
- 班級老師（前面的書也出現過）要加眼鏡：`woman, curly brown hair, round glasses, orange cardigan, a whistle around her neck`。不寫的話有時戴、有時沒戴。
- 睡衣：Ben `blue-and-white striped long pajamas`、Sam `plain green long pajamas`；泳衣：Mia `yellow swim shirt with white dots and yellow swim shorts`

**插圖注意事項**（161 張＋32 張重畫，每張 0.5 credit）
- 下雨天的故事，每張有窗戶的圖都要寫 `grey sky and raindrops running down the window`，不寫就會出太陽。
- 鐘面的時間畫不準（九點畫成 8:30）。文字有說幾點時，寫 `no clock`，不要畫鐘。
- Ben 家是淺綠木牆、白色門廊、棕色大門。鄰居的房子要寫別的顏色，不然每家都長得一樣。
- 學校寫 `no flag, no flagpole`（不寫會出現美國國旗）；教室寫 `no posters, no board`（不寫牆上會有字母）。
- 船、睡袋、餅乾盒這種會重複出現的東西，每頁都要重寫外觀。
- 「嘴在水裡吹泡泡」要寫水面在鼻子下面、嘴和下巴在水下，不然泡泡會飄在空中。
- 「缺門牙」只寫 missing 會反過來畫出兩顆門牙，要描述成「上排中間一個空的黑洞、左右各一顆小牙」。
- 客廳場景常會自己多出一隻貓，要寫 `no cat`。

**Higgsfield 的用法**：批次工具（`generate_image_batch`、`jobs_wait`）的陣列參數會被拒絕。
改成一次送很多個 `generate_image`，prompt 放 sandbox 的 JSON 檔用 `{"ref": "sandbox:~/g/q.json#/4103"}` 帶入，再用 `show_generations` 拿網址。
