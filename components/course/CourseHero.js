import Link from 'next/link';
import { hasText, isPending, withBase } from './pending';
import Bi from './Bi';

// 區塊 1：課程頁 Hero（設計書二章 §4.3 區塊 1、§4.4 演講課變體）
// 課名／英文名／狀態徽章／該班事實列（選課代碼・學分・週制・時間地點）／教師一句話。
// closed → 選課代碼區灰化＋標「本學期停開」（全案統一措辭）；timeNote pending → 時間旁小字。

const STATUS_BADGE = {
  open: { className: 'badge badge-open', label: '開放選課', key: 'badgeOpen' },
  conditional: { className: 'badge badge-cond', label: '限量開放，速選', key: 'badgeConditional' },
  closed: { className: 'badge badge-gray', label: '本學期停開', key: 'badgeClosed' },
};

// 教室 →「地圖 ↗」：取 room 第一段（建物名）組 Google Maps 搜尋連結——
// 純查詢字串、不寫死座標；新生第一週找教室的真實痛點（2026-07-05 學生視角升級）
function roomMapUrl(room) {
  const building = String(room).trim().split(/\s+/)[0];
  if (!building) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`國立東華大學 ${building}`)}`;
}

// L＝班別語言工具箱（lib/i18n.js）；en＝course.en 英文鏡像子樹。
// 英文班的 hero 走「英文為主、繁中並列支援」；繁中班 L.c()／L.t() 原樣回中文，DOM 不變。
// semesterPhase（2026-10-28 換學期工程，lib/content.js semesterPhase()）：
//   'past'＝封存頁、'future'＝籌備中——徽章改講學期狀態，不再印「開放選課」；
//   本學期（'current'，預設）一切照舊，DOM 一個字不變。
export default function CourseHero({ course, section, indexEntry, sibling, enrollUrl, L, en = {}, semesterPhase = 'current' }) {
  const status = indexEntry?.status || 'open';
  const PHASE_BADGE = {
    past: { className: 'badge badge-gray', label: `${course?.semester || ''} 學期・已結束`.trim(), key: null },
    future: { className: 'badge badge-cond', label: `${course?.semester || ''} 學期・籌備中`.trim(), key: null },
  };
  const badge = PHASE_BADGE[semesterPhase] || STATUS_BADGE[status] || STATUS_BADGE.open;
  const closed = status === 'closed';
  const isLecture = (course?.kind || indexEntry?.kind) === 'lecture-series';

  const name = course?.name || indexEntry?.name;
  const nameEn = hasText(course?.nameEn) ? course.nameEn : hasText(indexEntry?.nameEn) ? indexEntry.nameEn : null;
  const credits = course?.credits ?? indexEntry?.credits;
  const instructor = course?.instructor;

  const sectionLabel = hasText(indexEntry?.sectionLabel) ? indexEntry.sectionLabel : null;
  const code = hasText(section?.code) ? section.code : null;
  const systemId = hasText(section?.systemId) ? section.systemId : null;
  const time = hasText(section?.time) ? section.time : null;
  const room = hasText(section?.room) ? section.room : null;
  const timePending = isPending(section?.timeNote);

  const enSection = en?.sections?.[section?.id] || {};
  const timeS = L.t(enSection.time, time);
  const roomS = L.t(enSection.room, room);

  const codeParts = [];
  if (sectionLabel) codeParts.push(L.isEn ? `${L.c('factSection', '班別')} ${sectionLabel}` : `${sectionLabel} 班`);
  if (code) codeParts.push(`${L.c('factCode', '選課代碼')} ${code}`);
  if (systemId) codeParts.push(`${L.c('factSystemId', '系統編號')} ${systemId}`);

  // hub.heroImage 有值才鋪主視覺；null → 預設 teal 溪谷底（全域 CSS）
  const heroStyle = hasText(course?.hub?.heroImage)
    ? {
        backgroundImage: `linear-gradient(rgba(14, 124, 123, 0.88), rgba(14, 124, 123, 0.88)), url(${withBase(course.hub.heroImage)})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : undefined;

  return (
    <div className="course-hero" style={heroStyle}>
      <div className="container">
        <span className={badge.className}>{L.c(badge.key, badge.label)}</span>
        {isLecture ? (
          <span className="badge badge-lect" style={{ marginLeft: 8 }}>
            {L.c('badgeLecture', '演講課・12 場')}
          </span>
        ) : null}
        <h1>
          {name}
          {nameEn ? (
            <>
              {' '}
              <small className="en">{nameEn}</small>
            </>
          ) : null}
        </h1>
        {isLecture ? <p className="en" style={{ margin: '4px 0 0' }}>教育部計畫・12 場系列演講</p> : null}
        <ul className="facts">
          {codeParts.length > 0 ? (
            <li style={closed ? { opacity: 0.55 } : undefined}>
              {closed ? L.c('factClosedPrefix', '本學期停開・') : ''}
              {codeParts.join(L.isEn ? ' · ' : '・')}
            </li>
          ) : null}
          {credits != null ? (
            <li>
              <Bi
                s={L.t(
                  `${credits} ${L.c('factCredits', '學分')}${hasText(en?.courseType) ? ` · ${en.courseType}` : ''}`,
                  `${credits} 學分${hasText(course?.courseType) ? `・${course.courseType}` : ''}`
                )}
              />
            </li>
          ) : null}
          {hasText(course?.weeksSystem) ? (
            <li>
              <Bi s={L.t(en?.weeksSystem, course.weeksSystem)} />
            </li>
          ) : null}
          {time ? (
            <li>
              <Bi s={timeS} />
              {timePending ? (
                <small>{L.c('factTimePending', '（實際上課時刻開學前補）')}</small>
              ) : null}
            </li>
          ) : null}
          {room ? (
            <li>
              <Bi s={roomS} />
            </li>
          ) : null}
          {!time && !room ? <li>{L.c('factTbaTimeRoom', '上課時間地點開學前公布')}</li> : null}
          {/* 動作連結（fact-action）：anchor 撐滿藥丸、手機 44px 觸控高——見 globals .facts li.fact-action */}
          {room && roomMapUrl(room) ? (
            <li className="fact-action">
              <a href={roomMapUrl(room)} target="_blank" rel="noopener noreferrer">
                {L.c('linkMap', '地圖 ↗')}
              </a>
            </li>
          ) : null}
          {/* 怎麼選課（site.json enrollUrl；停開班與封存頁不出） */}
          {!closed && semesterPhase !== 'past' && hasText(enrollUrl) ? (
            <li className="fact-action">
              <a href={enrollUrl} target="_blank" rel="noopener noreferrer">
                {L.c('linkEnrol', '怎麼選課 ↗')}
              </a>
            </li>
          ) : null}
          {/* 課程介紹簡報（sections[].deckUrl，站內 public/decks/ 自足單檔；2026-07-05 Ted 拍板掛上站） */}
          {hasText(section?.deckUrl) ? (
            <li className="fact-action">
              <a href={withBase(section.deckUrl)} target="_blank" rel="noopener noreferrer">
                {L.c('linkDeck', '課程介紹簡報 ↗')}
              </a>
            </li>
          ) : null}
          {hasText(section?.deckUrlEn) ? (
            <li className="fact-action">
              <a href={withBase(section.deckUrlEn)} target="_blank" rel="noopener noreferrer">
                {L.c('linkDeckEn', '簡報英文雙語版 ↗')}
              </a>
            </li>
          ) : null}
          {indexEntry?.courseDir?.startsWith('11501-') && code ? (
            <li className="fact-action">
              <a href={withBase(`/enrollment/11501/index.html?course=${encodeURIComponent(code)}${L.isEn ? '&lang=en' : ''}`)} target="_blank" rel="noopener noreferrer">
                <Bi s={L.t('Daily enrollment changes ↗', '每日選課變化 ↗')} />
              </a>
            </li>
          ) : null}
          {sibling ? (
            <li className="fact-action">
              <Link href={`/courses/${sibling.slug}/`}>
                {L.c('linkSibling', '另一班：')}{sibling.sectionLabel}
                {L.isEn && hasText(sibling.timeEn)
                  ? ` (${sibling.timeEn})`
                  : hasText(sibling.time)
                    ? `（${sibling.time}）`
                    : ''}{' '}
                →
              </Link>
            </li>
          ) : null}
        </ul>
        {hasText(instructor?.promise) ? (
          <p className="promise">
            {/* 名人金句自帶「引號＋——出處」（五課，2026-07-03 拍板）→ 原樣輸出，
                不再外包「」也不補教師署名（否則雙引號雙署名）；教師本人句照舊格式，
                署名用 nowrap 包住不斷名字（手機窄螢幕） */}
            {instructor.promise.includes('——') ? (
              instructor.promise
            ) : (
              <>
                {L.isEn && hasText(en?.instructorPromise) ? `“${en.instructorPromise}”` : `「${instructor.promise}」`}
                {hasText(instructor?.name) ? (
                  <span style={{ whiteSpace: 'nowrap' }}>——{instructor.name}</span>
                ) : null}
                {L.isEn && hasText(en?.instructorPromise) ? (
                  <span className="bi-zh" lang="zh-Hant-TW">「{instructor.promise}」</span>
                ) : null}
              </>
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
}
