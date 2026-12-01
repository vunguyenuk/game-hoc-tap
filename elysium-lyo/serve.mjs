// Máy chủ tĩnh siêu nhỏ (không cần cài gì) để mở bản build trong thư mục dist/.
//   node serve.mjs          → mở http://localhost:5173
//   node serve.mjs 8080     → đổi cổng

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
let port = Number(process.argv[2]) || 5173;

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(root, urlPath === '/' ? 'index.html' : urlPath);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('Không tìm thấy'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { port++; server.listen(port); } else throw e;
});
server.on('listening', () => console.log(`\n  Game đang chạy tại:  http://localhost:${port}\n  (Đóng cửa sổ này để tắt)\n`));
server.listen(port);
