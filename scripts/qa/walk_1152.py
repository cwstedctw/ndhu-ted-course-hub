"""115-2 新版課程網：像真人一樣走一輪。首頁 → 一週 → 一門課 → 往上回；捲動不會跑掉；課綱內容一句沒少。

用法：先 npm run build，再 python scripts/qa/walk_1152.py（約一分鐘）。退出碼 1＝有一項不過。
六段各開一個瀏覽器同時跑，互不相依。預期內容直接從 content/1152/courses.json 算，不看畫面程式怎麼寫。
"""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright
from serve import OUT, start

ROOT = Path(__file__).resolve().parents[2]
D = json.loads((ROOT / 'content/1152/courses.json').read_text(encoding='utf-8'))
C = {c['slug']: c for c in D['courses']}
MID = 'today=2027-03-10'
SWITCHED = json.loads((ROOT / 'content/site.json').read_text(encoding='utf-8'))['currentSemester'] == D['semester']  # 換學期了沒
R = []


def ok(name, cond):
    R.append((bool(cond), name))


def off(w, l):  # 停課那幾週，標籤已經寫了「停課」，標題只留原因
    t = w['title'][l]
    return re.sub(r'^停課（(.+)）$', r'\1', t) if l == 'zh' else re.sub(r'^No class\s*[:-]\s*(.)', lambda m: m[1].upper(), t)


title = lambda w, l: off(w, l) if w['kind'] == 'noclass' else w['title'][l]
body = lambda w, l: w['body'][l].replace('講者與講題於課程網公告。', '').replace('The speaker and title are announced on the course website.', '').strip()
norm = lambda s: re.sub(r'\s+', '', re.sub(r'\[\[(.+?)\]\]', r'（\1）', s))


class Tab:
    def __init__(self, b, **k):
        k.setdefault('locale', 'zh-TW')
        self.ctx = b.new_context(**k)
        self.p = self.ctx.new_page()
        self.p.set_default_timeout(6000)
        self.err = []
        self.p.on('pageerror', lambda e: self.err.append(str(e)[:200]))
        # Windows 上建的舊版頁面，預先載入的 __next.….txt 檔名跟網址對不上（SEMESTER-SWITCH.md §6），線上沒有這個問題
        known = lambda r: sys.platform == 'win32' and '/__next.' in r.url
        self.p.on('response', lambda r: self.err.append(f'{r.status} {r.url}') if r.status >= 400 and not known(r) else None)

    def go(self, q):
        self.p.goto('about:blank')
        self.p.goto(U + q)
        self.ready()

    def ready(self):
        self.p.wait_for_load_state('load')
        self.p.wait_for_function('!!document.documentElement.dataset.mode')
        self.p.wait_for_timeout(60)

    def nav(self, act):  # 點了會換頁的動作
        with self.p.expect_navigation():
            act()
        self.ready()

    h1 = property(lambda s: s.p.inner_text('h1').split('\n')[0])
    mode = property(lambda s: s.p.evaluate('document.documentElement.dataset.mode'))
    y = property(lambda s: s.p.evaluate('scrollY'))


PC = dict(viewport={'width': 1366, 'height': 650})
PHONE = dict(viewport={'width': 375, 'height': 812}, has_touch=True, is_mobile=True)


