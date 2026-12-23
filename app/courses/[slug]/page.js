import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getCourseIndexEntries,
  getCourseBySlug,
  getCurrentSemester,
  getSite,
  getTalks,
  getShowcase,
  getPosterMap,
  semesterPhase,
} from '@/lib/content';
import CourseHero from '@/components/course/CourseHero';
import TalksWall from '@/components/course/TalksWall';
import CoursePoster from '@/components/course/CoursePoster';
import IntroBento from '@/components/course/IntroBento';
import GradingDonut from '@/components/course/GradingDonut';
import Timeline from '@/components/course/Timeline';
import AiRules from '@/components/course/AiRules';
import ToolBelt from '@/components/course/ToolBelt';
import PlatformLinks from '@/components/course/PlatformLinks';
import ScoreButton from '@/components/course/ScoreButton';
import ShowcaseSection from '@/components/course/ShowcaseSection';
import WhatToBring from '@/components/course/WhatToBring';
import FaqList from '@/components/course/FaqList';
import Ripple from '@/components/course/Ripple';
import SectionNav from '@/components/course/SectionNav';
import { asArray, hasText, isPending } from '@/components/course/pending';
import { makeL, enTree } from '@/lib/i18n';

// 課程頁 /courses/[slug]/（設計書二章 §4.3 一般課程頁；§4.4 演講課變體）
// 資料組裝：courses.json 以 slug 查 (courseDir, sectionId) → 載 course.json；
// AA/AB 兩頁吃同一檔；單班課 sectionId=null → 取 sections[0]（lib/content.js 合約）。
// 區塊順序＝§4.3 區塊 1–11；kind=lecture-series → hero 之後第一個主區塊＝互動總海報（#talks，
// 點講者照片進場次頁；2026-08-20 取代原 §4.4 的 12 張海報牆——海報牆只在點擊地圖缺席時回租）。
// 2026-10-28 換學期工程（docs/SEMESTER-SWITCH.md）：courses.json 的 unlisted（籌備中／封存）也建頁；
// 課程學期 ≠ 目前學期時加橫幅與學期徽章、關「本週」高亮，籌備中的頁不給搜尋引擎收錄。
// 本學期的八個班：DOM 一個字不變。

export const dynamicParams = false;

export function generateStaticParams() {
  // 讀 courses.json 展開路由：courses（本學期各班；AA/AB 各自成頁）＋ unlisted（籌備中／封存）
  return getCourseIndexEntries().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { course, indexEntry } = getCourseBySlug(slug) || {};
  const site = getSite();
  const brand = site?.brand?.name || 'NDHU TED Course Hub';
  // 學期以這門課自己的為準（封存頁、籌備頁的 title 才不會印成本站目前學期）
  const semester = course?.semester || site?.brand?.semester || '';
  const name = course?.name || indexEntry?.name || '課程';
  const sectionLabel = hasText(indexEntry?.sectionLabel) ? ` ${indexEntry.sectionLabel}` : '';
  const isLecture = (course?.kind || indexEntry?.kind) === 'lecture-series';

  let description = hasText(indexEntry?.tagline)
    ? indexEntry.tagline
    : hasText(course?.intro?.promise)
      ? course.intro.promise
      : `${name}課程介紹`;
  if (isLecture) description = `${description}・12 場系列演講`;

  const meta = {
    title: [`${name}${sectionLabel}`, semester].filter(Boolean).join('｜'),
    description: description.slice(0, 155),
  };
  // 籌備中的學期先長頁面給人預覽，但不給搜尋引擎收錄（本學期與封存頁照常收錄）
  if (semesterPhase(course?.semester) === 'future') meta.robots = { index: false, follow: false };
  return meta;
}

