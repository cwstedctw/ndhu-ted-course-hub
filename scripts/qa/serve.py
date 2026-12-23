"""把 out/ 用跟正式站一樣的子路徑開在本機（只給 scripts/qa/ 的檢查與預覽用）。
單獨跑＝開預覽：python scripts/qa/serve.py  → 印出網址，Ctrl+C 結束。"""
import atexit
import http.server
import re
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'out'


def base_path():
    """從建好的頁面反推子路徑（建置時有沒有設 BASE_PATH 都能跑）"""
    return re.search(r'href="([^"]*)/logo\.png"', (OUT / '1152/index.html').read_text(encoding='utf-8')).group(1)


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    base = ''

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(OUT), **k)

    def send_head(self):
        path = self.path.split('?')[0]
        if not path.startswith(self.base + '/'):
            self.send_error(404)
            return None
        # 少了最後的斜線：跟 GitHub Pages 一樣，帶著子路徑轉過去
        if (OUT / path[len(self.base) + 1:]).is_dir() and not path.endswith('/'):
            self.send_response(301)
            self.send_header('Location', path + '/' + self.path[len(path):])
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        self.path = self.path[len(self.base):]
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600' if '/_next/static/' in self.path else 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256  # 預設 5，幾個瀏覽器同時開頁就會被拒絕連線、頁面少了樣式
    daemon_threads = True

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], ConnectionError):  # 瀏覽器關頁時斷線是正常的
            super().handle_error(request, client_address)


def start():
    """另開一個行程當伺服器，回傳網址；檢查跑完自動收掉"""
    p = subprocess.Popen([sys.executable, __file__, '0'], stdout=subprocess.PIPE, text=True, encoding='utf-8')
    atexit.register(p.kill)
    return p.stdout.readline().strip().removesuffix('/1152/')


if __name__ == '__main__':
    Handler.base = base_path()
    s = Server(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 4115), Handler)
    print(f'http://127.0.0.1:{s.server_port}{Handler.base}/1152/', flush=True)
    s.serve_forever()
