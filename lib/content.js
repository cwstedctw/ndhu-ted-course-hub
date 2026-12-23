// lib/content.js — content/ JSON 的共用讀取介面（A4 實作，全站頁面一律經此讀資料）
// 裁決（2026-07-02）：fs＋path 同步讀、模組層快取即可——本站純 SSG（output: 'export'），
// 這些函式只在 build 時的 server component／generateStaticParams 裡執行。
// 鐵律：content 檔缺漏或格式錯誤時「大聲失敗」（throw），讓 build 掛掉，
// 不吞錯、不腦補預設值——資料正確性由 scripts/validate-content.mjs 在 build 前把關。
//
// 2026-10-28 換學期工程（docs/SEMESTER-SWITCH.md）：
//   - courses.json 多了 unlisted（建頁不列出）；getCourseIndexEntries() 一次拿兩批。
//   - 演講課資料不再寫死 11501-ai-future：getTalks(courseDir)、getPosterMap(courseDir)。
//   - semesterPhase() 判斷一門課相對「目前學期」是本學期／封存／籌備中。

import fs from 'node:fs';
import path from 'node:path';

const CONTENT_DIR = path.join(process.cwd(), 'content');

/** 同 process 內同一檔只讀一次（build 時會被多頁重複呼叫） */
const cache = new Map();

