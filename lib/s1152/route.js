// 115-2 新版課程網各頁的共用外殼：<title>、說明、要不要給搜尋引擎收錄，全部在這裡決定。
import App from '@/components/s1152/App';
import { semester, site, courses } from './data';
import { weekTitle } from './pages';
import { getCurrentSemester, getSite } from '@/lib/content';

const taipeiToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());

function meta(title, description, canonical) {
  const full = `${title}｜${site.name}`;
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: (getSite().baseUrl || '') + canonical },
    openGraph: { title: full, description, siteName: site.name, locale: 'zh_TW', type: 'website', images: ['/images/og-default.jpg'] },
    twitter: { card: 'summary_large_image' },
    // 換學期之前是預覽，先不給搜尋引擎收錄
    ...(getCurrentSemester() === semester ? {} : { robots: { index: false, follow: false } }),
  };
}

const names = [...new Set(courses.map((c) => c.name))].join('、');
const T = {
  weeks: ['課表 Courses', `東華大學${site.teacher.name}老師 ${semester} 學期四個班的逐週進度：${names}。Week-by-week schedule for four courses, in Chinese and English.`],
  grading: ['成績怎麼算 Grading', `${semester} 四個班的配分與評分說明。How each course is graded.`],
  prep: ['課前準備 Prep', `${semester} 第 3 週上課前要先備好的帳號與工具。Accounts and tools to have ready before Week 3.`],
  projects: ['學長姐作品 Projects', '114-2 學期的學生專題作品。Projects made by past students.'],
};

export const viewMeta = (page, path = `/1152/${page}/`) => meta(`${semester} ${T[page][0]}`, T[page][1], path);
export const View = ({ page }) => <App page={page} today={taipeiToday()} />;

export const weekMeta = (n) => meta(weekTitle(n), `${semester} 第 ${n} 週四個班上什麼。What each course covers in Week ${n}.`, `/1152/weeks/${n}/`);
export const Week = ({ n }) => <App page="week" week={n} today={taipeiToday()} />;

/** app/(s1152)/courses/<slug>/page.js 用：回傳那一班的頁面與 metadata */
export function coursePage(slug) {
  const c = courses.find((x) => x.slug === slug);
  if (!c) throw new Error(`[content] content/1152/courses.json 沒有「${slug}」這一班`);
  const sec = c.section ? ' ' + c.section : '';
  return {
    metadata: meta(`${c.name}${sec} ${c.nameEn}${sec}｜${semester}`, `${c.tagline.zh}。${c.dayZh} ${c.time}，${c.room}，${c.emi ? '全英語授課（EMI）' : '中文授課'}。${c.tagline.en}`, `/courses/${slug}/`),
    Page: () => <App page="course" slug={slug} today={taipeiToday()} />,
  };
}
