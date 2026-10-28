# 換學期（SEMESTER-SWITCH）——演講課與整站怎麼從 115-1 走到 115-2

> 洄瀾 2026-10-28 建，分支 `talks-1152`（還沒進 main）。這份講三件事：**資料怎麼擺**（§1）、
> **現在到開學前每天怎麼做**（§2）、**2 月開學前那一次切換怎麼按**（§3）。
> 要陳文盛老師拍板的事集中在 §6，本分支的驗證紀錄在 §7。
> 寫文件時的真值：教務處 115 學年度第 2 學期行事曆、腦 repo `talk-course-manager/scripts/plan-1152.json`
> （週五版）、Ted 2026-10-28 拍板「維持週五第 4–6 節、鐘點 3 節」。

## 0. 一眼看完

| 時間 | 站上長什麼樣 | 誰做 |
|---|---|---|
| **現在（本分支合併後）** | 首頁與卡片牆仍是 115-1。`/courses/11502-ai-future/` 與 12 場頁 `…/talks/t01/`–`t12/` 已建好：不列在首頁、搜尋引擎不收錄（noindex）、頂部橫幅「115-2 學期的課程頁，還在籌備」、徽章「115-2 學期・籌備中」、12 張占位卡「講者確認後公布」。 | 洄瀾（Ted 看過說可以才合併） |
| **講者一個個確定** | 填 `content/courses/11502-ai-future/talks.json` 那一場 → `npm run build` → push，和 115-1 一樣的日常。 | 洄瀾 |
| **開學前一次切換**（建議 2027-02-15 前後、最晚 2/22 加退選開始前） | 首頁與卡片牆變 115-2；115-1 的八個班搬進 `unlisted`：**網址一字不變、內容不變**，頂部多一條「115-1 學期的課程頁，課程已結束、內容保留備查」橫幅，`/courses/` 底部新增「歷屆課程」區列出它們。 | 洄瀾做、Ted 拍板時機 |

## 1. 資料怎麼擺（2026-10-28 定案）

- **一學期一個課程資料夾**：`content/courses/115NN-<課>/`。演講課每學期自己一份 `talks.json`
  （`schema/talks.schema.json` 的 `courseDir` 從常數 `11501-ai-future` 改成「＝所在資料夾名」，validate #5 對位）。
- **`content/courses.json` 分兩批**：
  - `courses`：本學期、首頁與 `/courses/` 卡片牆列出的班（115-1＝8 班；schema 不再鎖 8，1–12 班都行）。
  - `unlisted`：**建頁不列出**——下學期籌備中的課（開學前先長出頁面與 QR），以及上學期封存的課。
    形狀同 `courses` 的一筆；`slug` 兩批合併後全站唯一（validate #4）。
- **一門課相對「目前學期」的時相**（`lib/content.js` 的 `semesterPhase()`，比 `course.json.semester` 與 `courses.json.semester`）：

  | 時相 | 條件 | 課程頁 | 場次頁 |
  |---|---|---|---|
  | `current` | 同學期 | 一切照舊（本學期八個班 DOM 一個字不變） | 照舊 |
  | `past` | 早於目前學期 | 橫幅「已結束、內容保留備查」＋徽章「115-1 學期・已結束」；「怎麼選課」連結不出；「本週」高亮關；照常收錄 | 照舊（網址、QR、海報、教材連結全保留） |
  | `future` | 晚於目前學期 | 橫幅「還在籌備」＋徽章「籌備中」；`noindex`；「本週」高亮關 | `noindex`，其餘同款 |

- **演講課路由不綁學期**：`app/courses/[slug]/talks/[id]/page.js`、`app/courses/[slug]/talks/page.js`（轉址殼，
  client 部分搬到 `components/talks/TalksRedirectShell.js`）對每門 `kind=lecture-series` 的課（含 `unlisted`）都建。
  課名、海報牆錨點 `/courses/<slug>/#talks`、QR 路徑都由 slug 對回 `course.json`／`talks.json`。
- **QR 檔名**（`lib/content.js` `talkQrPath()` ＝ `scripts/build-qr.py` `talk_qr_name()`，兩邊同一條規則）：
  `talk-tNN.png` **只屬 11501-ai-future**（海報、talk-course-manager 腳本、對外文件都按這名字引用，凍結不改）；
  其他學期一律 `talk-<courseDir>-tNN.png`。加新課用 `python scripts/build-qr.py --only <courseDir>`，別把上學期的圖重出。
