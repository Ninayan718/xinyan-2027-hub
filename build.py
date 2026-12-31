#!/usr/bin/env python3
"""构建：合成 index.html + 生成静态 PNG 图标 + 按内容 md5 生成 sw.js 缓存版本。纯标准库，无 PIL。"""
import os, zlib, struct, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')

def compose():
    tpl = open(os.path.join(SRC, 'index.template.html'), encoding='utf-8').read()
    css = open(os.path.join(SRC, 'style.css'), encoding='utf-8').read()
    content = open(os.path.join(SRC, 'content.js'), encoding='utf-8').read()
    app = open(os.path.join(SRC, 'app.js'), encoding='utf-8').read()
    out = tpl.replace('{{CSS}}', css).replace('{{CONTENT}}', content).replace('{{APP}}', app)
    with open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(out)
    print('index.html', len(out), 'bytes')

# ---------- 纯 Python PNG 绘制 ----------
def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

def write_png(path, w, h, rows):
    raw = b''.join(b'\x00' + bytes(row) for row in rows)
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9))
           + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)

def in_round_rect(x, y, x0, y0, x1, y1, r):
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx = max(min(x, x1 - r), x0 + r)
    cy = max(min(y, y1 - r), y0 + r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r

def dseg(px, py, x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    L = dx * dx + dy * dy
    if L == 0:
        return ((px - x1) ** 2 + (py - y1) ** 2) ** 0.5
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / L))
    return ((px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2) ** 0.5

def make_icon(path, size=180):
    # 深墨绿圆角底 + 米白靶心圆环 + 砖红对勾（总台/目标达成意象）
    cx, cy = size / 2, size / 2
    ring_r, ring_w = 52, 9
    tick = [(52, 92, 76, 114), (76, 114, 128, 66)]
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            r, g, b, a = 34, 58, 53, 255
            if not in_round_rect(x, y, 0, 0, size - 1, size - 1, 40):
                r = g = b = 0; a = 0
            else:
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                cov_ring = max(0.0, min(1.0, (ring_w / 2 + 1.2 - abs(d - ring_r)) / 1.2))
                if cov_ring > 0:
                    r = int(r + (245 - r) * cov_ring)
                    g = int(g + (239 - g) * cov_ring)
                    b = int(b + (226 - b) * cov_ring)
                dt = min(dseg(x, y, *s) for s in tick)
                cov_tick = max(0.0, min(1.0, (8.5 - dt) / 1.2))
                if cov_tick > 0:
                    r = int(r + (193 - r) * cov_tick)
                    g = int(g + (68 - g) * cov_tick)
                    b = int(b + (46 - b) * cov_tick)
            row.extend((r, g, b, a))
        rows.append(row)
    write_png(path, size, size, rows)

def make_sw(html_path, sw_path):
    md5 = hashlib.md5(open(html_path, 'rb').read()).hexdigest()[:10]
    sw = f"""const CACHE='xy-2027-hub-{md5}';
const FILES=['./','./index.html','./apple-touch-icon.png','./manifest.json'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',e=>{{
  if(e.request.method!=='GET')return;
  e.respondWith(
    caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{{
      if(resp.ok){{const cp=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}}
      return resp;
    }}).catch(()=>caches.match('./index.html')))
  );
}});
"""
    with open(sw_path, 'w', encoding='utf-8') as f:
        f.write(sw)
    print('sw cache:', 'xy-2027-hub-' + md5)

if __name__ == '__main__':
    compose()
    make_icon(os.path.join(HERE, 'apple-touch-icon.png'))
    make_sw(os.path.join(HERE, 'index.html'), os.path.join(HERE, 'sw.js'))
    print('done')
