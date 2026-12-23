// app/page.js — 首頁（詳細設計書二章 §4.1：hero＋8 班卡片牆＋最新公告，僅此三塊、零演講內容）
// 資料一律經 lib/content.js 讀 content/，不 hard-code 課程資訊。
// 公告過濾發生在 build 時（SSG）——validUntil 過期即不出 HTML；公告異動要重新 build。
// title／description 沿用 layout 的預設（＝§4.1 SEO 規格），此處同值補 og 標籤（IA 章 §3 通則）。

import { getSite, getAnnouncements, getCourses, getCourseCards, getCurrentSemester, semesterPhase } from '@/lib/content';
import SemesterBanner from '@/components/SemesterBanner';
import CourseWall from '@/components/CourseWall';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/* ── 公告（§4.1 區塊 3）：build 時過濾與排序 ──────────────────────────
   規則：validUntil 早於建置日 → 濾掉；pinned 恆置頂；其餘依 date 新→舊；取前 5 則。
   超過 5 則或逾期即下架＝刻意決策（V1 不做公告歷史頁）。 */
function pickAnnouncements(maxItems = 5) {
  const raw = getAnnouncements();
  const items = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
  // 建置機時區不可靠，一律以台灣時間認定「今天」；ISO 日期字串可直接字典序比較
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const valid = items.filter((it) => it && (!it.validUntil || it.validUntil >= today));
  const pinned = valid.filter((it) => it.pinned).sort(byDateDesc);
  const rest = valid.filter((it) => !it.pinned).sort(byDateDesc);
  return [...pinned, ...rest].slice(0, maxItems);
}

/* ── 公告 body 的少量 markdown（粗體／連結／清單；schema §3.3 註記）──────
   不走 innerHTML：拆成 React 元素渲染，字串一律由 React 轉義（sanitize）。
   連結只認 https?:// 與站內根路徑（/…，補 BASE_PATH）；其他 scheme 當純文字。 */
function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^\s)]+\))/g);
  return parts.map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (link) {
      const [, label, url] = link;
      if (/^https?:\/\//.test(url)) {
        return (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        );
      }
      if (url.startsWith('/')) {
        return (
          <a key={i} href={`${BASE_PATH}${url}`}>
            {label}
          </a>
        );
      }
      return <span key={i}>{part}</span>;
    }
    return part;
  });
}

