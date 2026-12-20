/**
 * Serves the production frontend build (`frontend/dist`) on a local port and
 * proxies `/api/*` to the backend, matching the local trial stack layout used
 * by the performance harness and checkpoint runs (TASK-023, TASK-024).
 *
 * Usage (from the repository root):
 *   node e2e/serve-dist.mjs
 *
 * Environment:
 *   E2E_APP_PORT (default 5173)
 *   E2E_API_TARGET (default http://localhost:3000)
 *   E2E_DIST_DIR (default frontend/dist; absolute or relative to repo root)
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = process.env.E2E_DIST_DIR
  ? resolve(rootDir, process.env.E2E_DIST_DIR)
  : join(rootDir, 'frontend', 'dist');
const port = Number(process.env.E2E_APP_PORT ?? '5173');
const apiTarget = new URL(process.env.E2E_API_TARGET ?? 'http://localhost:3000');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

if (!existsSync(join(distDir, 'index.html'))) {
  console.error(
    'frontend/dist/index.html not found. Run `yarn --cwd frontend build` before starting the production server.',
  );
  process.exit(1);
}

function proxyApi(req, res) {
  const upstream = httpRequest(
    {
      hostname: apiTarget.hostname,
      port: apiTarget.port || 80,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        host: apiTarget.host,
      },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    },
  );

  upstream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'application/json' });
    }
    res.end(
      JSON.stringify({
        error: { code: 'PROXY_UNAVAILABLE', message: 'API upstream unavailable' },
      }),
    );
  });

  req.pipe(upstream);
}

function sendFile(req, res, filePath) {
  const ext = extname(filePath).toLowerCase();
  const relative = filePath.slice(distDir.length).split(sep).join('/');
  const isHashedAsset = relative.startsWith('/assets/');
  const headers = {
    'content-type': MIME_TYPES[ext] ?? 'application/octet-stream',
    'cache-control': isHashedAsset
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  };
  const stat = statSync(filePath);
  headers['content-length'] = String(stat.size);
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

const server = createServer((req, res) => {
  const requestUrl = new URL(req.url ?? '/', `http://localhost:${port}`);

  if (requestUrl.pathname === '/api' || requestUrl.pathname.startsWith('/api/')) {
    proxyApi(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestUrl.pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  const normalized = normalize(decodedPath).replace(/^([/\\])+/, '');
  const candidate = resolve(distDir, normalized);

  if (candidate !== distDir && !candidate.startsWith(`${distDir}${sep}`)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (existsSync(candidate) && statSync(candidate).isFile()) {
    sendFile(req, res, candidate);
    return;
  }

  // SPA fallback only for navigation requests without a file extension.
  if (!extname(decodedPath)) {
    sendFile(req, res, join(distDir, 'index.html'));
    return;
  }

  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, () => {
  console.log(
    `Serving production frontend build from ${distDir} on http://localhost:${port} (API proxy -> ${apiTarget.origin})`,
  );
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
