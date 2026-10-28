// /courses/[slug]/talks/ 轉址殼（server 端：依 slug 對回課名，再交給 client 殼跳 ../#talks）
// 定案（詳細設計書 §4.4、決策紀錄 2026-07-02）：不做 /talks/ 索引子頁，一律跳回課程頁「十二場演講」錨點。
// 2026-10-28 換學期工程：原本寫死在 app/courses/11501-ai-future/talks/page.js，課名也寫死在 <title>；
// 現在每門 kind=lecture-series 的課（含 courses.json unlisted）都長一個，115-1 的網址與輸出不變。

import { getCourseBySlug, getLectureCourses } from '@/lib/content';
import TalksRedirectShell from '@/components/talks/TalksRedirectShell';

export const dynamicParams = false;

export function generateStaticParams() {
  return getLectureCourses().map((c) => ({ slug: c.slug }));
}

export default async function TalksIndexRedirect({ params }) {
  const { slug } = await params;
  const { course, indexEntry } = getCourseBySlug(slug);
  const full = course?.name || indexEntry?.name || '';
  // 「AI未來應用與趨勢探索：洄瀾的智慧未來」→ 冒號前那段（與單場頁的 ctx.short 同一條規則）
  return <TalksRedirectShell courseShort={full.split('：')[0]} />;
}
