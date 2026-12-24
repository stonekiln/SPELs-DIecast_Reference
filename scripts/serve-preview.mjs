// Run from an extracted search-preview-site artifact: node serve-preview.mjs
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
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
const openBrowser = process.argv.includes('--open');
const server = createServer(async (req, res) => {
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
});
server.on('error', err => {
  if (err.code === 'EADDRINUSE' && openBrowser) {
    // Repeated previews can run side by side without serving an older build.
    server.listen(0, '127.0.0.1');
  } else {
    console.error(err.message);
    process.exitCode = 1;
  }
});
server.on('listening', () => {
  const url = 'http://127.0.0.1:' + server.address().port + base;
  console.log('Preview: ' + url + '\nKeep this window open; Ctrl+C stops the preview.');
  if (openBrowser && process.platform === 'win32') {
    const child = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore', windowsHide: true });
    child.on('error', () => console.log('Open the displayed URL manually.'));
  }
});
server.listen(port, '127.0.0.1');

