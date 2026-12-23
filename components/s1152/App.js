'use client';
// 115-2 新版課程網的外殼：建置時先畫好一份 HTML，進瀏覽器後依語言與今天的日期重畫。
// 畫面怎麼組在 lib/s1152/pages.js，這裡只管「什麼時候畫、語言怎麼選」。

import { useLayoutEffect } from 'react';
import { hub, savedPick, defaultMode, courseOf, LANGS } from '@/lib/s1152/pages';

const LANG_KEY = 'hub-lang';

// 建置時畫好的那份是「預設語言」。讀的人要的是別種語言時，先把畫面遮住再換，不然會閃一下。
// 程式下載失敗、或一秒內還沒接手，就直接給看預設語言那份，不會整頁空白。
const GUARD = (def) => `(function(){try{var q=new URLSearchParams(location.search),v=['zh','both','en'],l=q.get('lang');
if(v.indexOf(l)<0)l=localStorage.getItem('${LANG_KEY}');if(v.indexOf(l)<0)l=/^zh/i.test(navigator.language||'')?'${def}':'en';
if(l!=='${def}'||q.get('today')||q.get('t')){var h=document.documentElement;f=function(){h.classList.remove('wait')};h.classList.add('wait');setTimeout(f,1000);addEventListener('error',function(e){if(e.target&&e.target.tagName==='SCRIPT')f()},true)}}catch(e){}})()`;

function boot({ page, slug, week }) {
  const params = new URLSearchParams(window.location.search);
  const ok = (v) => (LANGS.includes(v) ? v : null);
  const saved = () => { try { return ok(localStorage.getItem(LANG_KEY)); } catch { return null; } };
  const root = document.documentElement;

  // 模擬日期（?today=2027-03-10）給備課時預覽用；2027-02-31 這種不存在的日期不算
  const mock = params.get('today');
  const valid = /^\d{4}-\d\d-\d\d$/.test(mock || '') && Number.isFinite(Date.parse(mock)) && new Date(mock).toISOString().slice(0, 10) === mock;
  if (!valid) params.delete('today');
  const today = valid ? mock : new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });

  // 網址有寫語言就照網址（別人傳來的連結）；按上一頁回來則照最後一次選的，網址跟著改成同一種
  const cameBack = performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward';
  // 單場演講頁與 /talks/ 轉址殼會連到 #talks（115-1 那面海報牆的錨點），在新版就是海報分頁
  if (window.location.hash === '#talks') params.set('t', 'posters');

  if (!ok(params.get('lang'))) params.delete('lang');
  let mode = params.get('lang');
  if (!mode || (cameBack && saved())) mode = saved();
  if (!mode) mode = /^zh/i.test(navigator.language || '') ? defaultMode(slug) : 'en';

  const state = { week, pick: savedPick() };
  let view;
  // 選了語言就寫進網址，往下一頁的連結才帶得過去（不能記憶的瀏覽器也一樣）
  const langToUrl = () => {
    params.set('lang', mode);
    const u = new URL(window.location.href);
    u.searchParams.set('lang', mode);
    try { window.history.replaceState(window.history.state, '', u); } catch {}
  };
  const paint = () => {
    root.lang = mode === 'zh' ? 'zh-Hant-TW' : 'en';
    root.dataset.mode = mode;
    view = hub({ page, slug, mode, today, params, state });
    document.querySelector('header').innerHTML = view.header;
    document.querySelector('main').innerHTML = view.main;
    document.querySelector('footer').innerHTML = view.footer;
    document.querySelectorAll('[data-lang]').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.lang;
        try { localStorage.setItem(LANG_KEY, mode); } catch {}
        langToUrl();
        paint();
        document.querySelector(`[data-lang="${mode}"]`).focus();
      };
    });
    view.after();
    root.classList.remove('wait');
  };

  let lastW = window.innerWidth, timer;
  const onResize = () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(() => view.resize(), 150);
  };
  const onShow = (e) => { const v = saved(); if (e.persisted && v && v !== mode) { mode = v; langToUrl(); paint(); } };
  // 同一份文件裡的上一頁／下一頁（點過「聯絡老師」就會有）：瀏覽器只換網址、不重載，週次要自己跟上；語言留在最後選的那個
  const onPop = () => {
    const n = page === 'week' ? Number(window.location.pathname.match(/\/weeks\/(\d+)/)?.[1]) : 0;
    if (n && n !== state.week) view.setWeek(n, window.location.hash);
    const l = new URLSearchParams(window.location.search).get('lang');
    if (l && l !== mode) langToUrl();
  };
  window.addEventListener('popstate', onPop);
  window.addEventListener('resize', onResize);
  window.addEventListener('pageshow', onShow);

  if (params.get('lang') && params.get('lang') !== mode) langToUrl();
  paint();
  if (/^#w\d+$/.test(window.location.hash)) document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('resize', onResize); window.removeEventListener('pageshow', onShow); clearTimeout(timer); };
}

export default function App({ page, slug, week = 1, today }) {
  const def = defaultMode(slug);
  const first = hub({ page, slug, mode: def, today, params: new URLSearchParams(), state: { week, pick: -1 } });
  useLayoutEffect(() => boot({ page, slug, week }), [page, slug, week]);
  const html = (s) => ({ dangerouslySetInnerHTML: { __html: s }, suppressHydrationWarning: true });
  return (
    <div className={`p-${page === 'week' || page === 'course' ? page : 'index'}`} data-course={slug ? courseOf(slug).slug : undefined}>
      <script {...html(GUARD(def))} />
      <a className="skip" href="#main">跳到主要內容 Skip to main content</a>
      <header {...html(first.header)} />
      <main id="main" {...html(first.main)} />
      <footer {...html(first.footer)} />
    </div>
  );
}
