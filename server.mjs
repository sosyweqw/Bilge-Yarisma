import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');
const port = Number(process.env.PORT) || 3000;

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
    <meta name="description" content="Türkiye’de 15 temel hukuk alanında mevzuat dayanaklı, sade Türkçe yapay zekâ hukuk bilgi platformu. BİLGE-9B destekli etkileşimli asistan, hukuk alanları ve bilgi merkezi." />
    <meta name="application-name" content="KiraBilge" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="KiraBilge" />
    <meta property="og:title" content="KiraBilge — Haklarını bil, bilinçli hareket et." />
    <meta property="og:description" content="Türkiye’de 15 temel hukuk alanında yapay zekâ destekli, kaynak odaklı hukuk bilgi ve bilgilendirme platformu." />
    <meta property="og:locale" content="tr_TR" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="KiraBilge — Haklarını bil, bilinçli hareket et." />
    <meta name="twitter:description" content="Anayasa, ceza, iş, tüketici, kira, aile, miras ve 15 hukuk alanında sade Türkçe hukuki bilgilendirme." />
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
        "description": "Haklarını bil, bilinçli hareket et. Türkiye’de 15 hukuk alanında yapay zekâ destekli hukuk bilgi platformu.",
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

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = (req.url || '/').split('?')[0];
  let decodedPath = reqUrl;
  try {
    decodedPath = decodeURIComponent(reqUrl);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.join(distDir, safePath === '/' ? 'index.html' : safePath);

  if (!candidate.startsWith(distDir)) {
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
  console.log(`KiraBilge web sunucusu http://0.0.0.0:${port} adresinde çalışıyor`);
});