export default async function CoursePage({ params }) {
  const { slug } = await params;
  const resolved = getCourseBySlug(slug);
  if (!resolved || !resolved.course) notFound();
  const { course, section, indexEntry } = resolved;
  const site = getSite();

  // 這門課相對本站目前學期：'current'（本學期）／'past'（封存）／'future'（籌備中）
  const currentSemester = getCurrentSemester();
  const phase = semesterPhase(course.semester, currentSemester);

  // 班別語言 profile（2026-08-26，工單第 21–22 項）：
  // AA＝en-primary-zh-support（英文為主、繁中並列支援）、AB＝zh-primary-en-terms。
  // 英文字串缺一條，validate 規則 #20 就會 fail-closed 擋下 build，
  // 這裡的中文 fallback 只是 runtime 防呆，正常情況不會被觸發。
  const L = makeL(section, site);
  const en = enTree(course);
  const enIntro = en.intro || {};

  const isLecture = (course.kind || indexEntry?.kind) === 'lecture-series';
  const intro = course.intro;
  const introPending = !intro || isPending(intro); // intro 整包 pending（骨架課）→ 整塊水波
  const hub = course.hub || {};

  // AA/AB 兄弟班切換：courses.json 同 courseDir 的另一筆（時間由該班 sections[] 帶出）；
  // 同一個 courseDir 的兩班一定在同一批（courses 或 unlisted），所以兩批一起找即可
  const siblingEntry = indexEntry
    ? getCourseIndexEntries().find(
        (c) => c.courseDir === indexEntry.courseDir && c.slug !== indexEntry.slug
      )
    : null;
  const siblingSection = siblingEntry
    ? asArray(course.sections).find((s) => s?.id === siblingEntry.sectionId)
    : null;
  const sibling = siblingEntry
    ? {
        slug: siblingEntry.slug,
        sectionLabel: siblingEntry.sectionLabel,
        time: hasText(siblingSection?.time) ? siblingSection.time : null,
        // 英文頁面連「另一班」的上課時間也得是英文（validate #20 會要求）
        timeEn: en?.sections?.[siblingEntry.sectionId]?.time ?? null,
      }
    : null;

  // 演講課：12 場資料（content/courses/<courseDir>/talks.json）＋總海報點擊地圖
  let talks = [];
  if (isLecture) {
    const data = getTalks(indexEntry.courseDir);
    talks = Array.isArray(data) ? data : asArray(data?.talks);
  }
  // 互動總海報（2026-08-20 Ted 拍板）：海報＋點擊地圖都在 → 總海報就是演講區唯一入口，
  // 12 張海報牆不再上課程頁（單場海報都在各自詳情頁）。地圖還沒出（例如下學期
  // 海報未定）→ 自動退回原本的「海報牆＋靜態總海報」兩區。
  const posterMap = isLecture && hasText(hub.coursePoster) ? getPosterMap(indexEntry.courseDir) : null;
  const interactivePoster = Boolean(posterMap) && talks.length > 0;

  // 上學期作品：hub.showcaseRefs → showcase/114-2.json items 對照（refs 空＝整區不出現：首次開課的課沒有上學期作品）
  const refs = asArray(hub.showcaseRefs);
  let showcaseItems = [];
  if (refs.length > 0) {
    const data = getShowcase();
    const all = Array.isArray(data) ? data : asArray(data?.items);
    showcaseItems = refs.map((id) => all.find((it) => it?.id === id)).filter(Boolean);
  }

  // 成績查詢真值：hub.scoreUrl 覆寫，否則吃 site.json scoreUrl（V2 Apps Script /exec）
  const scoreUrl = hasText(hub.scoreUrl) ? hub.scoreUrl : site?.scoreUrl;

  // 錨點導覽：條件鏡射各元件的 return null 守門（指向 ripple 佔位 OK、指向不存在 NG）
  const navItems = [
    isLecture && interactivePoster ? { href: '#talks', label: L.c('navTalks', '十二場演講') } : null,
    isLecture && !interactivePoster && talks.length > 0
      ? { href: '#talks', label: L.c('navTalkWall', '演講海報牆') }
      : null,
    isLecture && !interactivePoster && hasText(hub.coursePoster)
      ? { href: '#course-poster', label: L.c('navCoursePoster', '課程總海報') }
      : null,
    { href: '#intro', label: L.c('navIntro', '課程介紹') },
    !introPending &&
    (isPending(intro.grading) ||
      asArray(intro.grading).some((g) => typeof g?.pct === 'number' && hasText(g?.label)))
      ? { href: '#grading', label: L.c('navGrading', '成績怎麼算') }
      : null,
    !introPending &&
    (isPending(intro.phases) ||
      isPending(intro.weeklyPlan) ||
      asArray(intro.phases).length > 0 ||
      asArray(intro.weeklyPlan).length > 0)
      ? { href: '#weeks', label: L.c('navWeeks', '每週進度') }
      : null,
    !introPending &&
    (asArray(intro.aiRules).length > 0 || asArray(intro.aiPolicyExamples).length > 0)
      ? { href: '#ai-rules', label: L.c('navAiRules', 'AI 守則') }
      : null,
    !introPending &&
    (asArray(intro.toolGroups).some((g) => hasText(g?.group)) ||
      asArray(intro.dailyTools).some((t) => hasText(t?.name)))
      ? { href: '#tools', label: L.c('navTools', '會用的工具') }
      : null,
    hasText(scoreUrl) ? { href: '#score', label: L.c('navScore', '查成績') } : null,
    showcaseItems.length > 0 ? { href: '#showcase', label: L.c('navShowcase', '上學期作品') } : null,
    !introPending && asArray(intro.whatToBring).some(hasText)
      ? { href: '#bring', label: L.c('navBring', '要帶什麼') }
      : null,
    !introPending &&
    (isPending(intro.faq) ||
      asArray(intro.faq).some((f) => f?.status === 'confirmed' && hasText(f?.q) && hasText(f?.a)))
      ? { href: '#faq', label: L.c('navFaq', 'FAQ') }
      : null,
  ];

  const body = (
    <>
      <SemesterBanner phase={phase} courseSemester={course.semester} currentSemester={currentSemester} />
      <CourseHero
        course={course}
        section={section}
        indexEntry={indexEntry}
        sibling={sibling}
        enrollUrl={site?.enrollUrl}
        L={L}
        en={en}
        semesterPhase={phase}
      />
      <SectionNav items={navItems} navAria={L.c('navAria', '頁內導覽')} />
      {isLecture && !interactivePoster ? <TalksWall talks={talks} courseSlug={slug} /> : null}
      {isLecture ? (
        <CoursePoster
          poster={hub.coursePoster}
          courseName={course.name}
          talks={interactivePoster ? talks : null}
          courseSlug={slug}
          map={interactivePoster ? posterMap : null}
        />
      ) : null}
      {introPending ? (
        <section id="intro">
          <div className="container">
            <h2>課程介紹</h2>
            <Ripple>課程詳細介紹整理中，開學前公布</Ripple>
          </div>
        </section>
      ) : (
        <>
          <IntroBento intro={intro} L={L} en={enIntro} />
          <GradingDonut
            grading={
              // grading 還是 pending 物件（115-2 骨架：教學計畫未送）→ 原樣交給元件畫水波；
              // 以前這裡一律 asArray()，pending 物件會變成 []、整個區塊消失，頁內導覽的 #grading 就指到空（2026-10-28 抓到）
              isPending(intro.grading)
                ? intro.grading
                : asArray(intro.grading).map((g) =>
                    // 一課兩班的評分說明可分班（course.json grading[].subBySection），
                    // 沒給就用共用 sub——2026-09-02 AB 頁曾把「AA 遇停課併週」印給 AB 學生看。
                    g && typeof g === 'object' && hasText(g.subBySection?.[section?.id])
                      ? { ...g, sub: g.subBySection[section.id] }
                      : g
                  )
            }
            gradingNote={intro.gradingNote}
            L={L}
            en={enIntro}
          />
          <Timeline
            weeksSystem={course.weeksSystem}
            phases={intro.phases}
            weeklyPlan={intro.weeklyPlan}
            // site.json 的 weekOneStart 是「本學期」W1 週一；封存頁與籌備頁拿它算「本週」會算錯週，
            // 所以只有本學期的課開高亮，其他時相傳 null＝休眠
            weekOneStart={phase === 'current' ? site?.weekOneStart : null}
            weeklyOverrides={section?.weeklyOverrides}
            scheduleNote={section?.scheduleNote}
            scheduleNoteEn={en?.sections?.[section?.id]?.scheduleNote}
            L={L}
            en={{ ...enIntro, weeksSystem: en.weeksSystem }}
          />
          <AiRules
            aiRules={intro.aiRules}
            aiPolicyExamples={intro.aiPolicyExamples}
            L={L}
            en={enIntro}
          />
          <ToolBelt
            toolGroups={intro.toolGroups}
            dailyTools={intro.dailyTools}
            toolGroupsNote={intro.toolGroupsNote}
            dailyToolsNote={intro.dailyToolsNote}
            dailyToolsLink={intro.dailyToolsLink}
            L={L}
            en={enIntro}
          />
        </>
      )}
      <PlatformLinks
        hubLinks={hub.links}
        platforms={introPending ? [] : intro.platforms}
        L={L}
        en={enIntro}
        enHub={en.hub}
      />
      <ScoreButton scoreUrl={scoreUrl} L={L} />
      <ShowcaseSection
        items={showcaseItems}
        L={L}
        en={en.showcase}
        note={introPending ? null : intro.showcaseNote}
        noteEn={enIntro.showcaseNote}
      />
      {introPending ? null : (
        <>
          <WhatToBring items={intro.whatToBring} L={L} en={enIntro} />
          <FaqList faq={intro.faq} L={L} en={enIntro} />
        </>
      )}
      <CourseQr slug={slug} L={L} />
    </>
  );

  // 英文班才包一層 lang="en"（根 <html> 是 zh-Hant-TW，不包會讓讀屏器拿中文語音念英文）。
  // 繁中班原樣輸出、DOM 不多一層，其他七個班的版型完全不受影響。
  return L.isEn ? <div lang="en">{body}</div> : body;
}

