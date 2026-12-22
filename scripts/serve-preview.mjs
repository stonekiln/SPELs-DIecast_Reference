// Run from an extracted search-preview-site artifact: node serve-preview.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const base = '/SPELs-DIecast_Reference/';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/') {
      res.writeHead(302, { Location: base }); res.end(); return;
    }
    if (!url.pathname.startsWith(base)) throw Error('Not found');
    const path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!path.startsWith(resolve(root, 'SPELs-DIecast_Reference') + sep) && path !== resolve(root, 'SPELs-DIecast_Reference')) throw Error('Not found');
    let file = path;
    try { if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html'); }
    catch { file += '.html'; }
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:' + port + base));