def three_levels(b):
    t = Tab(b, **PC); g = t.p
    t.go('/1152/?' + MID)
    ok('本週列只有一列、是第 3 週', g.locator('tr.now').count() == 1 and g.locator('tr.now .w b').inner_text() == '3')
    c = g.locator('#w9 td').nth(1)
    c.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})"); g.wait_for_timeout(200)
    y9, bx = t.y, c.bounding_box()
    t.nav(lambda: g.mouse.click(bx['x'] + bx['width'] / 2, bx['y'] + 20))
    ok('點第 9 週那一列 → 第 9 週，日期有帶著走', '/1152/weeks/9/' in g.url and 'Week 9' in t.h1 and MID in g.url)
    g.locator('[data-step="1"]').click(); g.locator('[data-step="1"]').click()
    ok('後一週兩次 → 第 11 週，網址與標題跟著換', '/weeks/11/' in g.url and 'Week 11' in t.h1 and 'Week 11' in g.title())
    g.locator('.ticks li').nth(5).click(); ok('點上面的 6 → 第 6 週', '/weeks/6/' in g.url and 'Week 6' in t.h1)
    t.nav(g.go_back); g.wait_for_timeout(300)
    ok(f'上一頁 → 整學期，停在原來的位置（{y9}→{t.y}）', g.url.split('?')[0].endswith('/1152/') and abs(t.y - y9) < 40)
    t.go('/1152/weeks/9/?' + MID); g.locator('[data-step="1"]').click(); g.reload(); t.ready(); ok('換到第 10 週後重新整理，還是第 10 週', 'Week 10' in t.h1)
    g.locator('.head .ct').click(); g.wait_for_timeout(400); ok('聯絡老師捲到頁尾', g.locator('#contact').bounding_box()['y'] < 650)
    g.go_back(); g.wait_for_timeout(400); ok('再按上一頁，還在第 10 週', 'Week 10' in t.h1 and g.locator('.les').count() == 3)
    t.nav(g.locator('.up .btn').click); ok('按「← 整學期」→ 那一列在畫面裡', 0 < g.locator('#w10').bounding_box()['y'] < 600)
    t.go('/1152/?' + MID); t.nav(g.locator('.top .btn').click); ok('看這一週 → 第 3 週', 'Week 3' in t.h1)
    t.nav(g.locator('.les .more a').nth(1).click); cr = g.inner_text('.crumbs').replace('\n', ' ')
    ok('課程頁位置列：' + cr, '第 3 週' in cr and 'AB' in cr and t.y == 0)
    ok('AB 課程頁沒選過語言時＝中文', t.mode == 'zh')
    t.nav(g.locator('.tabs a').nth(2).click); ok('分頁：配分', g.inner_text('.tabs [aria-current]') == '配分' and '%' in g.inner_text('.pane'))
    t.nav(g.go_back); ok('上一頁 → 週次分頁', g.inner_text('.tabs [aria-current]') == '週次')
    t.nav(g.locator('.crumbs a').nth(1).click); ok('從課程頁回第 3 週', '/1152/weeks/3/' in g.url)
    t.go('/courses/11502-it-apply/?w=3&' + MID); ok('全英課預設中英並列', t.mode == 'both')
    t.go('/1152/')
    for _ in range(40):
        g.keyboard.press('Tab')
        if g.evaluate("!!document.activeElement.closest('tbody')"):
            break
    t.nav(lambda: g.keyboard.press('Enter')); ok('只用鍵盤也進得了一週', '/1152/weeks/1/' in g.url)
    # 捲動不會跑掉（2026-12-23：往下捲就換了內容、課程資訊太大）
    t.go('/1152/?' + MID)
    ok('首頁除了週次表沒有別的內容', g.evaluate("[...document.querySelectorAll('main section,main h2')].every(e=>e.closest('.sem'))"))
    g.evaluate("scrollTo({top:document.querySelector('#w14').offsetTop+document.querySelector('.sem').offsetTop,behavior:'instant'})"); g.wait_for_timeout(100)
    hd = g.locator('.hd th').nth(1).bounding_box(); ok(f'捲到後面課名還在，只佔 {hd["height"]:.0f}px', abs(hd['y']) < 2 and hd['height'] < 50)
    for k in ('ArrowDown', 'PageDown'):
        t.go('/1152/weeks/9/'); g.locator('.ticks li').nth(9).click(); g.keyboard.press(k); g.wait_for_timeout(400)
        ok(f'點過週次再按 {k}：還是第 10 週、畫面往下捲', 'Week 10' in t.h1 and t.y > 0)
    t.go('/1152/weeks/9/'); g.mouse.move(683, 130); g.mouse.wheel(0, 300); g.wait_for_timeout(300); ok('滾輪停在太陽帶上：還是第 9 週', 'Week 9' in t.h1 and t.y > 0)
    t.go('/1152/?today=2027-02-31'); ok('不存在的日期不算數', 'today' not in g.locator('#w1 .w a').get_attribute('href'))
    for d, n in (('2027-04-16', 8), ('2027-04-17', 9), ('2027-04-18', 9), ('2027-04-19', 9), ('2027-06-19', 0)):
        t.go('/1152/?today=' + d); a = g.locator('.top .btn'); href = a.get_attribute('href') if a.count() else ''
        ok(f'{d} 按鈕帶到第 {n} 週' if n else f'{d} 學期結束沒有這顆鈕', f'/weeks/{n}/' in href if n else href == '')
    return t.err


