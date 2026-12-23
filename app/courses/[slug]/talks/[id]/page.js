// 單場演講詳情頁 /courses/[slug]/talks/[id]/（每門演講課 t01–t12 十二頁全建）
// 依據：詳細設計書 §4.5（區塊規格）、§3.6（talks.json schema）、§5.4（Event JSON-LD 僅 confirmed 產出）
// 資料一律走 lib/content.js 的 getTalks(courseDir)，頁面不自己讀檔。
//
// 2026-10-28 換學期工程（docs/SEMESTER-SWITCH.md）：路由從寫死 11501-ai-future 改成依 courses.json 的 slug——
// 115-1 的網址 /courses/11501-ai-future/talks/t01/ 一字不變，115-2 的 11502-ai-future 長出同款頁面。
// 課名、海報牆錨點、QR 路徑都由 slug 對回 course.json／talks.json；courses.json 的 unlisted（籌備中／封存）也建。

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCourseBySlug, getLectureCourses, getTalks, semesterPhase, talkQrPath } from '@/lib/content';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

const MOE_LABELS = {
  b1_ethics: '倫理法律', b1_rights: '權益尊重', b2_risk: '資安風險',
  b2_verify: '資訊查核', b3_impact: '社會影響', b3_account: '人類當責',
  legal: '法律', ethical: '倫理', application: '應用' // 舊資料相容
};
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/* ── 課程脈絡：slug → courseDir、課名（長／短）、海報牆錨點、學期時相 ── */

function resolveCourse(slug) {
  const { course, indexEntry } = getCourseBySlug(slug);
  if ((course?.kind || indexEntry?.kind) !== 'lecture-series') return null;
  const full = course?.name || indexEntry?.name || '';
  return {
    slug,
    courseDir: indexEntry.courseDir,
    full,
    short: full.split('：')[0], // 「AI未來應用與趨勢探索：洄瀾的智慧未來」→ 冒號前那段
    wallHref: `/courses/${slug}/#talks`,
    phase: semesterPhase(course?.semester),
  };
}

/* ── 資料存取（容錯：getTalks() 可能回整份物件或純陣列） ── */

function listTalks(courseDir) {
  const data = getTalks(courseDir);
  const talks = Array.isArray(data) ? data : data && Array.isArray(data.talks) ? data.talks : [];
  return [...talks].sort((a, b) => talkNo(a) - talkNo(b));
}