/* 換學期橫幅（2026-10-28）：課程學期 ≠ 本站目前學期才出現——
   past＝封存頁（網址與內容保留備查）、future＝籌備中（講者、時間與教室陸續確認）。
   本學期的課回 null，DOM 一個字不加。 */
function SemesterBanner({ phase, courseSemester, currentSemester }) {
  if (phase !== 'past' && phase !== 'future') return null;
  const past = phase === 'past';
  return (
    <div className={`sem-banner ${past ? 'past' : 'future'}`} role="note">
      <style>{`
.sem-banner { font-size: 14px; line-height: 1.7; padding: 10px 0; border-bottom: 1px solid var(--line, #E5DCC3); }
.sem-banner.past { background: #ECE7D8; color: var(--ink-80, #3B3930); }
.sem-banner.future { background: var(--gold-tint, #F7EAD1); color: var(--gold-deep, #7A5A1E); }
.sem-banner a { font-weight: 700; }
      `}</style>
      <div className="container">
        {past ? (
          <>
            這是 {courseSemester} 學期的課程頁，課程已結束、內容保留備查。目前學期是 {currentSemester}，
            <Link href="/courses/">看這學期的開課清單 →</Link>
          </>
        ) : (
          <>
            這是 {courseSemester} 學期的課程頁，還在籌備：講者、上課時間與教室陸續確認，開學前會更新。
            目前學期是 {currentSemester}。
          </>
        )}
      </div>
    </div>
  );
}

