# 換學期（SEMESTER-SWITCH）——整站怎麼從 115-1 走到 115-2

> 2026-10-28 建；**2026-12-23 整份改寫**：115-2 改用新版（整學期 → 一週 → 一門課），版面由陳文盛老師定案。
> 舊做法（把 115-1 的班搬進 `unlisted`、改三處 semester、改寫死的「8 班」文案）**作廢**，那一版在本檔的 git 歷史裡。

## 0. 一眼看完

| 時間 | 站上長什麼樣 | 誰做 |
|---|---|---|
| **第一步：新版先放上去**（分支 `hub-1152`） | 首頁還是 115-1。新版在 `/1152/` 與 `/courses/11502-…/`：搜尋引擎不收錄、115-1 的頁面沒有連過去，知道網址的人才看得到 | ✅ 2026-12-23 已上線（陳文盛老師同意） |
| **平常：講者確定一場** | 填 `talks.json` 那一場，照 §2 | 洄瀾 |
| **第二步：換學期**（分支 `hub-1152-switch`，建議 2027-02-15 前後、最晚 2/22 加退選開始前） | `/` 變成 115-2；115-1 首頁固定在 `/1151/`；115-1 的課程頁、開課清單自動多一條「課程已結束、內容保留備查」；搜尋引擎開始收錄新版 | 時間由陳文盛老師決定 |

## 1. 資料與程式怎麼擺

```
app/(v1)/            115-1 舊版的頁面與外框（globals.css）。網址一個字不動
app/(s1152)/         115-2 新版的頁面與外框（s1152.css）。括號夾名不會出現在網址
app/global-not-found.js   404。站上有兩套外框，要在這裡指定用哪一套
components/s1152/App.js   新版的外殼：建置時先畫一份 HTML，進瀏覽器再依語言與今天日期重畫
lib/s1152/pages.js        新版所有畫面（只組字串）；ui.js＝介面字、art.js＝頁首流線、ink.js＝海報小圖
lib/s1152/data.js         把下面三個來源組起來
content/1152/courses.json              四班的教學計畫（中英）、行事曆、教室、學長姐作品的英文
content/courses/11502-ai-future/talks.json    演講課的講者與講題；同夾 course.json 只放基本資料與總海報
content/showcase/114-2.json            學長姐作品（中文與圖，新舊版共用）
content/site.json  currentSemester     現在是哪個學期。換學期只動這一個值，加上換首頁那個檔
```

- `site.json` 的 `brand.semester` 與 `courses.json` 的 `semester` 是**115-1 舊版自己的學期，換學期時不要改**。
- `courses.json` 的 `unlisted` 留著 `11502-ai-future`：單場演講頁、QR、行事曆靠它長出來。
- 網址一旦印在海報上就不能改：`/courses/11502-ai-future/`、`/courses/11502-ai-future/talks/tNN/`。
  舊錨點 `#talks` 在新版會打開「海報」分頁。
- QR 檔名：`talk-tNN.png` **只屬 11501-ai-future**（凍結不改），其他學期一律 `talk-<courseDir>-tNN.png`；
  加新課用 `python scripts/build-qr.py --only <courseDir>`，別把上學期的圖重出。

## 2. 日常填寫

| 事情發生 | 改哪裡 | 備註 |
|---|---|---|
| 講者與講題可以公開了 | `content/courses/11502-ai-future/talks.json` 該場：`status` → `confirmed`、`speaker`、`title`、`abstract`、`moe`、`time`；同時在 `content/1152/courses.json` 的 `talks.topicsEn` 補英文講題 | 這個 repo 是公開的，**還不能公開的先不要填**。英文講題沒補，validate #22 會擋 |
| 單場海報、總海報 | 腦 repo `workspace/teaching/tools/talk-course-manager/scripts/make_poster_1152.py --write-hub` 會寫圖檔與欄位 | 單場檔名 `11502-tNN-poster.webp`，直接蓋掉「講題確認後公布」的樣板 |
| 改課綱的字 | `content/1152/courses.json` | 這是教務系統教學計畫的同一份字：先問陳文盛老師，教務系統那份也要一起改 |
| 介面的字（按鈕、標籤） | `lib/s1152/ui.js`，少數在 `pages.js` 裡 | 中英一起改 |

每次改完：`npm run build` 全綠 → `python scripts/qa/walk_1152.py`、`python scripts/qa/pages_1152.py` → push →
`gh run list` 看 `deploy` 與 GitHub 的 pages build 都 completed → 線上實查。

## 3. 換學期那一天

1. `git fetch`；把 `hub-1152-switch` 跟最新 `origin/main` 合一次。這個分支只做三件事：
   `site.json` 的 `currentSemester` 改 `"115-2"`、`/` 換成新版首頁（舊首頁搬到 `/1151/`）、404 換新版外框。
2. `npm run build` → 上面兩支 `scripts/qa/` → push main。
3. 線上看五處：`/` 是 115-2 週次表、`/1151/` 有「已結束」那條、`/courses/11501-ai-future/talks/t01/` 照舊、
   `/courses/11502-it-apply/` 沒有 noindex、隨便打錯一個網址出現新版 404。
4. 要退回來＝revert 那一個合併提交，115-1 首頁就回到 `/`。

**換學期前要先做完**：單場演講頁（`/courses/11502-ai-future/talks/tNN/`）目前還是舊款外框，頁首寫 115-1；
第一場演講是 2027-03-05，海報上的 QR 會把人帶到這一頁。

## 4. 為什麼這樣設計

- **115-1 不另開「歷史站」、不改網址**：學生成果報告、教育部期末成果報告都引用 115-1 的網址與 QR。
- **新舊各用一套外框**：兩版樣式完全不同，共用一套 CSS 會互相影響；分開之後舊頁可以證明一個字沒變。
- **一個學期一個資料檔**：舊版一門課一份 `course.json`，全英班另有一份靠順序對齊的英文，容易漏改；
  新版中英成對放在一起，少一個英文就建不起來。
- **換學期只動一個值**：舊做法要同時改三個地方加六段寫死的文案，改一半站上就會同時出現兩個學期。
- **建置時先畫好一份**：搜尋引擎、關掉 JavaScript、或網路太慢載不到程式的人，都還看得到完整內容。

## 5. 怎麼驗「115-1 一個字沒變」

`origin/main` 與分支各跑一次 `npx next build`（`BASE_PATH` 設定要一樣），再 `node scripts/compare-v1.mjs <基準 out> <分支 out>`。
它剝掉腳本與建置雜湊後，逐頁比 HTML 與樣式內容。2026-12-23 第一次搬：26 頁零差異（並試過故意改一個字、一條樣式，都抓得到）。
換學期那次**預期會有差**：首頁換人、115-1 的課程頁多一條說明、字標改連 `/1151/`，其餘不該動。

## 6. 已知限制

- `.ics` 檔名與 UID 不帶課程資料夾：兩門演講課**同時**有尚未結束的同號場次才會撞，`build-ics.mjs` 撞到就 FAIL。
- 「12 場」在 schema、validate #6、舊版文案寫死；真的不是 12 場要一起鬆綁。
- 在 Windows 本機開 `out/`，舊版頁面會有一些 `__next.….txt` 讀不到（Next 在 Windows 產的檔名不同），
  只影響預先載入，點擊照樣能走；GitHub 上建的沒有這個問題。
- `scan-output.mjs` 的 Slido 白名單：115-2 新活動的 join code 若是 4 開頭 8 碼，會被當學號擋下，要加白名單。