- **課程總海報點擊圖**：`public/images/courses/<courseDir>-poster-map.json`（`getPosterMap(courseDir)`）。
  115-2 海報出來時，腦 repo 的 `make_course_poster.py` 要把輸出檔名帶上 courseDir（它現在只會寫 11501 那個名字）。
- **閘門跟著改**：validate 新增 **#21 學期一致**（`courses.json.semester`＝`site.brand.semester`；`courses` 那批每門
  `course.json.semester`＝它；`unlisted` 同學期只警告），#4／#5／#6 都把 `unlisted` 一起算；
  `check-output.mjs`（urlcheck）、`build-ics.mjs`、`scripts/enrollment/check-links.cjs` 也都吃 `unlisted`，
  所以「頁面建在哪，檢查就跟到哪」。

## 2. 現在到開學前：日常填寫（不必等拍板）

| 事情發生 | 改哪裡 | 備註 |
|---|---|---|
| 講者答應一場 | `11502-ai-future/talks.json` 該場：`status` → `confirmed`、`speaker.{name,title,org}`、`title`、`abstract`、`moe`（至少一個）；`date` 已照週五版填好 | `time` 填 Ted 確認的開講時間（115-1 慣例 09:30，見 §6）；`venue` 教室確認後把「（待課務確認）」拿掉——12 場一起改 |
| 單場海報出來 | `poster: "/images/talks/…"`（檔名建議帶學期，別跟 115-1 的 `tNN-poster.webp` 撞名） | 導讀卡 `preread`、預告片 `teaser` 同 115-1 做法 |
| 課程總海報出來 | `course.json` `hub.coursePoster` ＋ `public/images/courses/11502-ai-future-poster-map.json` | 點擊圖由 `make_course_poster.py` 實量產出，別手改 |
| 星期幾、教室確認 | `course.json` `sections[0].time`／`room`／`timeNote` 改 `confirmed`；`talks.json` 12 場 `venue`；`whatToBring` 那行教室 | 若通識中心說統計表的週二生效，見 §6 第 1 條——日期整批重填 |
| AA 開課查詢有課程代碼 | `sections[0].code`、`systemId`（目前 `null`，課程頁自動不印） | 同時可補 `deckUrl`（要出課程介紹簡報才加；加了 `npm run decks` 就會產） |
| 115-2 教學計畫送出 | `intro.grading` 從 pending 物件改成 115-1 格式的 `pct／label／sub` 陣列、`gradingNote`；FAQ「怎麼評分」「要買課本」改 `confirmed` | 配分總和要＝100（validate #18） |
| Slido 開新活動 | `sections[0].slidoEvent`／`slidoEventUrl`（只有 deck 用；`scan-output.mjs` 的白名單要加新的 join code） | 115-1 的 3532771 不要抄進來 |
| 開學公告 | `content/announcements.json` | `validUntil` 過期自動不出 |

每次改完：`npm run validate` → `npm run build` 全綠 → push → `gh run list` 看 deploy 與 pages build → curl 線上實查
（`workspace/teaching/AGENTS.md` §3 的鐵則）。

## 3. 開學前那一次切換（一次做完、一次 push）

1. `git fetch`，從 `origin/main` 開分支（例：`semester-1152`）。
2. **`content/courses.json`**：
   - `semester` → `"115-2"`，`updated` → 當天；
   - 把 115-1 的 8 筆從 `courses` **整筆搬到 `unlisted`**（不改內容；`order` 留著沒關係）；
   - 115-2 的課進 `courses`：`11502-ai-future` 從 `unlisted` 搬回來，其他 115-2 開的課各建 `content/courses/11502-…/course.json`
     （哪幾門、AA／AB 怎麼分＝§6 第 4 條）；`order` 從 1 重排。
3. **`content/site.json`**：`brand.semester` → `"115-2"`；`brand.description` 的「115-1」與「八個班」改掉；
   `weekOneStart` → `"2027-02-22"`（W1 週一；課程頁「本週」高亮靠它）；`enrollUrl` 查一次教務處頁面還在不在。
