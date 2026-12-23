/* A small static server for this folder, reachable from this computer only: npm start [-- port] */
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');

const ROOT = path.join(__dirname, '..'),
  TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  };

/* Port 0 takes any free port. Resolves with { url, close }. */
function serve(port = 0) {
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname),
      file = path.join(ROOT, name.endsWith('/') ? name + 'index.html' : name),
      inside = file.startsWith(ROOT + path.sep);
    fs.readFile(inside ? file : '', (err, body) => {
      const type = TYPES[path.extname(file)] || 'application/octet-stream';
      res.writeHead(err ? 404 : 200, { 'content-type': err ? 'text/plain' : type, 'cache-control': 'no-store' });
      res.end(err ? 'Not found' : body);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () =>
      resolve({ url: `http://localhost:${server.address().port}/`, close: () => server.close() }),
    );
  });
}

module.exports = serve;

if (require.main === module) {
  const port = Number(process.argv[2] || 8123);
  serve(port).then(
    s => console.log(`Deep Harness is at ${s.url}  (Ctrl+C stops it)`),
    e => {
      console.error(
        e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try another one: npm start -- ${port + 1}` : e.message,
      );
      process.exit(1);
    },
  );
}
