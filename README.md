# NDHU TED Course Hub

陳文盛老師的課程入口網站。115-1：8 班課程頁、演講課互動總海報與單場頁（t01–t12）、作品展、成績查詢跳轉；115-2：四個班的新版課程網（`/1152/`）。
純靜態（SSG）、`content/` JSON 驅動、零後端、**零學生個資**。

**repo 位置（2026-08-26 確認）**：`D:\Ted_data\active\ndhu-ted-course-hub`——已搬出 wailan_agent、
自己一個 repo（遠端 `cwstedctw/ndhu-ted-course-hub`）。舊文件寫的「住在 wailan_agent 裡面」已不成立。

跟本站相鄰的兩個 repo（**不在本 repo 裡**，別搞混）：
`D:\Ted_data\active\ndhu-ai-courses`（教材館）、`D:\Ted_data\active\live-deck-kit`（現場回饋）。

來源文件（住在腦 repo `D:\Ted_data\wailan_agent`，本 repo 只引用、不同步）：

- 設計書真值：`workspace/outbox/20260702-wailan-course-hub-詳細設計書.md`
- 視覺基準：`workspace/teaching/tools/course-hub-prototype`（styles.css 設計 token 移植精修）
- 本 repo 根的 `SPEC.md`＝**2026-06-11 的歷史設計稿**，不是現行真值（見該檔首部警語）

## 技術架構（2026-07-02 晚，洄瀾裁決）

- Next.js（App Router）＋純 JavaScript（.js，不用 TypeScript）
- **不用 Tailwind**——全域 CSS 設計 token（`--*` 變數，自原型 styles.css 移植）
- `output: 'export'`、`trailingSlash: true`、`images.unoptimized: true`
- `basePath`／`assetPrefix` 吃環境變數 `BASE_PATH`（本機空字串；CI 設 `/ndhu-ted-course-hub`）
- 共用資料介面＝`lib/content.js`（`getSite()`、`getAnnouncements()`、`getCourses()`、`getCourseIndexEntries()`、`getCourseBySlug(slug)`、`getLectureCourses()`、`getTalks(courseDir)`、`getPosterMap(courseDir)`、`semesterPhase()`、`getShowcase()`），頁面一律經它讀 `content/`，不直接 import JSON
- 演講課路由不綁學期（2026-10-28）：`app/(v1)/courses/[slug]/talks/[id]/` 與 `[slug]/talks/` 對每門 `kind=lecture-series` 的課都建（含 `courses.json` 的 `unlisted`），115-1 的網址一字不變；換學期步驟見 `docs/SEMESTER-SWITCH.md`

### v1 裁決偏離計畫書之註記

計畫書 v1.0（2026-06-23）原訂 Tailwind 4＋Cloudflare Pages；v1 實作裁決改為
**全域 CSS token（無 Tailwind）**、**GitHub Pages 部署**（`BASE_PATH=/ndhu-ted-course-hub`）、
`/talks/` 轉址採靜態轉址殼（meta refresh＋`location.replace`）而非 `_redirects`。
設計書其餘規格照舊為真值。

## 指令

```bash
npm install
npm run dev        # 本機開發 http://localhost:3000/
npm run validate   # ajv 驗 content/ JSON（schema＋跨檔檢查＋班別語言 profile）
npm run ics        # 產演講行事曆 .ics
npm run decks      # 產 9 份課程介紹簡報 → public/decks/（需 Python 3）
npm run scan       # 掃 out/ 輸出（個資／internalNotes 防滲漏）
npm run urlcheck   # 掃 out/ 路由與資產參照是否斷鏈
npm run build      # 一條龍：validate → ics → decks → next build → scan → urlcheck
```

⚠️ `npm run build` 是 **五道閘門串起來**，任一道失敗就停。別只跑 `next build` 就以為過了——
內容錯與斷鏈都是在 next build 前後那幾道才拓得到。

正式建置模擬 CI 子路徑：`BASE_PATH=/ndhu-ted-course-hub npm run build`，輸出在 `out/`。

⚠️ **Windows 的 Git Bash 不能這樣下**：MSYS 會把 `/ndhu-ted-course-hub` 當成路徑轉成
`C:/Program Files/Git/ndhu-ted-course-hub`，next build 直接報
`Specified basePath has to start with a /`。改用 PowerShell
（`$env:BASE_PATH="/ndhu-ted-course-hub"; npm run build`）或在 bash 前面加 `MSYS_NO_PATHCONV=1`。
**而且別把 build 接管線**（`| tail`）——管線的退出碼是 tail 的，build 掛了你還是看到 exit 0。

## content/ 填寫指引

資料都在 `content/`（詳設計書第三章）：

```
content/
  1152/courses.json    115-2 新版的四班資料（中英成對；schema/semester.schema.json）
  site.json            全站設定（currentSemester＝現在是哪個學期、品牌、scoreUrl、頁尾署名、about、buildLog 開關）
  announcements.json   首頁公告
  courses.json         課程索引：courses（本學期卡片牆，115-1＝8 班）＋ unlisted（建頁不列出：
                       下學期籌備中／上學期封存）＋ slug→(courseDir, sectionId) 路由對照
  courses/<課程>/course.json   一課一檔；AA/AB 由 sections[] 建站展開
  courses/<演講課>/talks.json  演講課 12 場（11501-ai-future＝115-1；11502-ai-future＝115-2 骨架）
  showcase/114-2.json  上學期精選作品
```

