// 115-2 新版課程網的畫面：整學期 → 一週 → 一門課，三層。
// 版面 2026-12-23 陳文盛老師定案，程式從原型搬過來（腦 repo course-hub-1152-proto/r7-wailan），畫面刻意不改。
//
// 同一支程式跑兩次：建置時先畫好一份寫進 HTML（搜尋引擎、關掉 JavaScript 的人看得到完整內容），
// 進瀏覽器後再照「今天是第幾週」和選的語言重畫一次（components/s1152/App.js）。
// 所以 hub() 裡面只能組字串；會碰到畫面的動作全部放在它回傳的 after()。

import { UI, DOW_EN, DOW_ZH, dayEn, mdEn } from './ui.js';
import { drawArt } from './art.js';
import { INK, drawBrush } from './ink.js';
import { semester, site, calendar, rooms, courses, talks, works } from './data.js';
import hubSite from '@/content/site.json';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
// 換學期那天首頁改成這一版（site.json 的 currentSemester），在那之前入口在 /1152/
const HOME = BASE + (hubSite.currentSemester === semester ? '/' : '/1152/');

export const LANGS = ['zh', 'both', 'en'];
export const LAST = Math.max(...courses.map((c) => c.weeks.length));
export const courseOf = (slug) => courses.find((c) => c.slug === slug);
// 沒選過語言時的預設：中文瀏覽器中英並列，中文授課的課程頁先給中文；不是中文的瀏覽器一律先給英文
export const weekTitle = (n) => `${semester} 第 ${n} 週 Week ${n}`;
export const defaultMode = (slug) => (slug && !courseOf(slug).emi ? 'zh' : 'both');

const PICK_KEY = 'hub-r7-pick';
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const lines = (s) => (s || '').split(/\n+/).filter(Boolean);
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const shift = (iso, n) => new Date(Date.parse(iso) + (n - 1) * 7 * 86400000).toISOString().slice(0, 10);
const mon = (n) => shift(calendar.weekOne.mon, n);
const fri = (n) => shift(calendar.weekOne.fri, n);
const mdZh = (iso) => Number(iso.slice(5, 7)) + '/' + Number(iso.slice(8, 10));
const mdT = (iso) => ({ en: mdEn(iso), zh: mdZh(iso) });
const dayMd = (iso) => ({ en: dayEn(iso) + ', ' + mdEn(iso), zh: mdZh(iso) + '（' + DOW_ZH[new Date(iso).getUTCDay()] + '）' });

const isTalk = (c) => c.slug === talks.courseSlug;
const wk = (c, n) => c.weeks.find((w) => w.n === n);
const sess = (c, w) => (isTalk(c) ? talks.sessions.find((s) => s.week === w.n) : null);
const bigName = (c) => (isTalk(c) ? { en: c.short, zh: 'AI 未來演講課' } : { en: c.short, zh: c.name + (c.section ? ' ' + c.section : '') });
const fullName = (c) => ({ en: c.nameEn + (c.section ? ' ' + c.section : ''), zh: c.name + (c.section ? ' ' + c.section : '') });
const roomT = (zh) => ({ zh, en: rooms[zh] ? rooms[zh].en + ' [[' + rooms[zh].zh + ']]' : null });
const roomShort = (c) => ({ zh: c.room.replace(/^理工二館 /, ''), en: isTalk(c) ? 'ZT Hall C101' : c.room.replace(/^理工二館 /, '') });
const taught = (c) => (c.emi ? { en: 'English (EMI)', zh: '全英 EMI' } : { en: 'Chinese', zh: '中文授課' });
const startOf = (c) => c.time.split('–')[0];
// 講題公布了就連到那一場的介紹頁（講者、摘要、海報都在那裡）；還沒公布的只有樣板海報可以看
const talkHref = (s) => (s.topic ? `${BASE}/courses/${talks.courseSlug}/talks/${s.id}/` : BASE + s.poster);
const TALK_LINK = { en: 'About this talk', zh: '這場的介紹' };
// 演講那一格：講題定了就寫講題，沒定就只寫第幾場
const topicT = (c, w) => { const s = sess(c, w); return s && s.topic ? { zh: s.topic, en: talks.topicsEn[s.topic] || null } : w.title; };
// 週標題裡的「停課（…）」拆出原因，標籤已經寫了停課就不重複
const offReason = (w) => ({ zh: w.title.zh.replace(/^停課（(.+)）$/, '$1'), en: w.title.en && w.title.en.replace(/^No class\s*[:-]\s*(.)/, (m, a) => a.toUpperCase()) });
const isExam = (c, w) => (w.kind === 'midterm' && !isTalk(c)) || w.kind === 'final';
const markOf = (c, w) => (w.kind === 'noclass' ? UI.kind.noclass : isExam(c, w) ? UI.kind[w.kind] : null);

