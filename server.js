import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/inventory.js', ['inventory.js', 'text/javascript']],
  ['/sample.json', ['sample.json', 'application/json']],
  ['/candidates.json', ['candidates.json', 'application/json']],
]);

const host = '127.0.0.1';
const port = Number(process.env.PORT || 3105);
createServer(async (request, response) => {
  const file = files.get(request.url);
  if (request.method !== 'GET' || !file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const [name, type] = file;
    const body = await readFile(new URL(name, import.meta.url));
    response.writeHead(200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
    }).end(body);
  } catch {
    response.writeHead(500).end();
  }
}).listen(port, host, () => console.log(`http://${host}:${port}`));