/* 課程頁 QR：投影或列印時，讓現場的人掃了直接開這一頁。
   圖由 scripts/build-qr.py 產生並反向解碼驗證過，不是示意圖。 */
function CourseQr({ slug, L }) {
  const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const qrAlt = L ? L.c('qrAlt', '本課程頁面的 QR code') : '本課程頁面的 QR code';
  return (
    <section className="cqr" aria-label={qrAlt}>
      <style>{`
.cqr { display: flex; align-items: center; justify-content: center; gap: 20px;
  margin: 40px auto 8px; padding: 18px 22px; max-width: 520px;
  border: 1px solid var(--line, #E5DCC3); border-radius: var(--radius, 14px); }
.cqr img { display: block; width: 132px; height: 132px; }
.cqr-t { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--ink-80, #3B3930); line-height: 1.8; }
.cqr-t span { display: block; font-weight: 400; font-size: 13px; color: var(--ink-60, #5B584F); }
@media print { .cqr img { width: 150px; height: 150px; } }
@media (max-width: 480px) { .cqr { flex-direction: column; text-align: center; } }
      `}</style>
      <img
        src={`${bp}/images/qr/course-${slug}.png`}
        alt={qrAlt}
        width="132"
        height="132"
        loading="lazy"
      />
      <p className="cqr-t">
        {L ? L.c('qrTitle', '掃描開啟本課程頁') : '掃描開啟本課程頁'}
        <span>
          {L
            ? L.c('qrSub', '投影或列印時，現場的人用手機掃就能看到完整課程資訊')
            : '投影或列印時，現場的人用手機掃就能看到完整課程資訊'}
        </span>
      </p>
    </section>
  );
}