// 同一門課、每週標題都一樣的班併成一組（115-2 只有概論 AA、AB）
const groups = [];
for (const c of courses) {
  const g = groups.find((x) => x[0].courseKey === c.courseKey && x[0].weekday === c.weekday
    && x[0].weeks.every((w, i) => w.kind === c.weeks[i].kind && w.title.zh === c.weeks[i].title.zh));
  if (g) g.push(c); else groups.push([c]);
}
const groupName = (g) => (g.length > 1 ? { zh: g[0].name, en: g[0].short.replace(' ' + g[0].section, '') } : bigName(g[0]));
const tagOf = (g) => (isTalk(g[0]) ? { en: 'Talks', zh: '演講' } : g.length > 1 ? { en: 'Intro', zh: '概論' } : { en: g[0].mapShort, zh: g[0].name.slice(0, 2) });
const shortPick = (g) => (g.length > 1 ? { en: 'Intro to AI', zh: '概論' } : tagOf(g));

// 一組的上課內容：英文取全英班的正式版、中文取中文班的（多了英文詞）。
// 某一班多出來的整句（例：第 15 週 AA「本班以英語發表」）抽出來，標明是哪一班的
const sent = (s) => (s || '').match(/[^。.!?]+(?:[。!?]+|\.(?=\s|$)|\.)?/g)?.map((x) => x.trim()).filter(Boolean) || [];
function bodyOf(g, n) {
  const ws = g.map((c) => wk(c, n)), a = ws[0].body;
  if (g.length === 1) {
    // 講者未定時，教學計畫寫「講者與講題於課程網公告」——這裡就是課程網，改成現況；同一格其他句子留著
    const s = sess(g[0], ws[0]);
    if (!s) return { body: a, only: [] };
    const z0 = a.zh.replace('講者與講題於課程網公告。', '');
    const e0 = a.en && a.en.replace('The speaker and title are announced on the course website.', '').trim();
    if (s.topic) return { body: { zh: z0, en: e0 }, only: [] };
    return { body: { zh: s.statusText + '。' + z0, en: a.en && ((talks.status[s.statusText] || '') + '. ' + e0).trim() }, only: [] };
  }
  const e = g.findIndex((c) => c.emi), z = g.findIndex((c) => !c.emi);
  const body = { zh: ws[z].body.zh, en: ws[e].body.en }, only = [];
  const A = sent(ws[e].body.zh), B = sent(ws[z].body.zh);
  if (A.length > B.length && B.every((x) => A.includes(x))) {
    const Ae = sent(ws[e].body.en), Be = sent(ws[z].body.en);
    body.en = ws[z].body.en;
    only.push({ c: g[e], t: { zh: A.filter((x) => !B.includes(x)).join(''), en: Ae.filter((x) => !Be.includes(x)).join(' ') || null } });
  }
  return { body, only };
}

const ALL = { en: 'Whole semester', zh: '整學期' };
const PREP = { en: 'Prep', zh: '課前準備' };
const PROJECTS = { en: 'Projects', zh: '作品' };

/**
 * page    weeks｜grading｜prep｜projects（第一層）、week（第二層）、course（第三層）
 * slug    page=course 時是哪一班
 * mode    zh｜both｜en
 * today   YYYY-MM-DD（台灣時間）
 * params  網址上的參數（today、lang、w、t）；建置時是空的
 * state   換語言重畫時要留著的東西：{ week: 第二層看到第幾週, pick: 首頁只看哪門課 }
 */
