// 极简静态服务器：npm run dev 之后打开 http://localhost:5178
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = normalize(join(fileURLToPath(import.meta.url), '..', '..'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
http.createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const f = normalize(join(root, p));
    if (!f.startsWith(root + sep) && !f.startsWith(root)) throw 0;
    const b = await readFile(f);
    r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(b);
  } catch { r.writeHead(404); r.end('404'); }
}).listen(5178, '127.0.0.1', () => console.log('http://localhost:5178'));
