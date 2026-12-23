"""115-2 新版課程網：每一頁 × 三種語言 × 幾個日期 × 幾種寬度，量看得出來的毛病。

量什麼：程式錯誤、讀不到的檔、橫向捲動、字被切掉、小於 14px 的字、對比不到 4.5、
        英文模式漏出中文、印出 null／undefined、圖沒載入。
用法：先 npm run build，再 python scripts/qa/pages_1152.py（約一分鐘）。退出碼 1＝有問題。
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
from serve import start

JS = r'''()=>{const o=[],de=document.documentElement;if(de.scrollWidth>innerWidth)o.push('橫向捲動 '+de.scrollWidth);
const lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
const rgb=s=>s.match(/[\d.]+/g).map(Number);
const w=document.createTreeWalker(document.body,4),seen=new Set();let n;
while(n=w.nextNode()){const t=n.data.trim();if(!t)continue;const e=n.parentElement;if(e.closest('script,noscript,next-route-announcer,.skip,svg')||!e.checkVisibility({visibilityProperty:true}))continue;
const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize);if(fs<14)o.push('字太小 '+fs+' '+t.slice(0,20));
if(/\b(null|undefined|NaN)\b|\[object/.test(t))o.push('印出程式字 '+t.slice(0,40));
let b=e,bg=null;while(b){const c=rgb(getComputedStyle(b).backgroundColor);if(c.length<4||c[3]>0){bg=c;break}b=b.parentElement}
if(bg&&!e.closest(':disabled,.ticks')){const A=lum(rgb(cs.color)),B=lum(bg),r=(Math.max(A,B)+.05)/(Math.min(A,B)+.05);if(r<4.5){const k=(e.className||e.tagName)+r.toFixed(1);if(!seen.has(k)){seen.add(k);o.push('對比 '+r.toFixed(2)+' '+t.slice(0,24))}}}
if(de.dataset.mode==='en'&&/[\u3400-\u9fff]/.test(t)&&!e.closest('[lang=zh-Hant]'))o.push('英文模式有中文 '+t.slice(0,20));
const r=document.createRange();r.selectNodeContents(n);if(r.getBoundingClientRect().right>innerWidth+1&&!e.closest('nav,.works li,[data-pick="-1"] tbody td'))o.push('被切掉 '+t.slice(0,20));}
document.querySelectorAll('img').forEach(i=>{if(!i.complete||!i.naturalWidth)o.push('圖沒載入 '+i.src)});return [...new Set(o)]}'''
COURSES = {'11502-ai-intro-aa': 'works', '11502-ai-intro-ab': 'works', '11502-it-apply': 'works', '11502-ai-future': 'posters'}
VIEWS = ('/1152/', '/1152/weeks/1/', '/1152/grading/', '/1152/prep/', '/1152/projects/')
LANGS, MID = ('zh', 'both', 'en'), '2027-03-10'


def jobs():
    for v in VIEWS:
        for w in (375, 768, 1024, 1280, 1600):
            for l in LANGS:
                for d in ('2026-12-23', MID, '2027-04-20', '2027-06-25'):
                    if d != MID and (w not in (375, 1280) or v not in VIEWS[:2]):
                        continue
                    yield v, '', w, l, d
    for n in (2, 9, 15, 17):
        for w in (375, 1280):
            for l in LANGS:
                yield f'/1152/weeks/{n}/', '', w, l, MID
    for c, last in COURSES.items():
        for t in ('weeks', 'about', 'grading', 'rules', 'refs', last):
            for w in (375, 1280) + ((768,) if t in ('weeks', last) else ()):
                for l in LANGS:
                    yield f'/courses/{c}/', f't={t}&w=3&', w, l, MID


def run(js):
    out = []
    with sync_playwright() as p:
        b, ctx = p.chromium.launch(), {}
        for v, q, w, l, d in js:
            if w not in ctx:
                ctx[w] = b.new_context(viewport={'width': w, 'height': 850}, locale='zh-TW')
            g, er = ctx[w].new_page(), []
            g.set_default_timeout(6000)
            g.on('pageerror', lambda e: er.append('程式錯誤 ' + str(e)[:200]))
            g.on('console', lambda m: er.append('console ' + m.text[:200]) if m.type == 'error' else None)
            g.goto(f'{U}{v}?{q}lang={l}&today={d}', timeout=30000)  # 六個瀏覽器同時起跑，第一頁會慢
            g.wait_for_function(f"document.documentElement.dataset.mode==='{l}'")
            g.wait_for_timeout(30)
            res = er + g.evaluate(JS)
            if v == '/1152/' and w < 901:
                g.locator('button[data-pick="2"]').click()
                res += ['只看演講：' + x for x in g.evaluate(JS)]
                g.locator('button[data-pick="-1"]').click()
            if 't=weeks' in q:
                g.evaluate("document.querySelectorAll('.cws details').forEach(d=>d.open=true)")
                res += ['全打開：' + x for x in g.evaluate(JS)]
            if res:
                out.append((v, q, w, l, d, sorted(set(res))[:8]))
            g.close()
        b.close()
    return len(js), out


U, J, N = start(), list(jobs()), 6
with ThreadPoolExecutor(N) as ex:
    R = list(ex.map(run, [J[i::N] for i in range(N)]))
bad = [x for _, o in R for x in o]
print(sum(n for n, _ in R), '次載入，', len(bad), '次有問題')
for x in bad[:12]:
    print(x)
sys.exit(bool(bad))