export function hub({ page, slug, mode, today, params, state }) {
  const pre = today < calendar.semesterStart, done = today > calendar.lastClassDay;
  const nowWeek = pre ? 0 : done ? LAST + 1 : Math.floor(dayDiff(today, calendar.semesterStart) / 7) + 1;
  const focusWeek = Math.min(LAST, Math.max(1, nowWeek)); // 開學前看第 1 週、結束後看最後一週

  // ── 雙語小工具。L＝介面短字：中英模式只放英文，不擠。P＝內容：中英模式英文在上、中文在下
  const enH = (s) => esc(s).replace(/\s*\[\[(.+?)\]\]/g, (m, z) => '<span lang="zh-Hant">（' + z + '）</span>');
  const zhS = (s, c = '') => `<span lang="zh-Hant"${c ? ` class="${c}"` : ''}>${esc(s)}</span>`;
  const enS = (s, c = '') => `<span lang="en"${c ? ` class="${c}"` : ''}>${enH(s)}</span>`;
  const L = (t) => (mode === 'zh' || t.en == null ? zhS(t.zh) : enS(t.en));
  const P = (t) => (mode === 'zh' || t.en == null ? zhS(t.zh, 't1') : enS(t.en, 't1') + (mode === 'both' ? zhS(t.zh, 't2') : ''));
  const plain = (t) => (mode === 'zh' || t.en == null ? t.zh : t.en.replace(/\s*\[\[.+?\]\]/g, ''));
  const ext = (u, t) => `<a href="${esc(u)}">${L(t)}</a>`;

  // ── 網址：選過的語言與模擬日期往下一頁帶
  const keep = (extra = {}) => {
    const p = new URLSearchParams(extra);
    for (const k of ['today', 'lang']) if (params.get(k)) p.set(k, params.get(k));
    const s = p.toString();
    return s ? '?' + s : '';
  };
  const homeUrl = (n) => HOME + keep() + (n ? '#w' + n : ''); // 從某一週回來，停在那一列
  const viewUrl = (v) => `${BASE}/1152/${v}/` + keep();
  const weekUrl = (n) => `${BASE}/1152/weeks/${n}/` + keep();
  const courseUrl = (c, n, t) => `${BASE}/courses/${c.slug}/` + keep({ ...(n ? { w: n } : {}), ...(t ? { t } : {}) });

  // ── 每頁都有的
  const VIEWS = [['weeks', homeUrl(), { en: 'Weeks', zh: '週次' }], ['grading', viewUrl('grading'), UI.jGrading], ['prep', viewUrl('prep'), PREP],
    ...(works.length ? [['projects', viewUrl('projects'), PROJECTS]] : [])];
  const langNav = `<div class="langs" role="group" aria-label="${UI.langGroup}">${[['zh', '中文', 'zh-Hant'], ['both', '中/EN', 'zh-Hant'], ['en', 'EN', 'en']]
    .map(([k, t, l]) => `<button type="button" data-lang="${k}" lang="${l}" ${k === 'both' ? 'title="中英並列 Chinese + English" aria-label="中英並列 Chinese + English" ' : ''}aria-pressed="${mode === k}">${t}</button>`).join('')}</div>`;
  const header = `<div class="wrap head"><a class="brand" href="${homeUrl()}"><b class="num">${semester}</b> <span>${L(UI.brandWord)}</span></a>
  <nav>${VIEWS.map(([k, h, t]) => `<a href="${h}" ${k === page ? 'aria-current="page"' : ''}>${L(t)}</a>`).join('')}${ext(site.elearnUrl, UI.navElearn).replace(/ ?↗/, '<i class="ar"> ↗</i>')}<a class="ct" href="#contact">${L(UI.navContact)}</a></nav>${langNav}</div>`;
  const T = site.teacher;
  const footer = `<div class="wrap foot" id="contact"><p><strong>${L({ zh: T.name + '　' + T.title, en: T.nameEn + ', ' + T.titleEn })}</strong><br>${L(roomT(T.office))}<br>${L({ zh: T.contact, en: T.contactEn })}</p>
  <p>${ext(site.enrollUrl, UI.enrollNotice)}<br>${ext(BASE + '/1151/', UI.footerArchive)}<br>${L(UI.footerScoreLater)}</p></div>`;
  const crumbs = (list) => `<nav class="crumbs" aria-label="${esc(plain({ en: 'You are here', zh: '目前位置' }))}"><ol>${list.map((x) => `<li>${x.href ? `<a href="${x.href}">${L(x.t)}</a>` : `<span aria-current="page">${L(x.t)}</span>`}</li>`).join('')}</ol></nav>`;
  const BAND = '<div class="band" aria-hidden="true"></div>';

  // 頁首流線帶。太陽上的數字平常是本週；從某一週點進課程頁時跟著那一週，才不會標題第 9 週、太陽寫 8
  function band(sunWeek) {
    const b = document.querySelector('.band');
    if (!b) return;
    const W = b.clientWidth, H = b.clientHeight, w = Math.min(1240, W - (W < 641 ? 32 : 48)), R = W < 641 ? 15 : 18;
    const sink = pre && !sunWeek, n = sunWeek || focusWeek;
    b.innerHTML = drawArt({ W, H, top: 0, left: (W - w) / 2, right: (W + w) / 2, t: sink ? 0 : (n - 1) / (LAST - 1), R, sink, num: sink ? '' : n, label: '', seed: n, dsep: 11, id: 'b' });
  }

  // ════ 第一層：整學期。四個分頁各自一個網址，捲到底都還是同一件事 ════
  function views() {
    const pick = state.pick;
    const top = (h, p) => `${BAND}<div class="wrap top"><h1>${P(h)}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
    if (page === 'grading') {
      return top(UI.hGrading) + `<div class="wrap gcols">${groups.map((g, i) => `<section class="g${i}"><h2>${P(groupName(g))}</h2><dl>${g[0].grading.filter((x) => x.pct).map((x) => `<div><dt>${P(x.meaning)}</dt><dd class="num">${x.pct}%</dd></div>`).join('')}</dl>
    <p><b class="nx">${P(UI.noExam)}</b>${L(UI.credits(g[0].credits))} · ${L(UI.capacity(g[0].capacity))}${g.length > 1 ? L({ en: ' per section', zh: '／班' }) : ''}</p><p class="more">${g.map((x) => `<a href="${courseUrl(x, 0, 'grading')}">${g.length > 1 ? esc(x.section) + ' ' : ''}${L(UI.hPolicy)} →</a>`).join('')}</p></section>`).join('')}</div>`;
    }
    if (page === 'prep') {
      // 課綱寫了期限的班（概論）列在標題下；沒寫期限的班（資訊）清單相同，不替它說哪一週
      const cs = courses.filter((c) => c.prep), p = cs.find((c) => c.prep.dueWeek).prep;
      const nameList = (list) => list.map((c) => L(bigName(c))).join(mode === 'zh' ? '、' : ', '), later = cs.filter((c) => !c.prep.dueWeek);
      return top(PREP) + `<div class="wrap"><section id="prep" class="prep"><h2>${P({ en: 'Have these ready before Week ' + p.dueWeek, zh: '第 ' + p.dueWeek + ' 週上課前先備好' })}</h2>
  <p class="note">${nameList(cs.filter((c) => c.prep.dueWeek))}</p>
  <ol>${p.items.map((i) => `<li>${P(i)}</li>`).join('')}</ol><p class="where"><a href="${esc(site.elearnUrl)}">${L(p.where)}</a></p>
  ${later.length ? `<p class="note">${nameList(later)}${L({ en: ': same list, announced in class and on e-Learning.', zh: '：清單相同，於課堂及 e學苑公告。' })}</p>` : ''}</section></div>`;
    }
    if (page === 'projects') {
      return top(PROJECTS) + `<section id="works" class="works wrap"><h2>${P(UI.worksH)}</h2><p class="note">${L(UI.worksNote(works[0].group.slice(0, 5)))}</p>
  <ul>${works.map((x) => { const c = courses.find((o) => o.courseKey === x.course); return `<li>${shot(x)}<p class="from">${L({ zh: c.name, en: c.nameEn })}</p><h3>${P({ zh: x.title, en: x.en.title })}</h3></li>`; }).join('')}</ul></section>`;
    }
    // 週次：一列一週，整列點下去進那一週
    // 週六日：這週的課都上完了，按鈕直接帶到下一週
    const nextUp = nowWeek < LAST && [0, 6].includes(new Date(today).getUTCDay()) ? 1 : 0;
    const st = UI.classStarts(calendar.semesterStart), y = calendar.semesterStart.slice(0, 4);
    const startT = { en: st.en + ', ' + y, zh: y + '/' + st.zh }; // 外籍生看不懂 115-2，開學日要帶西元年
    const statusT = pre ? UI.statusPre(dayDiff(calendar.semesterStart, today)) : done ? UI.statusDone : UI.week(nowWeek);
    const sub = pre ? `${L(startT)}<br>${ext(site.enrollUrl, UI.enrollNotice)}`
      : done ? L(UI.doneSub)
        : `<a class="btn" href="${weekUrl(nowWeek + nextUp)}">${L(nextUp ? { en: 'See next week', zh: '看下一週' } : { en: 'See this week', zh: '看這一週' })} →</a>`;
    const nameHtml = (g) => (g.length > 1 ? P(groupName(g)) : `<a href="${courseUrl(g[0])}">${P(groupName(g))}</a>`);
    const infoCell = (g, i) => `<td class="g${i}"><b class="mn">${nameHtml(g)}</b>${g.map((c) => `<p class="sec">${g.length > 1 ? `<a href="${courseUrl(c)}">${esc(c.section)}</a>` : ''}<b>${L({ en: DOW_EN[c.weekday], zh: c.dayZh })} <span class="num">${c.time}</span></b><span class="ex">${L(roomShort(c))} · ${L(taught(c))}</span></p>`).join('')}</td>`;
    // 手機看「全部」時每行前面有課名短標（電腦有黏住的課名列，不用）
    const cell = (g, i, n) => {
      const c = g[0], w = wk(c, n), s = sess(c, w), off = w.kind === 'noclass';
      return `<td class="g${i} ${off ? 'off' : isExam(c, w) ? 'exam' : 'stop'} ${n === 1 ? 'first' : ''}"><span class="dot" aria-hidden="true">${s ? `<i class="num">${s.no}</i>` : ''}</span><b class="lb">${L(tagOf(g))}</b>${off ? `<b class="offt">${L(UI.kind.noclass)}</b> ` : ''}${P(off ? { en: offReason(w).en, zh: offReason(w).zh + (w.remark.includes('補課') ? '（另補課）' : '') } : topicT(c, w))}</td>`;
    };
    return top(statusT, sub) + `
  <div class="wrap"><div class="picks" role="group" aria-label="${esc(plain({ en: 'Show', zh: '只看' }))}">${[{ zh: '全部', en: 'All' }, ...groups.map(shortPick)].map((t, i) => `<button type="button" class="g${i - 1}" data-pick="${i - 1}" aria-pressed="${pick === i - 1}">${L(t)}</button>`).join('')}</div>
  <table class="sem" data-pick="${pick}"><caption class="skip">${esc(plain({ en: 'All courses, week by week. Open a week for details.', zh: '四門課的逐週進度，點一週看細節' }))}</caption>
  <thead><tr class="hd"><th class="w" scope="col"><span>${L({ en: 'Week', zh: '週' })}</span></th>${groups.map((g, i) => `<th scope="col" class="g${i}"><h2>${nameHtml(g)}</h2></th>`).join('')}<td class="go"></td></tr><tr class="inf"><td class="w"></td>${groups.map(infoCell).join('')}<td class="go"></td></tr></thead>
  <tbody>${Array.from({ length: LAST }, (_, k) => k + 1).map((n) => `<tr id="w${n}" class="${n === nowWeek ? 'now' : n < nowWeek ? 'past' : ''}"><th scope="row" class="w"><a href="${weekUrl(n)}" aria-label="${esc(plain({ en: `Week ${n}, from ${mdEn(mon(n))}: details`, zh: `第 ${n} 週，${mdZh(mon(n))} 起，看細節` }))}"><b class="num">${n}</b></a><span class="num">${mdZh(mon(n))}–${mdZh(fri(n))}</span>${n === nowWeek ? `<em>${L(UI.thisWeek)}</em>` : ''}</th>${groups.map((g, i) => cell(g, i, n)).join('')}<td class="go" aria-hidden="true">→</td></tr>`).join('')}</tbody></table></div>`;
  }
  const shot = (x) => `<img src="${esc(BASE + x.image)}" alt="${esc(plain({ zh: UI.shotOf(x.title).zh, en: x.en.title ? UI.shotOf(x.en.title).en : null }))}" width="640" height="400">`;
  function viewsAfter() {
    const all = [...document.querySelectorAll('button[data-pick]')];
    all.forEach((b) => {
      b.onclick = () => {
        state.pick = +b.dataset.pick;
        document.querySelector('.sem').dataset.pick = state.pick;
        try { if (state.pick < 0) localStorage.removeItem(PICK_KEY); else localStorage.setItem(PICK_KEY, groups[state.pick][0].courseKey); } catch {}
        all.forEach((x) => x.setAttribute('aria-pressed', x === b));
      };
    });
    band();
  }

  // ════ 第二層：一週 ════
  // 換週只有三種：點上面的週次數字（手機上數字太小容易誤觸，只給看不給點）、前後週按鈕、回整學期再點。
  // 別在會捲動的頁面放整條寬的滑桿：手機往上滑碰到就跳週（12/23 拿掉的）。換週只換內容、不疊瀏覽紀錄，所以按上一頁就回整學期。
  function lesson(g, n) {
    const c = g[0], w = wk(c, n), s = sess(c, w), off = w.kind === 'noclass', { body, only } = bodyOf(g, n), mark = markOf(c, w);
    return `<article class="les ${off ? 'off' : ''}"><div class="who"><h3>${P(groupName(g))}</h3>
      ${g.map((x) => `<p class="sec">${g.length > 1 ? `<b class="tag">${esc(x.section)}</b>` : ''}<b class="num">${x.time}</b><span>${L(taught(x))}</span></p>`).join('')}
      <p class="fx">${L(roomT(c.room))}</p></div>
    <div class="what">${mark || (s && s.topic) ? `<p class="marks">${s && s.topic ? `<b class="sun num">${s.no}</b>` : ''}${mark ? `<b class="mark ${off ? '' : 'solid'}">${L(mark)}</b>` : ''}</p>` : ''}
      <h4>${P(off ? offReason(w) : topicT(c, w))}</h4><div class="body">${P(body)}</div>
      ${only.map((o) => `<div class="only"><b class="tag">${esc(o.c.section)}</b><div>${P(o.t)}</div></div>`).join('')}
      <p class="more">${s && s.topic ? `<a href="${talkHref(s)}">${L(TALK_LINK)}</a>` : ''}${g.map((x) => `<a href="${courseUrl(x, n)}">${g.length > 1 ? L({ en: x.section + ' course page', zh: x.section + ' 班課程頁' }) : L({ en: 'Course page', zh: '課程頁' })} →</a>`).join('')}</p></div></article>`;
  }
  function dayHtml(d, iso, n) {
    const gs = groups.filter((g) => g[0].weekday === d).sort((a, b) => startOf(a[0]).localeCompare(startOf(b[0])));
    return gs.length ? `<section class="day"><h2>${P({ en: DOW_EN[d] + ', ' + mdEn(iso), zh: '週' + DOW_ZH[d] + '　' + mdZh(iso) })}</h2>${gs.map((g) => lesson(g, n)).join('')}</section>` : '';
  }
  function weekParts(n) {
    const p = courses.find((c) => c.prep?.dueWeek)?.prep;
    return {
      crumb: crumbs([{ t: ALL, href: homeUrl(n) }, { t: UI.week(n) }]),
      headline: `<h1>${P(UI.week(n))}</h1>${n === nowWeek ? `<p>${L(UI.thisWeek)}</p>` : ''}`,
      week: dayHtml(1, mon(n), n) + dayHtml(5, fri(n), n)
        + (p && n <= p.dueWeek ? `<p class="ready"><a href="${viewUrl('prep')}">${L({ en: 'Have these ready before Week ' + p.dueWeek, zh: '第 ' + p.dueWeek + ' 週上課前先備好' })} →</a></p>` : '')
        + `<p class="up"><a class="btn" href="${homeUrl(n)}">← ${L(ALL)}</a></p>`,
    };
  }
  function weekMain() {
    const n = state.week, x = weekParts(n);
    return `<div class="strip"><div class="art"></div><div class="wrap strip-in">
      <ol class="ticks num" aria-hidden="true">${Array.from({ length: LAST }, (_, i) => `<li style="--i:${i / (LAST - 1)}" class="${i + 1 === nowWeek ? 'now' : ''} ${i + 1 === n ? 'on' : ''}"><b>${i + 1}</b><span>${i + 1 === nowWeek ? L({ en: 'now', zh: '本週' }) : mdZh(mon(i + 1))}</span></li>`).join('')}</ol></div></div>
    <div class="wrap"><div class="crumb-slot">${x.crumb}</div><div class="bar1"><div class="headline">${x.headline}</div>
      <div class="steps"><button type="button" data-step="-1" ${n === 1 ? 'disabled' : ''} aria-label="${esc(plain({ en: 'Previous week', zh: '前一週' }))}">←<i> ${L({ en: 'Previous', zh: '前一週' })}</i></button><button type="button" data-step="1" ${n === LAST ? 'disabled' : ''} aria-label="${esc(plain({ en: 'Next week', zh: '後一週' }))}"><i>${L({ en: 'Next', zh: '後一週' })} </i>→</button></div></div>
      <div class="week">${x.week}</div></div>`;
  }
  function strip() {
    const box = document.querySelector('.strip'), a = box.querySelector('.art'), w = document.querySelector('.strip-in').getBoundingClientRect(), x = box.getBoundingClientRect().left, n = state.week;
    a.innerHTML = drawArt({ W: box.clientWidth, H: a.clientHeight, top: 0, left: w.left - x, right: w.right - x, t: (n - 1) / (LAST - 1), R: window.innerWidth < 641 ? 19 : 24, num: n, label: '', seed: n, dsep: 11, id: 'a' });
  }
  function setWeek(n, hash = '') {
    state.week = Math.min(LAST, Math.max(1, n));
    try { window.history.replaceState(window.history.state, '', weekUrl(state.week) + hash); } catch {}
    const q = (s) => document.querySelector(s), x = weekParts(state.week);
    q('.crumb-slot').innerHTML = x.crumb;
    q('.headline').innerHTML = x.headline;
    q('.week').innerHTML = x.week;
    document.querySelectorAll('.ticks li').forEach((l, i) => l.classList.toggle('on', i + 1 === state.week));
    q('[data-step="-1"]').disabled = state.week === 1;
    q('[data-step="1"]').disabled = state.week === LAST;
    document.title = weekTitle(state.week) + '｜' + site.name;
    strip();
  }
  function weekAfter() {
    document.querySelector('.ticks').onclick = (e) => { const l = e.target.closest('li'); if (l && window.innerWidth > 640) setWeek([...l.parentNode.children].indexOf(l) + 1); };
    document.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => setWeek(state.week + +b.dataset.step); });
    strip();
  }

  // ════ 第三層：一門課。一次只看一個分頁（網址的 t=），上一頁、下一頁照瀏覽器走；從哪一週點進來看 w= ════
  function courseView() {
    const C = courseOf(slug), from = Math.min(LAST, Math.max(0, parseInt(params.get('w'), 10) || 0));
    // 長文：全英課的欄位一行英文一行中文混著（「English／中文」同一行的，英文模式另出一行）；中文課英文在前、中文在後
    const link = (h) => h.replace(/https?:\/\/[^\s<>，。）；]+/g, (u) => `<a href="${u}">${u}</a>`);
    const en1 = (s) => `<p lang="en">${link(enH(s))}</p>`, zh1 = (s) => `<p lang="zh-Hant" class="z">${link(esc(s))}</p>`;
    const mixed = (s) => lines(s).map((l) => {
      if (!CJK.test(l)) return mode === 'zh' && !l.includes('https://') ? '' : en1(l);
      const m = l.match(/^([^\u3400-\u9fff]+?)\s*／/);
      return mode === 'en' ? (m ? en1(m[1] + (/[：:]\s*$/.test(l) ? ':' : '')) : '') : zh1(l);
    }).join('');
    const pair = (t) => (mode !== 'zh' && t.en ? lines(t.en).map(en1).join('') : '') + (mode !== 'en' || !t.en ? lines(t.zh).map(zh1).join('') : '');
    const prose = (m) => (m.emi ? mixed(m.raw) : pair(m));
    const myWorks = works.filter((x) => x.course === C.courseKey);

    const weeksTab = () => {
      // 從第 9 週點進來（或現在是第 9 週），前面的週收成一列，打開的那週才會在第一個畫面裡
      const open = from || nowWeek, cut = open > 3 && open <= LAST ? open : 0;
      const row = (w) => {
        const s = sess(C, w), off = w.kind === 'noclass', makeup = off && w.remark.includes('補課'), k0 = markOf(C, w);
        const k = makeup ? { en: k0.en + UI.makeup.en, zh: k0.zh + UI.makeup.zh } : k0;
        return `<details class="cw ${w.n === nowWeek ? 'now' : ''} ${off ? 'off' : ''}" ${w.n === open ? 'open' : ''}><summary><b class="num">${w.n}</b><span class="num d">${mdZh(w.date)}</span><span class="ti">${P(off ? offReason(w) : topicT(C, w))}</span><span class="tg">${w.n === nowWeek ? `<b>${L(UI.thisWeek)}</b>` : ''}${k ? `<b class="mark ${off ? '' : 'solid'}">${L(k)}</b>` : ''}</span></summary>
      <div class="body">${P(bodyOf([C], w.n).body)}${s && s.topic ? `<p><a href="${talkHref(s)}">${L(TALK_LINK)}</a></p>` : ''}</div></details>`;
      };
      const old = C.weeks.filter((w) => w.n < cut), rest = C.weeks.filter((w) => w.n >= cut);
      return `<div class="cws">${old.length ? `<details class="old"><summary>${L({ en: `Weeks 1–${cut - 1}`, zh: `第 1–${cut - 1} 週` })}</summary>${old.map(row).join('')}</details>` : ''}${rest.map(row).join('')}</div>`;
    };
    const aboutTab = () => `<div class="prose"><p class="lead">${P(C.tagline)}</p><p class="fs">${[{ en: C.time + ' (' + UI.periods(C.periodsOnly).en + ')', zh: C.time + '（' + UI.periods(C.periodsOnly).zh + '）' }, roomT(C.room), UI.credits(C.credits), UI.capacity(C.capacity), UI.courseCode(C.code)].map((t) => `<span>${L(t)}</span>`).join('')}</p>${pair(C.description)}</div>`;
    const gradingTab = () => `<dl class="gr">${C.grading.map((g) => `<div><dt><b>${P(g.label)}</b><span>${P(g.meaning)}</span></dt><dd class="num">${g.pct}%</dd></div>`).join('')}</dl>
  <div class="prose"><h3>${P(UI.hPolicy)}</h3>${prose(C.gradingNote)}</div>`;
    const rulesTab = () => `<div class="prose">${C.prep ? `<h3>${P(UI.readyBy(C.prep.dueWeek))}</h3><ol>${C.prep.items.map((i) => `<li>${P(i)}</li>`).join('')}</ol><p><a href="${esc(site.elearnUrl)}">${L(C.prep.where)}</a></p>` : ''}${prose(C.bringAndRules)}</div>`;
    const refsTab = () => `<div class="prose">${prose(C.textbook)}${prose(C.links)}</div>`;
    const worksTab = () => `<div class="works"><p class="note">${L(UI.worksNote(myWorks[0].group.slice(0, 5)))}</p><ul>${myWorks.map((x) => `<li>${shot(x)}<h3>${P({ zh: x.title, en: x.en.title })}</h3><div class="sum">${P({ zh: x.summary, en: x.en.summary })}</div></li>`).join('')}</ul></div>`;
    // 海報小圖＝定案海報「一筆洄瀾」的同一筆（ink.js），after() 裡才畫
    const postersTab = () => `<p class="note">${L(UI.wallNote)}${talks.bigPoster ? ` · <a href="${esc(BASE + talks.bigPoster)}">${L({ en: 'All talks on one poster', zh: '全部場次的總海報' })}</a>` : ''}</p><div class="tposters">${talks.sessions.map((s) => {
      const t = { zh: s.topic || UI.titleTbd.zh, en: s.topic ? talks.topicsEn[s.topic] || null : UI.titleTbd.en }, K = INK[s.no - 1], d = dayMd(s.date);
      return `<a class="tposter" style="--g:${K.g};--c:${K.t || K.c2}" href="${talkHref(s)}" aria-label="${esc(plain(UI.posterAria(s.no, d.en, d.zh, t.en || t.zh, t.zh)))}"><span class="tp-art" data-no="${s.no}"><canvas aria-hidden="true"></canvas></span><span class="tp-text"><b class="num">${L(mdT(s.date))}<i class="tp-no">${s.no}</i></b><span>${L(t)}</span></span></a>`;
    }).join('')}</div>`;

    const TABS = [
      ['weeks', { en: 'Weeks', zh: '週次' }, weeksTab],
      ['about', { en: 'About', zh: UI.jOverview.zh }, aboutTab],
      ['grading', UI.jGrading, gradingTab],
      ['rules', { en: 'Prep & rules', zh: '準備與規則' }, rulesTab],
      ['refs', { en: 'Links', zh: UI.jRefs.zh }, refsTab],
      ...(isTalk(C) ? [['posters', { en: 'Posters', zh: '海報' }, postersTab]] : myWorks.length ? [['works', PROJECTS, worksTab]] : []),
    ];
    const tab = TABS.find((t) => t[0] === params.get('t')) || TABS[0];
    return {
      from,
      main: `${BAND}<div class="wrap">
    <div class="crumb-slot">${crumbs([{ t: ALL, href: homeUrl(from) }, ...(from ? [{ t: UI.week(from), href: weekUrl(from) }] : []), { t: bigName(C) }])}</div>
    <div class="chead"><h1>${P(fullName(C))}</h1>
    <p class="fs"><b>${L({ en: DOW_EN[C.weekday], zh: C.dayZh })} <span class="num">${C.time}</span></b><span class="rl">${L(roomT(C.room))}</span><span class="rs">${L(roomShort(C))}</span><span>${L(C.emi ? UI.langEmiLong : UI.langZhLong)}</span></p>
    ${!C.emi && mode !== 'zh' ? `<p class="note" lang="en">${esc(UI.zhTaught)}</p>` : ''}</div>
    <nav class="tabs" aria-label="${esc(plain({ en: 'Course sections', zh: '課程分頁' }))}">${TABS.map((t) => `<a href="${courseUrl(C, from, t === TABS[0] ? '' : t[0])}" ${t === tab ? 'aria-current="page"' : ''}>${L(t[1])}</a>`).join('')}</nav>
    <section class="pane"><h2 class="skip">${L(tab[1])}</h2>${tab[2]()}</section></div>`,
    };
  }
  function strokes() {
    const todo = [...document.querySelectorAll('.tp-art')];
    const step = () => { // 一格畫面畫一張，手機捲動不會卡
      const e = todo.shift();
      if (!e) return;
      const c = e.firstChild, w = 300, h = 250;
      c.width = w * 2; c.height = h * 2;
      const g = c.getContext('2d');
      g.scale(2, 2);
      drawBrush(+e.dataset.no, 16, 14, w - 32, h - 22, { S: 0.27, B: 220, on: [c, g] });
      requestAnimationFrame(step);
    };
    step();
  }

  // ════ 交出去 ════
  if (page === 'week') return { header, footer, main: weekMain(), after: weekAfter, resize: strip, setWeek };
  if (page === 'course') {
    const v = courseView();
    return { header, footer, main: v.main, after() { band(v.from); strokes(); }, resize: () => band(v.from) };
  }
  return { header, footer, main: views(), after: viewsAfter, resize: () => band() };
}

/** 首頁上次選「只看哪門課」；沒選過＝-1（全部） */
export function savedPick() {
  try { return Math.max(-1, groups.findIndex((g) => g[0].courseKey === localStorage.getItem(PICK_KEY))); } catch { return -1; }
}
