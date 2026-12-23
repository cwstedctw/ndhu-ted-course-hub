import Link from 'next/link';

/* 換學期橫幅（2026-10-28）：課程學期 ≠ 本站目前學期才出現——
   past＝封存頁（網址與內容保留備查）、future＝籌備中（講者、時間與教室陸續確認）。
   本學期的課回 null，DOM 一個字不加。 */
export default function SemesterBanner({ phase, courseSemester, currentSemester, page = '課程頁' }) {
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
            這是 {courseSemester} 學期的{page}，課程已結束、內容保留備查。目前學期是 {currentSemester}，
            <Link href="/">看這學期的課程 →</Link>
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