def content_kept(b):
    t = Tab(b, **PC); g = t.p
    twin = {s: [o for o in C.values() if o['courseKey'] == c['courseKey'] and o is not c] for s, c in C.items()}
    for l in ('zh', 'en'):
        t.go('/1152/?lang=' + l); s = norm(g.locator('.sem').text_content())
        miss = [f"{c['slug']} {w['n']}" for c in C.values() for w in c['weeks'] if norm(title(w, l)) not in s and not (l == 'en' and twin[c['slug']])]
        ok(f'首頁 {l} 的週標題都在 {miss}', not miss)
        miss = []
        for n in range(1, 18):
            t.go(f'/1152/weeks/{n}/?lang={l}'); s = norm(g.locator('.week').text_content())
            for c in C.values():
                same = [body(o['weeks'][n - 1], l) for o in [c, *twin[c['slug']]]]
                if not any(norm(x) in s for x in same): miss.append(f"{c['slug']} {n}")
        ok(f'十七個週頁 {l} 的內文都在 {miss}', not miss)
        for slug, c in C.items():
            s = ''
            for tb in ('weeks', 'about', 'grading', 'rules', 'refs'):
                t.go(f'/courses/{slug}/?t={tb}&lang={l}'); s += norm(g.locator('main').text_content())
            want = [title(w, l) for w in c['weeks']] + [body(w, l) for w in c['weeks']] + [c['tagline'][l], c['description'][l]]
            want.append(('科目代碼 ' if l == 'zh' else 'Course code ') + c['code'])
            want += [x for q in c['grading'] for x in (q['label'][l], q['meaning'][l], f"{q['pct']}%")]
            if c['prep']: want += [i[l] for i in c['prep']['items']] + [c['prep']['where'][l]]
            for f in ('gradingNote', 'textbook', 'links', 'bringAndRules'):
                m = c[f]; want += [x for x in m['raw'].split('\n') if bool(re.search(r'[\u3400-\u9fff]', x)) == (l == 'zh')] if m['emi'] else [m[l]]
            miss = [x[:40] for q in want for x in q.split('\n') if x.strip() and norm(x) not in s]
            ok(f'課程頁 {slug} {l} 內容都在 {miss}', not miss)
        t.go(f'/courses/11502-ai-future/?t=weeks&lang={l}')
        blank = g.evaluate("[...document.querySelectorAll('.cw')].filter(e=>e.querySelector('.body').textContent.trim().length<8).map(e=>e.querySelector('b.num').textContent)")
        ok(f'演講課 {l} 十七週打開都有字（講者未定也要寫未定） {blank}', not blank)
    t.go('/1152/?lang=zh'); ok('首頁第 6 週有寫演講課另補課', '另補課' in g.inner_text('#w6'))
    return t.err