function readJson(...segments) {
  const filePath = path.join(CONTENT_DIR, ...segments);
  if (cache.has(filePath)) return cache.get(filePath);

  const relPath = path.relative(process.cwd(), filePath);
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    throw new Error(`[content] 讀不到 ${relPath}：${err.message}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error(`[content] ${relPath} 不是合法 JSON：${err.message}`);
  }

  cache.set(filePath, data);
  return data;
}

/** 全站設定：content/site.json（brand、scoreUrl、about、footerCredits、buildLog…） */
export function getSite() {
  return readJson('site.json');
}

/** 首頁公告：content/announcements.json（{ items: [...] }） */
export function getAnnouncements() {
  return readJson('announcements.json');
}

/**
 * 課程總索引：content/courses.json
 *   courses   本學期卡片牆（首頁與 /courses/ 列出）＋slug→(courseDir, sectionId) 對照
 *   unlisted  建頁不列出（2026-10-28 起）：下學期籌備中的課、上學期封存的課
 */
export function getCourses() {
  return readJson('courses.json');
}

/**
 * 索引筆清單（2026-10-28 換學期工程）。
 * courses.json 分兩批：
 *   courses   本學期、首頁與 /courses/ 列出的課
 *   unlisted  頁面照建、首頁不列——下學期籌備中的課（開學前先長出頁面與 QR），
 *             以及上學期封存的課（網址與內容保留：學生成果報告、教育部成果報告都還會引用）
 * 兩批的 slug 全站唯一（validate #4）。
 * 路由（generateStaticParams）用預設 includeUnlisted=true；卡片牆只看 listed（getCourseCards）。
 */
export function getCourseIndexEntries({ includeUnlisted = true } = {}) {
  const index = getCourses();
  const listed = Array.isArray(index?.courses) ? index.courses : [];
  const unlisted = includeUnlisted && Array.isArray(index?.unlisted) ? index.unlisted : [];
  return [...listed, ...unlisted].filter((c) => c && typeof c.slug === 'string');
}

/**
 * 現在是哪個學期＝site.json 的 currentSemester。
 * 2026-12-23 起跟 courses.json／brand.semester 分開：那兩個是 115-1 舊版頁面自己的學期，不再改；
 * 115-2 起每學期自成一區（app/(s1152)/、content/1152/），換學期只動 currentSemester。
 */
export function getCurrentSemester() {
  return getSite().currentSemester;
}

/** "115-1" → 1151（可比大小）；格式不合回 null */
export function semesterKey(semester) {
  const m = typeof semester === 'string' ? semester.match(/^(\d{3})-([12])$/) : null;
  return m ? Number(m[1]) * 10 + Number(m[2]) : null;
}

/**
 * 一門課相對目前學期的時相：
 *   'current'  本學期（首頁列出的那批）
 *   'past'     早於目前學期＝封存頁（網址與內容保留、首頁不列、/courses/ 歷屆區列出）
 *   'future'   晚於目前學期＝籌備中（頁面先長出來給人預覽、不列、不給搜尋引擎收錄）
 *   'unknown'  任一邊缺或格式不合
 * 課程頁用它決定橫幅、徽章、noindex 與「本週」高亮要不要開。
 */
export function semesterPhase(courseSemester, currentSemester = getCurrentSemester()) {
  const a = semesterKey(courseSemester);
  const b = semesterKey(currentSemester);
  if (a == null || b == null) return 'unknown';
  if (a === b) return 'current';
  return a < b ? 'past' : 'future';
}

/**
 * 以路由 slug 取單一「班」的完整資料。
 *
 * 流程（設計書第二章 §4.3「資料組裝」）：
 *   1. courses.json 以 slug 查到 indexEntry（含 courseDir＋sectionId）——courses 與 unlisted 兩批都查
 *   2. 載入 content/courses/{courseDir}/course.json
 *   3. sectionId 非 null → 取 sections[] 中 id 相符那筆；
 *      sectionId 為 null（單班課）→ 取 sections[0]
 *
 * @param {string} slug 例：'11501-ai-intro-aa'
 * @returns {{ course: object, section: object, indexEntry: object }}
 */
export function getCourseBySlug(slug) {
  const indexEntry = getCourseIndexEntries().find((c) => c.slug === slug);
  if (!indexEntry) {
    throw new Error(`[content] courses.json 找不到 slug「${slug}」（courses 與 unlisted 都查過）`);
  }

  const course = readJson('courses', indexEntry.courseDir, 'course.json');
  const sections = Array.isArray(course.sections) ? course.sections : [];

  let section = null;
  if (indexEntry.sectionId == null) {
    section = sections[0] ?? null;
  } else {
    section = sections.find((s) => s && s.id === indexEntry.sectionId) ?? null;
  }
  if (!section) {
    throw new Error(
      `[content] courses/${indexEntry.courseDir}/course.json 的 sections[] 對不上 ` +
        `sectionId=${JSON.stringify(indexEntry.sectionId)}（slug「${slug}」）`
    );
  }

  return { course, section, indexEntry };
}

/**
 * 卡片牆用：courses.json 索引筆＋該班上課節次短版 timeShort ＋授課語言短版 langShort。
 * 真值仍是 course.json 的 sections[]（單一來源，索引不複製時間與語言欄位）；
 * timeShort 只取「・」前的節次段（例「週一 第 8–10 節」），AA/AB 雙班卡靠它一眼分流。
 * time 缺或非字串 → timeShort=null（卡片 meta 自動略過）。
 *
 * langShort（2026-09-02 新增）：由 sections[].langProfile.mode 衍生。
 * 起因＝memory/course-conventions.md 明文要求「AA 卡標『全英語 EMI』、AB 標中文」，
 * 而兩張卡當時逐字相同、全站掃 EMI 零命中——外籍生從公開入口看不出 AA 是全英語班。
 * 同一節規則上方還警告「AA/AB 不可當『同內容挑一班』呈現，選課關鍵在語言」。
 * mode 沒對到已知值 → langShort=null（單班課本來就沒有 langProfile，卡片自動略過）。
 */
const LANG_SHORT = {
  'en-primary-zh-support': '全英語 EMI',
  'zh-primary-en-terms': '中文授課',
};

function withCardFields(entry) {
  const { section } = getCourseBySlug(entry.slug);
  const time = typeof section?.time === 'string' ? section.time.trim() : '';
  const mode = section?.langProfile?.mode;
  return {
    ...entry,
    timeShort: time ? time.split('・')[0].trim() : null,
    langShort: (typeof mode === 'string' && LANG_SHORT[mode]) || null,
  };
}

/** 首頁與 /courses/ 卡片牆：只有 courses（本學期列出的那批） */
export function getCourseCards() {
  const index = getCourses();
  const list = Array.isArray(index.courses) ? index.courses : [];
  return list.map(withCardFields);
}

/**
 * /courses/ 頁「歷屆課程」用（2026-10-28）：unlisted 裡學期早於目前學期的課，
 * 卡片欄位同 getCourseCards，另帶 semester（分組標題用）。
 * 籌備中（future）的課不在此列——還沒開課、不給人點；學期新→舊、同學期照 order。
 */
export function getArchivedCourseCards() {
  const index = getCourses();
  const current = getCurrentSemester();
  const unlisted = Array.isArray(index?.unlisted) ? index.unlisted : [];
  return unlisted
    .filter((entry) => entry && typeof entry.slug === 'string')
    .map((entry) => {
      const { course } = getCourseBySlug(entry.slug);
      return { ...withCardFields(entry), semester: course?.semester ?? null };
    })
    .filter((card) => semesterPhase(card.semester, current) === 'past')
    .sort(
      (a, b) =>
        (semesterKey(b.semester) ?? 0) - (semesterKey(a.semester) ?? 0) ||
        (a.order ?? 99) - (b.order ?? 99)
    );
}

/** kind=lecture-series 的課（含 unlisted）——演講課路由的 generateStaticParams 用 */
export function getLectureCourses() {
  return getCourseIndexEntries().filter(
    (c) => c.kind === 'lecture-series' && typeof c.courseDir === 'string'
  );
}

/** 演講課 12 場：content/courses/<courseDir>/talks.json（2026-10-28 起不綁 11501-ai-future） */
export function getTalks(courseDir) {
  if (typeof courseDir !== 'string' || !courseDir) {
    throw new Error(
      '[content] getTalks(courseDir) 需要課程資料夾名（例：11501-ai-future）——演講課路由不再寫死學期'
    );
  }
  return readJson('courses', courseDir, 'talks.json');
}

/**
 * 單場頁 QR 圖路徑（public/images/qr/）。
 * 115-1 那 12 張沿用上線以來的扁平檔名 talk-tNN.png——海報、talk-course-manager 的腳本
 * 與對外文件都按這個名字引用，凍結不改；其他學期的課一律帶 courseDir：
 * talk-<courseDir>-tNN.png，兩個學期的 t01 才不會互相覆蓋。
 * scripts/build-qr.py 用同一條規則出圖，兩邊要一起改。
 */
export const LEGACY_FLAT_QR_COURSE_DIR = '11501-ai-future';

export function talkQrPath(courseDir, talkId) {
  return courseDir === LEGACY_FLAT_QR_COURSE_DIR
    ? `/images/qr/talk-${talkId}.png`
    : `/images/qr/talk-${courseDir}-${talkId}.png`;
}

/** 上學期精選作品：content/showcase/114-2.json（V1 只有 114-2 一檔） */
export function getShowcase(semester = '114-2') {
  return readJson('showcase', `${semester}.json`);
}

/**
 * 課程總海報點擊地圖：public/images/courses/<courseDir>-poster-map.json
 * 由腦 repo talk-course-manager/scripts/ 的海報程式與海報「同一次渲染」產出
 * （115-1＝make_course_poster.py，115-2＝make_poster_1152.py）——
 * 12 格照片牆的百分比座標，課程頁拿來在海報上鋪「點講者照片進場次頁」的透明連結。
 * 別手改這個檔：海報重出時地圖會一併重出。
 *
 * 與 readJson 的鐵律差一點：檔案「不存在」回 null（課程頁自動退回 12 張海報牆，
 * 下學期海報還沒出時就是這個狀態）；存在但格式壞仍大聲失敗，讓 build 掛掉。
 */
export function getPosterMap(courseDir) {
  if (typeof courseDir !== 'string' || !courseDir) {
    throw new Error('[content] getPosterMap(courseDir) 需要課程資料夾名（例：11501-ai-future）');
  }
  const filePath = path.join(
    process.cwd(), 'public', 'images', 'courses', `${courseDir}-poster-map.json`
  );
  if (cache.has(filePath)) return cache.get(filePath);

  if (!fs.existsSync(filePath)) {
    cache.set(filePath, null);
    return null;
  }

  const relPath = path.relative(process.cwd(), filePath);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`[content] ${relPath} 不是合法 JSON：${err.message}`);
  }
  const cells = Array.isArray(data?.cells) ? data.cells : [];
  const ok = (n) => typeof n === 'number' && Number.isFinite(n);
  if (
    cells.length === 0 ||
    cells.some((c) => !c || typeof c.id !== 'string' || ![c.x, c.y, c.w, c.h].every(ok))
  ) {
    throw new Error(`[content] ${relPath} 的 cells 格式不對——請用產海報的那支程式重出，別手改`);
  }

  cache.set(filePath, data);
  return data;
}