JSON Schema 實際住在 **repo 根的 `schema/`**（不在 `content/` 裡）；
`scripts/validate-content.mjs` 兩個位置都吃得到，但新檔一律放 `schema/`。

填寫鐵律：

1. **零學生個資**——姓名、學號、成績、私訊內容一律不進 repo。
2. **禁 `internalNotes` 欄位**——任何 content 檔出現即 validate 失敗。
3. **未定資訊不編造**——用 pending 物件 `{"status":"pending","note":"…"}`，前端渲染成水波占位。
4. 繁體中文台灣用語；改完跑 `npm run validate` 再 commit。

### 班別語言 profile（2026-08-26 定案，AA 現在不是純中文了）

`sections[].langProfile` 宣告那一班的語言，兩班同樣吃一份 `course.json`：

| 班 | primary | mode | 頁面長什麼樣 |
|---|---|---|---|
| AI 概論 **AA**（EMI） | `en` | `en-primary-zh-support` | 英文為主、繁中在下方並列支援——**雙欄，不是 en-only** |
| AI 概論 **AB** | `zh-Hant-TW` | `zh-primary-en-terms` | 繁中可獨立完成，技術名詞首次附英文 |
| 其餘六班 | （未宣告） | — | 完全不受影響，DOM 與以前一模一樣 |

- 英文內容＝`course.json` 的 `en` 子樹（**索引對齊**中文本體）；
  共用 chrome（導覽、按鈕、狀態字）＝`site.json` 的 `i18n.en`。
- ⚠️ **fail-closed**：宣告了 `primary: "en"` 却缺任何一條英文字串，
  `npm run validate` 規則 #20 直接 FAIL、build 一起掛，**不會默默回落中文**。
  失敗訊息會把缺字清單逐條列出來，那就是你的待辦清單。
  元件裡那層中文 fallback 只是 runtime 防呆，不是「可以少寫英文」的許可。
- 本輪英文承諾範圍＝**課程殼＋上學期作品**（landing、17 週大綱、評量、FAQ、
  安全守則、求助、頁內導覽、showcase）。showcase 原本列為例外，**2026-08-26 陳文盛
  拍板納回範圍**，英文住在 `course.json` 的 `en.showcase`（**以 showcase id 為鍵**，
  不是索引，選件換人才不會整批錯位）。
  目前只剩**每週教材包**不在範圍內；全站 i18n（首頁、演講課、about、
  site header／footer）也另開一輪，別在 `i18n.en` 裡長第二份。
- 實作：`lib/i18n.js`（`makeL()`）、`components/course/Bi.js`（雙欄文字）。

### 一份內容、兩種輸出（2026-07-03 定案）

`content/courses/<課程>/course.json` 是每門課的**單一內容源**，餵兩個輸出：

1. **本站課程頁**——push 即上線。
2. **課程介紹簡報**（19 頁 deck）——老師端簡報產線讀**同一份** course.json 產出，供課堂投影。產線與課程私有備忘（internal notes、講者提醒）不在本 repo。

因此：改課程內容**一律改 course.json**，不要在頁面元件裡硬編；也不要為簡報另開第二份內容檔——內容分兩家一定漂移。schema 已保留 `sections[].deckName` 對應各班簡報名。

## 換學期、115-2 新版

115-2 起改用新版（整學期 → 一週 → 一門課、中英並列），115-1 舊版原樣留著：`app/(v1)/`＝舊版、`app/(s1152)/`＝新版，
兩套外框互不影響。新版的課程資料只有一份 `content/1152/courses.json`。哪些檔在做什麼、講者確定後改哪裡、
換學期那天怎麼做，全在 **`docs/SEMESTER-SWITCH.md`**。本檔其餘段落（course.json、langProfile、簡報產線）講的是 115-1 舊版。

動到新版之後，除了 `npm run build`，再跑這兩支（需 Python 的 playwright）：

```bash
python scripts/qa/walk_1152.py    # 照真人走法點一輪、課綱內容一句沒少
python scripts/qa/pages_1152.py   # 每頁 × 三語 × 幾種寬度：爆版、對比、漏翻、圖沒載入
python scripts/qa/serve.py        # 開本機預覽
```

## 部署：GitHub Pages

- `npm run build`（CI 設 `BASE_PATH=/ndhu-ted-course-hub`）→ 靜態檔在 `out/`，發佈到 GitHub Pages。
- `public/.nojekyll` 隨輸出帶出，避免 Pages 的 Jekyll 吃掉 `_` 開頭資源。
- 成績查詢按鈕直跳 V2 Apps Script `/exec`（真值在 `site.json` 的 `scoreUrl`），一律
  `target="_blank" rel="noopener noreferrer"`，站上零成績資料。

## 與設計書對應

| 本 repo | 設計書 |
|---|---|
| 路由與各頁規格（`app/`） | 第二章 IA／逐頁規格（含路由表、轉址規則） |
| `content/`＋`schema/`＋`lib/content.js` | 第三章 內容模型與資料工作流 |
| 建置管線、`scripts/`、部署 | 第四章 技術架構（部署改 GitHub Pages，見上註記） |
| 全域 CSS token、元件 | 第五章 設計系統與元件規格 |
| 里程碑與驗收 | 第六章 專案計畫與 QA |

`/build-log/` 頁待拍板（`site.json` 的 `buildLog.enabled=false`），v1 不產出此路由。
