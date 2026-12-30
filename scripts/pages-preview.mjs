// GitHub Pages처럼 dist를 /essaine/ 아래에 띄워 보기: /cart는 cart.html을, 없는 주소는 404.html(SPA 대체 페이지)을 404 상태로 돌려줌
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const base = '/essaine/';
const port = Number(process.env.PORT) || 5530;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(base)) { res.writeHead(302, { Location: base }); return res.end(); }
  let file = normalize(join(root, path.slice(base.length)));
  if (!file.startsWith(normalize(root))) { res.writeHead(403); return res.end(); }
  if (existsSync(file + '.html')) file += '.html';
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { 'Content-Type': types['.html'] });
    res.end(await readFile(join(root, '404.html')));
  }
}).listen(port, () => console.log(`GitHub Pages 미리보기: http://localhost:${port}${base}`));
