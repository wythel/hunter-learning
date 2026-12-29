# 認字小書 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. 家長已指示直接在同一個 session 執行。

**Goal:** 做出 5 關、20 個字、5 本小書的認字遊戲，第 1 關有插圖。

**Architecture:** 一關在開始時展開成一串步驟（複習、學字、聽音找字、排句子、讀書），`useGame` 依序走完。
字的紀錄存在獨立的 `hanziLog.js`。畫面每種步驟一個元件。

**Tech Stack:** 沿用專案現有的 Vite、React、Mantine、vitest，不加套件。

**Spec:** `dev-docs/superpowers/specs/2026-12-29-hanzi-books-design.md`

## Global Constraints

- 繁體字，不顯示注音；書的文字照 spec，一字不改。
- 只能用到當關為止學過的字。
- localStorage key `hunter.hanzi.v1`；所有存取包 try/catch，壞資料逐筆丟掉。
- 插圖 `public/hanzi/<levelId>/p<n>.webp`，每張 ≤ 60KB，圖上無文字。
- 語音 `zh-TW`，不可用粵語；lint 不超過 277。
- 不 commit、不部署，除非家長要求。

## Review Focus

- 語音清單晚載入或完全沒有國語 → 有提示，大人能看到要唸的內容（Task 1、4）。
- 快速連點 → 不會跳題或重複記錄（Task 3）。
- 句子有重複字（爸爸）→ 任一張都算對（Task 3）。
- 中途離開 → 已記錄的錯字還在，但不解鎖下一關（Task 3）。
- 直接打開鎖住的關卡 → 回到目前該玩的那關（Task 4）。

### Task 1: 發音
**Files:** `src/hooks/useSpeech.js`、`src/test/hooks.useSpeech.test.js`
**Produces:** `pickVoice` 對中文排除粵語；`useVoiceMissing(lang): boolean`
- [x] 測試：只有 `zh-HK` 時 `pickVoice(list,'zh-TW')` 為 null；有 `zh-CN` 時可退用
- [x] 測試：清單裡沒有國語、或 2.5 秒後仍是空的 → `useVoiceMissing` 為 true；`voiceschanged` 帶來國語 → false
- [x] 實作；清單非空但沒有國語時不出聲，英文行為不變

### Task 2: 題庫與紀錄
**Files:** `src/games/hanzi-books/data.js`、`src/utils/hanziLog.js`、兩個測試檔
**Produces:** `LEVELS`、`knownChars(levelId)`、`hanziOf(text)`、`clausesOf(level)`、`pageImage(levelId,n)`；
`loadHanziLog()`、`recordMiss(char)`、`recordHit(char)`、`completeLevel(id)`、`isUnlocked(log,id)`、`currentLevel(log)`、`reviewChars(log,known,limit=6)`
- [x] 測試：字表 20 字不重複、每關 4 字、書只用學過的字、新字在內文至少兩次、每關至少 3 個 3–6 字的句子
- [x] 測試：錯誤次數多的先複習，其次是最久沒看的；答對減 1、最低 0；壞資料被丟掉；storage 丟例外不會壞
- [x] 實作

### Task 3: 遊戲邏輯
**Files:** `src/games/hanzi-books/useGame.js`、`src/test/games.hanziBooks.useGame.test.js`
**Produces:** `buildSteps(level, log)`；`useGame({ level })`
- [x] 測試：步驟依序為複習 ≤6、學字 4、找字 8、排句 3、讀書 1；第 1 關沒有複習
- [x] 測試：選錯 → 記錄、拿掉該選項、鎖住 900ms；選對 → 只前進一次
- [x] 測試：排句的重複字任一張可用；讀書點同一個字只記一次；讀完才解鎖
- [x] 實作

### Task 4: 畫面與大廳
**Files:** `Settings.jsx`、`Game.jsx`、`App.jsx`、`Lobby.jsx`、`pokemonRoster.js` 與對應測試、`CLAUDE.md`
- [x] 測試：鎖住的關不能選；沒語音時有提示；圖壞掉顯示 emoji；大廳有第 19 張卡
- [x] 實作；結算畫面呼叫 `releaseBackGuard()`

### Task 5: 第 1 關插圖
- [x] 用 Ben、Pip 參考圖生成 6 張（`nano_banana_3`，4:3），逐張看過，不符重畫
- [x] 轉 webp；測試檢查第 1 關 6 張都在且 ≤ 60KB

### Task 6: 驗證
- [x] `npm run test:run`、lint 數量、暫存目錄 build、瀏覽器完整走一次第 1 關
