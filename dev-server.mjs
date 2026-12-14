/**
 * SpeakSmart - Local Development Server
 * Serves static files AND runs netlify/functions/gemini.js at /api/gemini
 * Reads optional .env file locally so local dev matches Netlify production parity.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handler as geminiHandler } from './netlify/functions/gemini.js';
import { handler as ttsHandler } from './netlify/functions/tts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3000', 10);

// Load local .env if present (never commit .env)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Route /api/gemini and /api/tts directly to Netlify handlers
  if (urlPath === '/api/gemini' || urlPath === '/.netlify/functions/gemini') {
    try {
      const body = await readBody(req);
      const result = await geminiHandler({
        httpMethod: req.method,
        headers: req.headers,
        body
      }, {});
      res.writeHead(result.statusCode || 200, result.headers || { 'Content-Type': 'application/json' });
      res.end(result.body || '');
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message || 'Server error' }));
    }
    return;
  }

  if (urlPath === '/api/tts' || urlPath === '/.netlify/functions/tts') {
    try {
      const body = await readBody(req);
      const result = await ttsHandler({
        httpMethod: req.method,
        headers: req.headers,
        body
      }, {});
      res.writeHead(result.statusCode || 200, result.headers || { 'Content-Type': 'application/json' });
      res.end(result.body || '');
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message || 'TTS server error' }));
    }
    return;
  }

  // Serve static files safely inside workspace root
  const safePath = urlPath === '/' ? '/index.html' : urlPath;
  const fullPath = path.normalize(path.join(__dirname, safePath));
  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for client-side routing if not a file extension
      if (!path.extname(safePath)) {
        fs.readFile(path.join(__dirname, 'index.html'), (iErr, content) => {
          if (iErr) {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(content);
        });
        return;
      }
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    fs.readFile(fullPath, (rErr, content) => {
      if (rErr) {
        res.writeHead(500);
        res.end('Error reading file');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
      res.end(content);
    });
  });
});

server.listen(PORT, () => {
  console.log(`SpeakSmart dev server running at http://localhost:${PORT}`);
});