function renderBody(body) {
  const blocks = [];
  let list = null;
  String(body)
    .split(/\r?\n/)
    .forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ')) {
        if (!list) {
          list = [];
          blocks.push({ type: 'ul', items: list });
        }
        list.push(trimmed.slice(2));
      } else {
        list = null;
        if (trimmed) blocks.push({ type: 'p', text: trimmed });
      }
    });
  return blocks.map((block, i) =>
    block.type === 'ul' ? (
      <ul key={i}>
        {block.items.map((item, j) => (
          <li key={j}>{renderInline(item)}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{renderInline(block.text)}</p>
    )
  );
}

export async function generateMetadata() {
  const site = await getSite();
  const { brand, about } = site;
  // §4.1 SEO：title＝brand.name＋「｜東華大學 陳文盛 115-1 課程入口」（與 layout 預設同式，
  // 用 absolute 避免被 %s 模板再包一層）；description＝brand.description，null 時以 about 組中性一句。
  const title = `${brand.name}｜東華大學 ${about.name} ${brand.semester} 課程入口`;
  const description =
    brand.description ||
    `東華大學通識教育中心 ${about.name} ${brand.semester} 學期課程入口：課程介紹、評分方式、平台連結與上學期精選作品。`;
  return {
    title: { absolute: title },
    description,
    openGraph: {
      title, description, siteName: brand.name, locale: 'zh_TW', type: 'website',
      // 頁面層 openGraph 會整包蓋掉 layout 的，images 必須跟著帶（Next 淺合併）；
      // 路徑不加 BASE_PATH——metadataBase 已含子路徑（詳 layout.js 註記）
      images: ['/images/og-default.jpg'],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function HomePage() {
  const site = await getSite();
  const index = await getCourses();
  const semester = site.brand?.semester || index.semester || '115-1';
  const wallSemester = index.semester || semester;
  // 卡片牆依 courses.json 的 order 排序（§4.1 區塊 2）；缺筆由 validate 在 build 前擋下
  // getCourseCards＝索引筆＋sections[].time 節次短版（timeShort），AA/AB 雙班卡分流用
  const courses = [...getCourseCards()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const announcements = pickAnnouncements();

  return (
    <>
      <style>{`
        /* 頁首 sticky（globals §7），錨點跳轉預留頭部高度 */
        #courses, #announcements { scroll-margin-top: 76px; }
        /* 置頂公告：gold 淡底＋圖釘＋sr-only「置頂公告」（設計書 §5-4.3） */
        .ann article.pinned { background: var(--gold-tint); border-radius: 10px; padding: 12px 14px; margin: 8px 0; }
        .ann-video { display: block; width: 100%; max-width: 640px; margin: 10px 0 4px; border-radius: 8px; background: #000; }
        .ann .pin { margin-right: 4px; }
        /* 公告 body 的少量 markdown（段落與清單） */
        .ann-body p + p { margin-top: 6px; }
        .ann-body ul { margin: 4px 0 0; padding-left: 20px; font-size: 14px; color: var(--ink-60); }
        .ann-body li { margin: 2px 0; }
        /* 首屏公告速覽（2026-08-20 R3 移植②）：hero 下方細帶、日期＋標題，點了跳下方完整公告 */
        .news-brief { padding: 0; background: var(--gold-tint); border-block: 1px solid var(--line); }
        .news-brief .container { display: flex; flex-direction: column; gap: 2px; padding-top: 10px; padding-bottom: 10px; }
        .news-line { display: flex; align-items: baseline; gap: 12px; padding: 2px 0; text-decoration: none; }
        .news-line time { font-size: 12.5px; font-weight: 600; color: var(--gold-deep); font-variant-numeric: tabular-nums; white-space: nowrap; }
        .news-line .news-title { font-size: 14px; color: var(--ink); }
        .news-line:hover .news-title { text-decoration: underline; text-underline-offset: 3px; }
      `}</style>

      {/* 首頁大圖預先載入（React 19 會把 link 提升進 head；只掛首頁不掛全站） */}
      <link
        rel="preload"
        as="image"
        href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/images/bg/valley-hero.webp`}
        fetchPriority="high"
      />
      <SemesterBanner phase={semesterPhase(semester)} courseSemester={semester} currentSemester={getCurrentSemester()} page="首頁" />

      {/* 區塊 1：品牌 hero（立霧水彩溪谷全景＝影片同款畫風；globals §11-1），只掛首頁 */}
      <div className="hero hero-scene">
        <div className="container">
          {/* 文字欄：hero-copy 現只管排版（紙板已依陳文盛老師指示撤除，字深＋背景淡紗保可讀性） */}
          <div className="hero-copy">
            <h1>這學期，把 AI 用在真實任務上</h1>
            <p className="tag">
              八班課程、一個入口——課程介紹、評分方式、平台連結、上學期作品，開學前一次看清楚。
            </p>
            <ul className="chips">
              <li>問得出來</li>
              <li>查得到底</li>
              <li>做得出東西</li>
            </ul>
            <a className="cta" href="#courses">看 {semester} 課程</a>
          </div>
        </div>
      </div>

      {/* 首屏公告速覽（R3 移植②）：最新兩則的日期＋標題，內容不重複、點了跳區塊 3 完整公告 */}
      {announcements.length > 0 ? (
        <section className="news-brief" aria-label="最新公告速覽">
          <div className="container">
            {announcements.slice(0, 2).map((item) => (
              <a key={item.id} className="news-line" href="#announcements">
                <time dateTime={item.date}>{item.date.slice(5).replace('-', '/')}</time>
                <span className="news-title">{item.title}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {/* 區塊 2：8 班課程卡片牆（courses.json，依 order 排序；徽章三態見 CourseCard）
          卡片牆含篩選列（R3 移植①）＝CourseWall client 元件 */}
      <section id="courses" aria-labelledby="courses-title">
        <div className="container">
          <h2 id="courses-title">{wallSemester} 開課清單</h2>
          <CourseWall courses={courses} />
        </div>
      </section>

      {/* 區塊 3：最新公告（pinned 置頂、date 新→舊、取 5 則；無有效公告＝低調單行） */}
      <section id="announcements" aria-labelledby="announcements-title">
        <div className="container">
          <h2 id="announcements-title">最新公告</h2>
          {announcements.length === 0 ? (
            <p className="note">目前沒有公告</p>
          ) : (
            <div className="ann">
              {announcements.map((item) => (
                <article key={item.id} className={item.pinned ? 'pinned' : undefined}>
                  <time dateTime={item.date}>{item.date}</time>
                  <h3>
                    {item.pinned ? (
                      <>
                        <span className="pin" aria-hidden="true">📌</span>
                        <span className="sr-only">置頂公告：</span>
                      </>
                    ) : null}
                    {item.title}
                  </h3>
                  <div className="ann-body">{renderBody(item.body)}</div>
                  {item.video ? (
                    <video
                      className="ann-video"
                      controls
                      preload="none"
                      playsInline
                      poster={`${BASE_PATH}${item.video.poster}`}
                      aria-label={`${item.title}（預告短片）`}
                    >
                      <source src={`${BASE_PATH}${item.video.src}`} type="video/mp4" />
                    </video>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