def static_side(b):
    # 關掉 JavaScript：建置時畫好的那份就要有完整內容
    t = Tab(b, java_script_enabled=False, **PC); g = t.p
    g.goto(U + '/1152/'); s = norm(g.inner_text('main'))
    ok('關掉 JavaScript：首頁 17 週都看得到', g.locator('tbody tr').count() == 17 and norm('用例子教 AI') in s and norm('Teaching AI by Example') in s)
    g.goto(U + '/courses/11502-ai-future/'); ok('關掉 JavaScript：課程頁看得到', '洄瀾的智慧未來' in g.inner_text('h1') and g.locator('.cw').count() == 17)
    t = Tab(b, locale='en-US', **PC); g = t.p
    t.go('/courses/11502-ai-future/'); ok('英文瀏覽器：中文授課的課也先給英文', t.mode == 'en' and g.is_visible('main') and 'wait' not in (g.get_attribute('html', 'class') or ''))
    # 每頁的連結都通（含 115-1 封存首頁、單場演講頁、海報圖）
    t = Tab(b, **PC); g = t.p; links = set()
    for q in ['/1152/', '/1152/grading/', '/1152/prep/', '/1152/projects/', '/1152/weeks/1/', '/1152/weeks/5/'] + [f'/courses/{s}/?t={x}' for s in C for x in ('weeks', 'rules', 'refs', 'posters')]:
        t.go(q); links |= set(g.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.href)"))
    host = re.match(r'http://[^/]+', U)[0]
    inner = {h.split('#')[0].split('?')[0] for h in links if h.startswith(host)}
    bad = [h for h in inner if not (OUT / (h[len(U) + 1:] + ('index.html' if h.endswith('/') else ''))).is_file()]
    ok(f'{len(inner)} 個站內網址都有檔 {bad}', len(inner) > 35 and not bad)
    ok('教務處與 e學苑的連結都是 https', all(h.startswith('https://') for h in links if not h.startswith(host)))
    # 單場演講頁（QR 會掃進來的那一頁）與新課程頁互相走得通
    t.go('/courses/11502-ai-future/#talks'); ok('舊錨點 #talks → 海報分頁', g.locator('.tabs [aria-current]').inner_text() == '海報' and g.locator('.tposter').count() == 12)
    g.wait_for_timeout(1200); n = g.evaluate("[...document.querySelectorAll('.tp-art canvas')].filter(c=>c.width===600&&c.getContext('2d').getImageData(0,0,600,500).data.some(v=>v)).length"); ok(f'十二張海報小圖都有筆畫（{n}）', n == 12)
    hrefs = [a.get_attribute('href') for a in g.locator('.tposter').all()]; ok('第 n 張小圖點開第 n 場的海報', [re.search(r'11502-t(\d\d)-', h).group(1) for h in hrefs] == [f'{i:02d}' for i in range(1, 13)])
    ctx = b.new_context(**PC); g = ctx.new_page(); g.goto(U + '/courses/11502-ai-future/talks/t01/'); g.locator('a[href*="/courses/11502-ai-future/#talks"]').first.click(); g.wait_for_selector('.tposter'); ok('單場演講頁按「回海報牆」回到新課程頁的海報', '11502-ai-future' in g.url)
    for q in ('/1152/', '/courses/11502-it-apply/', '/courses/11502-ai-future/talks/t01/'):
        ok(f'{q} ' + ('開放搜尋引擎收錄' if SWITCHED else '換學期前不給搜尋引擎收錄'), ('noindex' in (OUT / q.strip('/') / 'index.html').read_text(encoding='utf-8')) != SWITCHED)
    seen = lambda f: re.sub(r'<script[\s\S]*?</script>', '', (OUT / f).read_text(encoding='utf-8'))
    if SWITCHED:
        ok('首頁是 115-2 的週次表', 'id="w17"' in seen('index.html'))
        for f in ('1151/index.html', 'courses/index.html', 'courses/11501-ai-intro-aa/index.html'):
            ok(f'{f} 有寫「已結束、內容保留」', '課程已結束、內容保留備查' in seen(f))
        g = t.p; g.goto(U + '/1151/'); t.nav(g.locator('.sem-banner a').click); ok('從 115-1 按「看這學期的課程」到新首頁，樣式沒混在一起', g.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(11, 30, 51)' and g.evaluate("getComputedStyle(document.querySelector('.head')).display") == 'flex' and g.locator('.site-head').count() == 0)
    else:
        ok('115-1 首頁沒有連到 115-2', '1152' not in seen('index.html'))
        ok('/1151/ 跟現在的首頁內容一樣', re.sub(r'<link rel="canonical"[^>]*>', '', seen('1151/index.html')).split('<body')[1] == seen('index.html').split('<body')[1])
    return t.err


def phone(b):
    t = Tab(b, **PHONE); m = t.p; s = t.ctx.new_cdp_session(m)

    def swipe(x, y):
        s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 9):
            s.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + i, 'y': y - i * 14}]}); m.wait_for_timeout(16)
        s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); m.wait_for_timeout(300)
    for x in (90, 190, 320):
        t.go('/1152/weeks/9/'); r = m.locator('.strip').bounding_box(); swipe(x, r['y'] + r['height'] - 12)
        ok(f'手機從太陽帶 x={x} 往上滑：還是第 9 週、畫面有捲', 'Week 9' in t.h1 and t.y > 40)
    t.go('/1152/weeks/9/'); r = m.locator('.ticks li').nth(2).bounding_box(); st = m.locator('.strip').bounding_box(); hit = []
    for y in range(int(st['y']) + 16, int(st['y'] + st['height']), 8):
        m.touchscreen.tap(r['x'] + r['width'] / 2, y); m.wait_for_timeout(30); hit.append('Week 9' in t.h1)
    ok(f'手機在太陽帶從上點到下 {len(hit)} 處都不換週', all(hit))
    m.locator('[data-step="1"]').tap(); m.wait_for_timeout(120); ok('手機按箭頭 → 第 10 週', 'Week 10' in t.h1)
    t.go('/1152/?' + MID); ok('手機看「全部」每行都有課名短標', m.locator('.lb:visible').count() == 51)
    t.nav(m.locator('.mn a').first.tap); ok('手機首頁點得進資訊的課程頁', 'it-apply' in m.url)
    for l in ('zh', 'both', 'en'):
        t.go(f'/courses/11502-it-apply/?w=9&lang={l}&' + MID); h = m.evaluate("[document.querySelector('.head nav').offsetHeight,document.querySelector('.tabs').offsetHeight,document.querySelector('.head .ct').offsetWidth]")
        ok(f'手機 {l}：選單、分頁列各一行，聯絡老師看得到 {h}', h[0] < 46 and h[1] < 50 and h[2] > 20)
    t.go('/1152/?lang=zh&' + MID); s1 = m.inner_text('.inf'); ok('手機首頁有教室與授課語言', all(x in s1 for x in ('E403', 'C101', '全英 EMI', '中文授課')))
    t.go('/1152/?' + MID); m.evaluate("document.querySelector('#w12').scrollIntoView({block:'center',behavior:'instant'})"); m.wait_for_timeout(150); pk = m.locator('.picks').bounding_box()
    ok(f'手機捲到第 12 週，課程選鈕還在上面（{pk["height"]:.0f}px）', abs(pk['y']) < 2)
    m.locator('button[data-pick="2"]').click(); only = lambda: m.locator('tbody td.g2:visible').count() == 17 and m.locator('tbody td.g0:visible').count() == 0
    ok('手機只看演講課', only()); m.reload(); t.ready(); ok('重新整理後記得', only()); m.evaluate('localStorage.clear()')
    pc = Tab(b, **PC)
    for x, nm in ((pc, '電腦'), (t, '手機')):  # 2026-12-23 立霧找到的幾種踩雷，兩種寬度都要過
        g = x.p
        x.go('/1152/weeks/9/?' + MID); x.nav(g.locator('.up .btn').click); g.wait_for_timeout(300)
        y = g.locator('#w9 .w b').bounding_box()['y']; bar = g.evaluate("Math.max(0,...[...document.querySelectorAll('.picks,.hd>*')].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect()).filter(r=>r.top<=1).map(r=>r.bottom))")
        ok(f'{nm}：第 9 週回整學期，數字沒被黏住的列蓋到（{y:.0f}>{bar:.0f}）', bar < y < g.viewport_size['height'] - 60)
        x.go('/1152/weeks/9/?' + MID); x.nav(g.locator('.les .more a').first.click)
        y = g.locator('.cw[open]').bounding_box()['y']; ok(f'{nm}：從第 9 週進課程頁，第 9 週就在第一個畫面（{y:.0f}）', y < g.viewport_size['height'] - 120)
        g.locator('.old>summary').click(); ok(f'{nm}：前面 8 週收成一列、點得開', g.locator('.old .cw').count() == 8 and g.locator('.old .cw').first.is_visible())
        x.nav(g.locator('.crumbs a').first.click); ok(f'{nm}：課程頁 → 整學期 停在第 9 週', g.url.endswith('#w9'))
        x.go('/1152/weeks/9/?' + MID); a = g.locator('.strip .art').bounding_box(); g.mouse.click(a['x'] + 80, a['y'] + 12); ok(f'{nm}：點太陽帶的圖不換週', '9' in x.h1)
        x.go('/1152/?lang=zh&' + MID); g.locator('[data-lang=en]').click(); x.nav(g.locator('.top .btn').click); a = x.mode; x.nav(g.go_back)
        ok(f'{nm}：換成 EN，下一頁與上一頁都還是 EN', (a, x.mode) == ('en', 'en')); g.evaluate('localStorage.clear()')
    return t.err + pc.err


