import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCorsHeaders, handleApiRequest } from './server/apiRouter.mjs';
import { getPrimaryModelId, isGroqConfigured } from './server/config/models.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, 'dist');
const port = Number(process.env.PORT) || 3000;

/**
 * Safely loads local .env variables on the server ONLY (never overrides existing env vars,
 * never logs or exposes secret values).
 */
function loadLocalEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore malformed local .env file
  }
}

loadLocalEnv();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const SEO_HEAD_INJECT = `
    <title>KiraBilge — Haklarını bil, bilinçli hareket et.</title>
    <meta name="description" content="Türkiye Cumhuriyeti mevzuatına dayalı RAG destekli yapay zekâ hukuk bilgi ve bilimsel araştırma platformu." />
    <meta name="application-name" content="KiraBilge" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="KiraBilge" />
    <meta property="og:title" content="KiraBilge — Haklarını bil, bilinçli hareket et." />
    <meta property="og:description" content="TBK, TMK, HMK, İİK, TKHK ve yönetmeliklere dayalı kaynak odaklı hukuk bilgi platformu." />
    <meta property="og:locale" content="tr_TR" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="KiraBilge — Haklarını bil, bilinçli hareket et." />
    <meta name="twitter:description" content="Mevzuat temelli hukuki bilgilendirme ve bilimsel araştırma laboratuvarı." />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="KiraBilge" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <link rel="icon" type="image/png" href="/logo.png" />
    <link rel="apple-touch-icon" href="/logo.png" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "KiraBilge",
        "applicationCategory": "ReferenceApplication",
        "operatingSystem": "All",
        "inLanguage": "tr",
        "description": "Haklarını bil, bilinçli hareket et. Türkiye Cumhuriyeti mevzuatına dayalı yapay zekâ hukuk bilgi platformu.",
        "email": "mailto:hakbileu@gmail.com"
      }
    </script>
    <style id="kirabilge-viewport-reset">
      html, body, #root {
        height: 100%;
        height: 100dvh;
        width: 100%;
        max-width: 100vw;
        overflow: hidden;
        overscroll-behavior: none;
        -webkit-font-smoothing: antialiased;
        margin: 0;
        padding: 0;
      }
      * {
        box-sizing: border-box;
      }
      textarea:focus, input:focus {
        outline: none;
      }
    </style>
`;

function renderIndexHtml(filePath) {
  let html = fs.readFileSync(filePath, 'utf-8');
  html = html.replace(
    /<meta name="viewport"[^>]*>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover" />'
  );
  html = html.replace(/<title>.*?<\/title>/i, '');
  html = html.replace('</head>', `${SEO_HEAD_INJECT}\n</head>`);
  return html;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method === 'OPTIONS') {
    const cors = getCorsHeaders(req);
    res.writeHead(204, cors);
    res.end();
    return;
  }

  let urlObj;
  try {
    urlObj = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const pathname = urlObj.pathname;

  // Backend API routes (server-side only; GROQ_API_KEY never leaves server)
  if (pathname.startsWith('/api/')) {
    await handleApiRequest(req, res, pathname, urlObj);
    return;
  }

  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.resolve(distDir, safePath === '/' ? 'index.html' : safePath.replace(/^[/\\]+/, ''));

  if (!candidate.startsWith(distDir + path.sep) && candidate !== path.join(distDir, 'index.html')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
    if (ext === '.html') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.writeHead(200);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(renderIndexHtml(candidate));
      return;
    }
    if (safePath.includes('/_expo/static/') || safePath.includes('/assets/')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    res.writeHead(200);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.writeHead(200);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(renderIndexHtml(indexFile));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Build output not found. Run npm run build first.');
});

server.listen(port, '0.0.0.0', () => {
  console.log(
    `KiraBilge 2.0 sunucusu http://0.0.0.0:${port} adresinde çalışıyor · model=${getPrimaryModelId()} · groqKey=${isGroqConfigured() ? 'tanımlı' : 'eksik'}`
  );
});
