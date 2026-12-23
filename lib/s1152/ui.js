// 115-2 新版課程網的介面字（中英對照）。每一筆都是 {en, zh}；會帶數字或日期的寫成函式。
// 課程內容的中英文不在這裡，在 content/1152/courses.json。
export const MON_EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const DOW_EN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export const DOW_ZH = '日一二三四五六';
export const mdEn = iso => MON_EN[Number(iso.slice(5,7))-1]+' '+Number(iso.slice(8,10));
export const dayEn = iso => DOW_EN[new Date(iso).getUTCDay()];
export const UI = {
  brandWord: {en:'NDHU Course Handbook', zh:'東華大學　課程手帖'},
  navElearn: {en:'e-Learning ↗', zh:'e學苑 ↗'},
  navContact: {en:'Contact', zh:'聯絡老師'},
  statusPre: n => ({en:'Classes start in '+n+(n===1?' day':' days'), zh:'距開學還有 '+n+' 天'}),
  statusDone: {en:'This semester has ended', zh:'本學期已結束'},
  week: n => ({en:'Week '+n, zh:'第 '+n+' 週'}),
  kind: {class:{en:'Class', zh:'上課'}, noclass:{en:'No class', zh:'停課'}, midterm:{en:'Midterm', zh:'期中'}, final:{en:'Final', zh:'期末'}},
  makeup: {en:' · to be made up', zh:'・另補課'},
  credits: n => ({en:n+(n===1?' credit':' credits'), zh:n+' 學分'}),
  courseCode: c => ({en:'Course code '+c, zh:'科目代碼 '+c}),
  capacity: n => ({en:'Capacity '+n, zh:'名額 '+n+' 人'}),
  noExam: {en:'No written exam', zh:'無紙筆考試'},
  langEmiLong: {en:'Taught in English (EMI)', zh:'全英授課（EMI）'},
  langZhLong: {en:'Taught in Chinese', zh:'中文授課'},
  periods: p => ({en:(/[–-]/.test(p)?'Periods ':'Period ')+p, zh:p+' 節'}),
  readyBy: n => (n ? {en:'Before the Week '+n+' class', zh:'第 '+n+' 週上課前備好'} : {en:'Pre-course setup', zh:'課前準備'}),
  classStarts: d => ({en:'Classes start '+dayEn(d)+', '+mdEn(d), zh:Number(d.slice(5,7))+'/'+Number(d.slice(8,10))+' 開學'}),
  enrollNotice: {en:'Course selection notices (Office of Academic Affairs) ↗', zh:'教務處選課公告 ↗'},
  doneSub: {en:'You can still find each course\'s weekly schedule and resources below.', zh:'各班的週表和參考資料都留在下方。'},
  worksH: {en:'What past students made', zh:'學長姐做過什麼'},
  worksNote: s => ({en:'Final projects from '+s+'; student names are not shown', zh:s+' 期末作品，只列作品名稱'}),
  shotOf: t => ({en:'Screenshot of '+t, zh:t+' 的畫面'}),
  thisWeek: {en:'This week', zh:'本週'},
  wallNote: {en:'Poster templates; each title appears once the speaker is confirmed', zh:'海報樣板・講者確認後換上講題'},
  titleTbd: {en:'Title to be announced', zh:'講題確認後公布'},
  posterAria: (n,dEn,dZh,tEn,tZh) => ({en:'Talk '+n+', '+dEn+': '+tEn+' (poster)', zh:'第 '+n+' 場 '+dZh+'：'+tZh+'（海報）'}),
  footerScoreLater: {en:'Grade lookup (opens during the semester)', zh:'成績查詢（學期中開放）'},
  footerArchive: {en:'115-1 courses & projects ↗', zh:'115-1 課程與作品 ↗'},
  jOverview: {en:'Overview', zh:'課程介紹'},
  jGrading: {en:'Grading', zh:'配分'},
  jRefs: {en:'Resources', zh:'參考資料'},
  hGrading: {en:'Grading', zh:'成績怎麼算'},
  hPolicy: {en:'Full grading policy', zh:'評分說明全文'},
  zhTaught: 'Taught in Chinese. This English translation is for reference only; the Chinese syllabus is the official version.',
  langGroup: '語言 Language'
};
