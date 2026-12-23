// 115-2 新版課程網的資料組裝。三個來源：
//   content/1152/courses.json                     四班的教學計畫（中英）、行事曆、教室、介面以外的字
//   content/courses/11502-ai-future/talks.json    演講課的講者與講題（跟 115-1 一樣，確定一場改一場）；同夾 course.json 的總海報
//   content/showcase/114-2.json                   學長姐作品
// 這支會同時在建置時與瀏覽器裡執行，不能用 fs。

import doc from '@/content/1152/courses.json';
import talksDoc from '@/content/courses/11502-ai-future/talks.json';
import talkCourseDoc from '@/content/courses/11502-ai-future/course.json';
import showcase from '@/content/showcase/114-2.json';

const talkCourse = doc.courses.find((c) => c.slug === doc.talks.courseSlug);
const announced = (t) => t.status !== 'tba' && t.title;

export const { semester, site, calendar, rooms, courses } = doc;

export const talks = {
  courseSlug: doc.talks.courseSlug,
  status: doc.talks.status,
  topicsEn: doc.talks.topicsEn,
  bigPoster: talkCourseDoc.hub.coursePoster, // 十二場合一的總海報；還沒出就是 null
  sessions: talksDoc.talks.map((t) => ({
    no: t.no,
    id: t.id,
    date: t.date,
    week: talkCourse.weeks.find((w) => w.date === t.date)?.n,
    topic: announced(t) ? t.title : null,
    speaker: announced(t) ? t.speaker : null,
    statusText: '講者確認後公布',
    // 講者還沒定時是「講題確認後公布」的樣板海報（十二場都有）；定了以後 talks.json 的 poster 會蓋過它
    poster: t.poster || `/images/talks/11502-${t.id}-poster.webp`,
  })),
};

// 作品只列本學期有開的課；圖檔與中文介紹讀既有的作品檔，英文在 content/1152/courses.json 的 worksEn
export const works = showcase.items
  .map((x) => ({ ...x, course: x.courseDir.replace(/^\d{5}-/, ''), en: doc.worksEn[x.image.split('/').pop()] || {} }))
  .filter((x) => courses.some((c) => c.courseKey === x.course))
  .map(({ course, group, title, summary, image, en }) => ({ course, group, title, summary, image, en }));