def long_titles(b):
    """講題還沒公布時十二場都是短句，看不出長講題會不會壓到筆畫；塞真的長度進去量"""
    long = {'zh': '從 AI for GIS 到 GIS for AI：日本 GeoAI 發展路徑對台灣智慧防災治理轉型之啟示',
            'en': "From AI for GIS to GIS for AI: What Japan's GeoAI Path Means for Taiwan's Smart Disaster Governance"}
    errs = []
    for w in (320, 390, 800, 1280):
        t = Tab(b, viewport={'width': w, 'height': 900}); g = t.p
        for l, text in long.items():
            t.go(f'/courses/11502-ai-future/?t=posters&lang={l}')
            g.evaluate("t=>document.querySelectorAll('.tp-text>span').forEach((s,i)=>{if(i%3!=1)s.textContent=t})", text)
            bad = g.evaluate("""()=>[...document.querySelectorAll('.tposter')].filter(e=>{const r=x=>x.getBoundingClientRect(),c=r(e),a=r(e.querySelector('.tp-art')),d=r(e.querySelector('.tp-text b')),s=r(e.querySelector('.tp-text>span'));
              return d.top<a.bottom-1||s.bottom>c.bottom+1||s.right>c.right+1}).length""")
            ok(f'海報分頁 {w} 寬 {l}：長講題不壓到筆畫、不超出海報（{bad} 張有問題）', not bad and not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
        errs += t.err
    return errs


def history_and_slow(b):
    """上一頁／下一頁時，網址、內容、語言要說同一件事；程式下載不到也要看得到內容"""
    errs = []
    for loc in ('zh-TW', 'en-US'):
        t = Tab(b, viewport={'width': 1280, 'height': 800}, locale=loc)
        g = t.p

        def same(name):
            g.wait_for_timeout(350)
            u = g.url
            m, l = re.search(r'/weeks/(\d+)/', u), re.search(r'lang=(\w+)', u)
            h = g.locator('h1').first.inner_text()
            mode = g.evaluate('document.documentElement.dataset.mode')
            ok(f'{loc} {name}：網址、內容、語言一致', (not m or m[1] in re.findall(r'\d+', h)) and l and l[1] == mode and ('Week' in h or 'Intro' in h) == (mode != 'zh'))

        t.go(f'/1152/?lang=zh&{MID}')
        t.nav(lambda: g.locator('#w9 th a').click())
        g.locator('[data-step="1"]').click()
        g.locator('[data-step="1"]').click()
        g.locator('a[href="#contact"]').first.click()
        g.locator('[data-lang="en"]').click()
        g.locator('[data-step="-1"]').click()
        same('換週')
        g.go_back(); same('換週後按上一頁')
        g.go_forward(); same('換週後按下一頁')
        g.go_back(); g.go_back(); same('再上一頁回整學期')
        t.go('/courses/11502-ai-intro-aa/?lang=zh')
        t.nav(lambda: g.locator('.tabs a').nth(2).click())
        g.locator('[data-lang="en"]').click()
        t.nav(lambda: g.locator('.tabs a').nth(4).click())
        g.go_back(); same('課程頁換分頁後上一頁')
        g.go_back(); same('課程頁換分頁後再上一頁')
        errs += t.err
        t = Tab(b, locale=loc)
        t.p.route('**/*.js*', lambda r: r.abort())
        for q in ('/1152/', '/courses/11502-ai-intro-aa/?t=grading'):
            t.p.goto(U + q)
            t.p.wait_for_timeout(1200)
            ok(f'{loc} {q} 程式下載失敗也看得到內容', t.p.evaluate("getComputedStyle(document.querySelector('main')).visibility") == 'visible' and len(t.p.inner_text('main')) > 300)
    return errs


def run(f):
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            return f(b)
        except Exception as e:  # 一段中途斷掉也要看到其他段的結果
            return [f'{f.__name__} 中斷：{str(e)[:400]}']
        finally:
            b.close()


U = start()
with ThreadPoolExecutor(6) as ex:
    err = [x for r in ex.map(run, (three_levels, content_kept, static_side, phone, history_and_slow, long_titles)) for x in r]
bad = [n for k, n in R if not k]
print(f'{len(R)} 項，{len(bad)} 項不過；程式錯誤 {len(err)}')
for x in bad + err:
    print('  BAD', x)
if '-v' in sys.argv:
    print('\n'.join('  OK  ' + n for k, n in R if k))
sys.exit(bool(bad or err))