4. **寫死「8 班」的文案**（程式裡，不是 content）：`app/page.js` hero「八班課程、一個入口」、
   `app/courses/page.js`「這學期的 8 班課程總覽」、`README.md` 第一段、`package.json` `description`——改成實際班數或不寫數字。
5. **`content/announcements.json`**：清掉 115-1 的舊公告（過期的本來就不出，但檔案整理一下）、加開學公告。
6. **`npm run build` 全綠**（validate #21 會擋「只改一半」）→ push main → `gh run list` 看 `deploy` 與 GitHub 的
   pages build 都 completed → curl 線上三處：首頁標題是 115-2、`/courses/11501-ai-future/talks/t01/` 仍 200 且內容同、
   `/courses/` 底部有「歷屆課程」。

切換時順手留意：

- `public/enrollment/11501/`（每日選課變化）是 115-1 專屬；115-2 要同款就另建 `11502/`，並把 `components/course/CourseHero.js`
  裡 `startsWith('11501-')` 那段改成通用。目前 11502 頁沒有這個連結，不影響。
- `scripts/enrollment/check-links.cjs` 已改成兩批都掃，115-1 搬進 `unlisted` 後它照樣會過。
- `content/showcase/`：115-2 的一般課若要列 115-1 作品，建 `115-1.json`（檔名＝semester，consent 規則同）。
- `scripts/scan-output.mjs` 的 Slido 白名單：115-2 新活動的 join code 若是 4 開頭 8 碼，會被當學號擋下，要加白名單。

## 4. 為什麼這樣設計（給之後接手的人）

- **不另開「歷史站」、不改 115-1 任何檔**：學生成果報告、教育部期末成果報告都會引用 115-1 的網址與 QR，
  搬資料夾或換檔名都會讓那些引用斷掉。所以封存＝「從 `courses` 搬到 `unlisted`」這一個動作，頁面照建。
- **`unlisted` 比「掃資料夾自動建頁」好**：這個 repo 的文化是 fail-closed、一切顯式；多一個資料夾就自動上線，
  太容易把半成品推出去。`unlisted` 要人手寫一筆，validate 又檢查它，才建。
- **時相由學期算、不另加欄位**：`course.json.semester` 本來就有；少一個要同步的開關，就少一種「忘了關」
  （auto-memory `cycle-end-switch-must-carry-cycle-id` 那次教訓）。
- **115-1 的 QR 檔名凍結、新學期帶 courseDir**：兩個學期的 t01 原本會互相覆蓋（`build-qr.py` 舊版一跑就把
  115-1 的 12 張換成 115-2 的網址）。這是本輪抓到的真實地雷。

## 5. 怎麼驗「115-1 一個字沒變」

- 分支與 `origin/main` 各 build 一次（同樣不設 `BASE_PATH`），比 `out/courses/11501-*/index.html` 與
  `out/courses/11501-ai-future/talks/*/index.html`：先剝掉 `<script>` 與 `/_next/static/` 雜湊（每次 build 都會變），
  再逐檔 diff；期望零差異。另比 `out/` 檔案清單：只准多 11502 的頁與 QR。
- 切換那次同樣跑一遍，再加 curl 線上。

## 6. 要陳文盛老師拍板或等外部確認的

1. **星期幾**：Ted 10/28 拍板維持週五；115-2 開課統計表（9/23）填的是週二，通識中心確認前以週五做。
   若週二生效：改用 `plan-1152.json` 的 `tuesdayVariant`——12 個日期、停課週（W7 4/6 兒童節補假）、
   `talks.json` 12 場 `date`、`course.json` 的 `weeklyPlan`／`weeklyPlanNote`／`phases`／`faq`／`sections[0].time` 整批重填。
2. **教室**：統計表教室欄空白；先寫「理工二館 ZT講堂 C101（待課務確認）」。
3. **首頁切換時機**：建議 2027-02-15 前後（§3），最晚 2/22 12:30 加退選開始前。
4. **115-2 到底開哪幾門課、AA／AB 怎麼分**：決定 `courses.json` 的 `courses` 內容，每門都要一份 `course.json`。
5. **115-2 評分配分與教科書**：教學計畫送出時定；現在是 pending（頁面顯示「評分方式開學前公布」）。
6. **場次開講時間**：115-1 是 09:30（上課 09:10、簽到後開講）；115-2 沿用就填 `time: "09:30"`。
7. **場次數**：經費試算只夠 10 場（總表 §2），但 schema 與頁面都寫死「恰 12 場」（`talks.schema.json`
   `minItems/maxItems: 12`、validate #6、頁面文案「十二場」「12 場系列演講」、徽章「演講課・12 場」）。
   若最後不是 12 場，這些要一起鬆綁——**先問這題，再排講者**。