function talkNo(talk) {
  if (typeof talk.no === 'number') return talk.no;
  const digits = String(talk.id || '').replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function findTalk(courseDir, id) {
  const talks = listTalks(courseDir);
  const index = talks.findIndex((t) => t.id === id);
  if (index === -1) return { talk: null, prev: null, next: null };
  return {
    talk: talks[index],
    prev: index > 0 ? talks[index - 1] : null,
    next: index < talks.length - 1 ? talks[index + 1] : null,
  };
}

/* ── 顯示小工具 ── */

function formatDate(iso) {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${iso}（週${WEEKDAYS[d.getUTCDay()]}）`;
}

function squeeze(text, max = 155) {
  if (!text) return '';
  const flat = String(text).replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

function speakerLine(speaker) {
  if (!speaker) return null;
  const parts = [speaker.title, speaker.org].filter(Boolean);
  return parts.length ? parts.join('・') : null;
}

/* ── schema.org Event JSON-LD（僅 confirmed；欄位不足不產） ── */

function buildEventJsonLd(talk) {
  if (!talk || talk.status !== 'confirmed') return null;
  if (!talk.title || !talk.date || !talk.speaker?.name) return null;

  const performer = { '@type': 'Person', name: talk.speaker.name };
  if (talk.speaker.title) performer.jobTitle = talk.speaker.title;
  if (talk.speaker.org) performer.affiliation = { '@type': 'Organization', name: talk.speaker.org };

  const event = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: talk.title,
    startDate: talk.time ? `${talk.date}T${talk.time}:00+08:00` : talk.date,
    performer,
  };
  if (talk.venue) event.location = { '@type': 'Place', name: talk.venue };
  return event;
}

/* ── 靜態路由：每門演講課 × t01–t12 全建（tba 亦建占位詳情頁），其餘落 404 ── */

export const dynamicParams = false;

export function generateStaticParams() {
  // 每門 kind=lecture-series 的課（含 courses.json 的 unlisted：籌備中／封存）× 它的 t01–t12
  return getLectureCourses().flatMap((c) =>
    listTalks(c.courseDir).map((talk) => ({ slug: c.slug, id: talk.id }))
  );
}

export async function generateMetadata({ params }) {
  const { slug, id } = await params;
  const ctx = resolveCourse(slug);
  if (!ctx) return { title: '找不到場次' };
  const { talk } = findTalk(ctx.courseDir, id);
  if (!talk) return { title: `找不到場次｜${ctx.short}` };

  // 籌備中的學期（phase=future）：頁面先長出來給人預覽，但不給搜尋引擎收錄——
  // 「講者確認後公布」的占位頁被收錄只會誤導。本學期與封存學期照常收錄。
  const robots = ctx.phase === 'future' ? { index: false, follow: false } : null;
  const withRobots = (meta) => (robots ? { ...meta, robots } : meta);

  const no = talkNo(talk);
  if (talk.status === 'tba') {
    return withRobots({
      title: `第 ${no} 場演講（敬請期待）｜${ctx.short}`,
      description: `「${ctx.full}」12 場系列演講第 ${no} 場，講者與講題確認後於本頁公布。`,
    });
  }
  // 講者已敲定、講題還沒回來：別再說「講者確認後公布」，那已經不是事實
  if (!talk.title) {
    const who = talk.speaker?.name ? `講者${talk.speaker.name}` : '講者';
    return withRobots({
      title: `第 ${no} 場演講（講題公布中）｜${ctx.short}`,
      description: `「${ctx.full}」12 場系列演講第 ${no} 場，${who}已確認，講題確認後於本頁公布。`,
    });
  }

  const title = talk.speaker?.name
    ? `${talk.title}｜${talk.speaker.name}｜${ctx.short}`
    : `${talk.title}｜${ctx.short}`;
  const description =
    squeeze(talk.abstract) || `「${ctx.full}」12 場系列演講第 ${no} 場。`;

  if (talk.status === 'cancelled') {
    const note = talk.cancelNote || '停課';
    return withRobots({
      title: `【${note}・本場取消】${title}`,
      description: `第 ${no} 場因${note}取消。${description}`,
    });
  }

  const openGraph = { title, description };
  if (talk.poster) openGraph.images = [`${BASE}${talk.poster}`];
  return withRobots({ title, description, openGraph });
}

/* ── 頁面 ── */

export default async function TalkDetailPage({ params }) {
  const { slug, id } = await params;
  const ctx = resolveCourse(slug);
  if (!ctx) notFound();
  const { talk, prev, next } = findTalk(ctx.courseDir, id);
  if (!talk) notFound();

  const no = talkNo(talk);
  const isTba = talk.status === 'tba';
  const isDone = talk.status === 'done';
  const isCancelled = talk.status === 'cancelled';
  const cancelNote = talk.cancelNote || '停課';
  const jsonLd = buildEventJsonLd(talk);
  const dateText = formatDate(talk.date);

  return (
    <article className="tdp">
      <style>{tdpCss}</style>
      {jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      ) : null}

      <p>
        <Link className="tdp-back" href={ctx.wallHref}>← 回十二場演講</Link>
      </p>
      <p className="tdp-course">{ctx.full}——12 場系列演講</p>

      <header className="tdp-head">
        <p className="tdp-badges">
          <span className="tdp-no">第 {no} 場</span>
          {isDone ? <span className="tdp-done">已結束</span> : null}
          {isCancelled ? <span className="tdp-cancel">{cancelNote}・本場取消</span> : null}
        </p>
        <h1>
          {talk.title
            ? talk.title
            : isTba
              ? `第 ${no} 場演講（敬請期待）`
              : '講題公布中'}
        </h1>
        <ul className="tdp-meta" aria-label="時間與地點">
          <li className={dateText ? '' : 'pending'}>{dateText || '日期待定'}</li>
          <li className={talk.time ? '' : 'pending'}>{talk.time || '時間待定'}</li>
          <li className={talk.venue ? '' : 'pending'}>{talk.venue || '地點待定'}</li>
        </ul>
        {Array.isArray(talk.moe) && talk.moe.length > 0 ? (
          <ul className="tdp-moe" aria-label="教育部指標面向">
            {talk.moe.map((key) => (
              <li key={key}>{MOE_LABELS[key] || key}</li>
            ))}
          </ul>
        ) : null}
      </header>

      {isCancelled ? (
        <div className="tdp-cancel-box" role="status">
          <strong>本場因{cancelNote}取消。</strong>
          {dateText ? `原訂 ${dateText} 上午的演講不舉行，` : ''}當天不用到講堂。
        </div>
      ) : null}

      {isTba || !talk.speaker?.name ? (
        <div className="tdp-ripple" role="status">
          講者確認後公布
          <br />
          <small>講者、講題與摘要確認後，會在本頁更新。</small>
        </div>
      ) : (
        <section className="tdp-speaker" aria-label="講者介紹">
          {talk.speaker.photo ? (
            <img
              className="tdp-photo"
              src={`${BASE}${talk.speaker.photo}`}
              alt={`講者 ${talk.speaker.name} 照片`}
              width={84}
              height={84}
              loading="lazy"
            />
          ) : (
            <span className="tdp-avatar" aria-hidden="true">{talk.speaker.name.charAt(0)}</span>
          )}
          <div>
            <p className="tdp-spk-name">{talk.speaker.name}</p>
            {speakerLine(talk.speaker) ? <p className="tdp-spk-org">{speakerLine(talk.speaker)}</p> : null}
            {talk.speaker.links?.length ? (
              <ul className="tdp-spk-links">
                {talk.speaker.links.map((l) => (
                  <li key={l.url}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${talk.speaker.name}的${l.label}（另開新分頁）`}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      )}

      {!isTba ? (
        <section aria-label="演講摘要">
          <h2>演講摘要</h2>
          {talk.abstract ? (
            talk.abstract
              .split(/\n+/)
              .filter((p) => p.trim())
              .map((p, i) => (
                <p className="tdp-abstract" key={i}>{p}</p>
              ))
          ) : (
            <div className="tdp-ripple">摘要整理中，確認後公布</div>
          )}
        </section>
      ) : null}

      {/* materials 開講前＝「講前預習資料」（講者先給的投影片／影片，2026-09-04 起：第 1 場洪耀明先寄來），
          講完改 status=done 就變「演講回顧資料」——同一個欄位、兩個標題，不另開 schema 欄位。
          放在摘要正下方而不是頁尾：學生來這頁是先看「講什麼」，預習資料緊接著最順手。 */}
      {!isTba && Array.isArray(talk.materials) && talk.materials.length > 0 ? (
        <section aria-label={isDone ? '演講回顧資料' : '講前預習資料'}>
          <h2>{isDone ? '演講回顧資料' : '講前預習資料'}</h2>
          {!isDone ? (
            <p className="tdp-abstract">講者先提供的資料，開講前看過一遍，當天更聽得進去。連結另開新視窗；檔案放在校內雲端，要用東華（gms）Google 帳號登入才看得到。</p>
          ) : null}
          {!isDone && talk.teaser ? (
            <video
              className="tdp-teaser"
              controls
              preload="none"
              playsInline
              poster={`${BASE}${talk.teaser.poster}`}
              aria-label={`第 ${no} 場預告短片`}
            >
              <source src={`${BASE}${talk.teaser.src}`} type="video/mp4" />
            </video>
          ) : null}
          {!isDone && talk.preread ? (
            <a href={`${BASE}${talk.preread}`} target="_blank" rel="noopener noreferrer" title="在新分頁開啟講前導讀原圖">
              <img
                className="tdp-preread"
                src={`${BASE}${talk.preread}`}
                alt={`第 ${no} 場講前導讀${talk.title ? `：${talk.title}` : ''}`}
                loading="lazy"
              />
            </a>
          ) : null}
          <ul className="tdp-materials">
            {talk.materials.map((m) => (
              <li key={m.url}>
                <a href={m.url} target="_blank" rel="noopener noreferrer">{m.label}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {talk.worksheetUrl ? (
        <p className="tdp-worksheet-row">
          <a className="cta tdp-worksheet" href={talk.worksheetUrl} target="_blank" rel="noopener noreferrer">
            填學習單
          </a>
          <span className="tdp-note">（另開新視窗）</span>
        </p>
      ) : null}

      {!isTba && talk.poster ? (
        <section aria-label="演講海報">
          <h2>演講海報</h2>
          <a href={`${BASE}${talk.poster}`} target="_blank" rel="noopener noreferrer" title="在新分頁開啟海報原圖">
            <img
              className="tdp-poster"
              src={`${BASE}${talk.poster}`}
              alt={`第 ${no} 場演講海報${talk.title ? `：${talk.title}` : ''}`}
              loading="lazy"
            />
          </a>
          <p className="tdp-note">點海報可在新分頁開啟原圖。</p>
        </section>
      ) : null}

      {/* QR 檔名規則見 lib/content.js talkQrPath：115-1 沿用 talk-tNN.png、其他學期帶 courseDir */}
      <section className="tdp-qr" aria-label="用手機接著看">
        <img
          className="tdp-qr-img"
          src={`${BASE}${talkQrPath(ctx.courseDir, talk.id)}`}
          alt={`第 ${no} 場頁面的 QR code`}
          width="104"
          height="104"
          loading="lazy"
        />
        <p className="tdp-qr-cap">
          用手機接著看
          <span>掃描就能在手機上開這一場</span>
        </p>
      </section>

      <nav className="tdp-nav" aria-label="場次導覽">
        <span>
          {prev ? <Link href={`/courses/${slug}/talks/${prev.id}/`}>← 第 {talkNo(prev)} 場</Link> : null}
        </span>
        <Link href={ctx.wallHref}>回十二場演講</Link>
        <span>
          {next ? <Link href={`/courses/${slug}/talks/${next.id}/`}>第 {talkNo(next)} 場 →</Link> : null}
        </span>
      </nav>
    </article>
  );
}

/* ── 頁內樣式（吃全站 token、附 fallback 值；水波占位與全站 .ripple 同款） ── */

const tdpCss = `
.tdp { max-width: 820px; margin: 0 auto; padding: 28px 20px 44px; }
.tdp-back { font-size: 14px; color: var(--teal-dark, #0A5958); }
.tdp-course { font-size: 13px; color: var(--ink-40, #8B8779); margin: 10px 0 0; }
.tdp-head { margin: 6px 0 18px; }
.tdp-badges { margin: 0 0 4px; display: flex; gap: 8px; flex-wrap: wrap; }
.tdp-no { font-size: 12.5px; background: var(--gold-tint, #F7EAD1); color: var(--gold-deep, #7A5A1E); border: 1px solid var(--gold, #D9A441); border-radius: 999px; padding: 2px 10px; font-weight: 700; }
.tdp-cancel { font-size: 12.5px; font-weight: 700; background: #FDECEC; color: #9B1C1C; border-radius: 999px; padding: 2px 10px; }
.tdp-cancel-box { margin: 16px 0; padding: 12px 16px; border-left: 4px solid #B42318; background: #FDECEC; color: #7A1A12; border-radius: 6px; line-height: 1.7; }
.tdp-done { font-size: 12.5px; background: #ECE7D8; color: var(--ink-60, #5B584F); border-radius: 999px; padding: 2px 10px; }
.tdp h1 { font-size: clamp(24px, 4vw, 32px); line-height: 1.4; margin: 8px 0 12px; }
.tdp h2 { font-size: 19px; margin: 26px 0 10px; padding-left: 10px; border-left: 4px solid var(--teal, #0E7C7B); line-height: 1.4; }
.tdp-meta { display: flex; gap: 8px; flex-wrap: wrap; list-style: none; margin: 0; padding: 0; }
.tdp-meta li { background: var(--teal-tint, #E3F1F0); color: var(--teal-deep, #07403F); border-radius: 999px; padding: 3px 12px; font-size: 13.5px; }
.tdp-meta li.pending { background: #ECE7D8; color: var(--ink-40, #8B8779); }
.tdp-moe { display: flex; gap: 6px; flex-wrap: wrap; list-style: none; margin: 10px 0 0; padding: 0; }
.tdp-moe li { font-size: 12px; background: var(--teal-tint, #E3F1F0); color: var(--teal-deep, #07403F); border-radius: 999px; padding: 1px 10px; }
.tdp-speaker { display: flex; gap: 16px; align-items: center; background: var(--paper, #FDFAF2); border: 1px solid var(--line, #E5DCC3); border-radius: var(--radius, 14px); padding: 16px 18px; margin: 18px 0; }
.tdp-photo, .tdp-avatar { width: 84px; height: 84px; border-radius: 50%; flex: 0 0 auto; object-fit: cover; }
.tdp-avatar { display: inline-flex; align-items: center; justify-content: center; background: var(--teal-tint, #E3F1F0); color: var(--teal-deep, #07403F); font-size: 30px; font-weight: 700; }
.tdp-spk-name { margin: 0; font-size: 18px; font-weight: 700; }
.tdp-spk-org { margin: 2px 0 0; font-size: 14px; color: var(--ink-60, #5B584F); }
.tdp-spk-links { display: flex; gap: 8px; flex-wrap: wrap; list-style: none; margin: 8px 0 0; padding: 0; }
.tdp-spk-links a { display: inline-block; min-height: 32px; line-height: 24px; padding: 4px 12px; font-size: 13px; border: 1px solid var(--teal, #0E7C7B); color: var(--teal-deep, #07403F); border-radius: 999px; text-decoration: none; }
.tdp-spk-links a:hover { background: var(--teal-tint, #E3F1F0); }
.tdp-abstract { font-size: 15.5px; margin: 0 0 12px; }
.tdp-worksheet-row { margin: 26px 0 6px; }
.tdp-worksheet { display: inline-block; background: var(--gold, #D9A441); color: #3D2E0B; font-weight: 700; text-decoration: none; padding: 12px 30px; border-radius: 999px; font-size: 16px; }
.tdp-worksheet:hover { filter: brightness(1.05); }
.tdp-note { font-size: 12.5px; color: var(--ink-40, #8B8779); margin-left: 8px; }
/* aspect-ratio 的 auto 前綴＝「圖載進來就用它自己的比例，還沒載到才用這個備援值」。
   沒有這行的話，lazy 圖在載入前高度是 0（只剩 2px 邊框），手機上會先看到一條縫、
   圖到了才整頁往下跳。備援值取現行海報規格 A3 直式 1400×1969。 */
.tdp-poster { display: block; width: 100%; max-width: 480px; height: auto; aspect-ratio: auto 1400 / 1969; border: 1px solid var(--line, #E5DCC3); border-radius: var(--radius, 14px); }
.tdp-qr { display: flex; align-items: center; gap: 14px; margin: 26px 0 0; padding: 14px 16px; border: 1px solid var(--line, #E5DCC3); border-radius: var(--radius, 14px); }
.tdp-qr-img { display: block; width: 104px; height: 104px; }
.tdp-qr-cap { margin: 0; font-size: 14.5px; font-weight: 700; color: var(--ink-80, #3B3930); line-height: 1.7; }
.tdp-qr-cap span { display: block; font-weight: 400; font-size: 13px; color: var(--ink-60, #5B584F); }
.tdp-materials { margin: 0; padding-left: 20px; font-size: 15px; }
.tdp-teaser { display: block; width: 100%; max-width: 720px; margin: 4px 0 14px; border-radius: 6px; background: #000; }
.tdp-preread { display: block; width: 100%; max-width: 720px; height: auto; margin: 4px 0 14px; border: 1px solid #e3ded4; border-radius: 6px; }
.tdp-materials li { margin-bottom: 6px; }
.tdp-nav { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 34px; padding-top: 16px; border-top: 1px solid var(--line, #E5DCC3); font-size: 14.5px; }
.tdp-nav span { min-width: 84px; }
.tdp-nav span:last-child { text-align: right; }
.tdp-ripple {
  border: 1.5px dashed var(--teal-mid, #5FB3B0); border-radius: var(--radius, 14px);
  color: var(--teal-deep, #07403F); font-size: 14.5px; text-align: center;
  padding: 30px 16px; margin: 18px 0; line-height: 1.9;
  background:
    repeating-radial-gradient(circle at 30% 45%, rgba(14,124,123,.10) 0 6px, transparent 6px 26px),
    repeating-radial-gradient(circle at 72% 60%, rgba(14,124,123,.07) 0 5px, transparent 5px 22px);
  animation: tdp-drift 7s ease-in-out infinite alternate;
}
.tdp-ripple small { color: var(--ink-60, #5B584F); font-size: 13px; }
@keyframes tdp-drift { from { background-position: 0 0, 0 0; } to { background-position: 14px 8px, -12px -6px; } }
@media (prefers-reduced-motion: reduce) { .tdp-ripple { animation: none; } }
@media (max-width: 759px) {
  .tdp-worksheet { display: block; text-align: center; }
  .tdp-note { display: block; margin: 6px 0 0; text-align: center; }
}
@media print {
  .tdp-back, .tdp-worksheet-row, .tdp-nav { display: none !important; }
  .tdp-ripple { animation: none; background: none; }
}
`;
