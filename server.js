const root = import.meta.dir;
const port = Number(process.env.PORT) || 5173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(req) {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';
    const safe = path.replace(/\.\.+/g, '');
    const file = Bun.file(root + safe);
    const exists = await file.exists();
    if (!exists) {
      const index = Bun.file(root + '/index.html');
      if (await index.exists() && !safe.includes('.')) {
        return new Response(index, { headers: { 'content-type': TYPES['.html'] } });
      }
      return new Response('Not found', { status: 404 });
    }
    const ext = safe.slice(safe.lastIndexOf('.'));
    return new Response(file, {
      headers: {
        'content-type': TYPES[ext] || 'application/octet-stream',
        'cache-control': 'no-cache',
      },
    });
  },
});

console.log(`Guardians of Arcana running at http://127.0.0.1:${server.port}`);