8. **11502 頁面要不要在切換前就能被人看到**：現在是「網址直達可看、不列、noindex」。要完全藏起來，
   從 `unlisted` 拿掉那一筆即可（build 就不產）；要先給講者看，就把網址給他們。

## 7. 本分支的驗證紀錄（2026-10-28，msi、Node 26.3、Python 3.13）

| 項目 | 結果 |
|---|---|
| `npm run build`（不設 BASE_PATH） | 全綠：validate 0 錯 0 警告 → ics 寫 8 個（115-1 的 t05–t12；115-2 全 tba 略過）→ decks 9 份（11502 沒 `deckUrl`、不出）→ next build 41 頁 → scan PASS → urlcheck **40 條路由**（main 是 26；多的 14＝11502 課程頁＋轉址殼＋12 場）0 錯 → enrollment 兩支 PASS |
| 同一份對 `origin/main`（bca35d1）的 build 比對 | 共同的 **150 個 HTML 剝掉 `<script>` 與 `/_next/static/` 雜湊後零差異**；8 個 `.ics` 只差 `DTSTAMP`；其餘 26 個差異檔全是帶 build id 的 RSC `index.txt`。只在分支多出來的：11502 的 14 頁、13 張 QR、Next 內部檔。只在 main 的：無（Next 內部檔除外）。比對程式：洄瀾 session 暫存 `compare_out.py`（剝殼規則見 §5） |
| validate 負向測試 | 在暫存副本把 `site.json` 改 115-2、把 11502 同時列進 `courses`：#4 slug 重複、#21 兩條都正確 FAIL |
| QR | `build-qr.py --only 11502-ai-future`：13 張全部反向解碼通過；115-1 的 25 張檔案未動（`git diff` 空） |
| 本輪抓到並修掉的兩個雷 | ① `build-ics.mjs` 逐場跑到 115-2 的 tba t05 時把 115-1 剛寫的 `t05.ics` 當舊檔刪掉（第一次 build 的 `out/ics/` 少了 8 個檔）→ 刪檔延後到所有課跑完。② 課程頁把 pending 的 `grading` 用 `asArray()` 吃成空陣列，整區消失、頁內導覽 `#grading` 變死錨點 → pending 原樣交給元件畫水波 |
| 截圖（`docs/screenshots/`） | `20261028-11502-t01-tba.webp`（115-2 第 1 場占位頁：日期 2027-03-05、時間待定、教室待確認、QR 指向 11502）、`20261028-11502-course-skeleton.webp`（籌備中橫幅＋徽章、12 格緊湊牆、W1–W17）、`20261028-11501-t01-unchanged.webp`（115-1 第 1 場，與線上同） |
| 11502 頁面實查 | `<meta name="robots" content="noindex, nofollow">` 有；QR `src=/images/qr/talk-11502-ai-future-t01.png`；回海報牆連 `/courses/11502-ai-future/#talks`；11501 的 t01 沒有 robots、QR 仍 `talk-t01.png` |

## 8. 已知限制

- `.ics` 檔名 `public/ics/{id}.ics` 與 UID 不帶課程資料夾：兩門演講課**同時**有「尚未結束的 confirmed」同號場次才會撞，
  `build-ics.mjs` 加了守門（撞到就 FAIL）。實務上上學期的場次全過期、下學期的還是 tba，撞不到；真要支援再改檔名規則。
  本輪另修一個真的撞到的：舊版逐場跑到 115-2 的 tba t05 時，會把 115-1 剛寫好的 `t05.ics` 當舊檔刪掉
  （`out/ics/` 少了 t05–t12 才抓到）；現在刪檔延後到所有課跑完、確定沒別的課用同名才刪。
- 「12 場」在程式裡多處寫死（見 §6 第 7 條）。
- `site.json` 的 `i18n.en` 只做課程殼；演講課沒有英文殼，11502 也沒有。
- 腦 repo `make_course_poster.py` 的 poster-map 輸出檔名要補 courseDir（這邊只是讀）。
