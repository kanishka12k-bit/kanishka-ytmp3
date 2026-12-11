// YouTube -> MP3 backend. Needs: node 18+, yt-dlp, ffmpeg on PATH.
const express = require('express');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const MAX_SECONDS = Number(process.env.MAX_SECONDS) || 3600;      // max video length
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';          // e.g. https://kanishkawebstudio.pages.dev
const COOKIES_FILE = process.env.YT_COOKIES_FILE || '';            // optional cookies.txt (helps on datacenter IPs)
const EXTRA_ARGS = (process.env.YTDLP_EXTRA_ARGS || '').split(' ').filter(Boolean);
const BITRATES = new Set(['128', '192', '320']);

const app = express();
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.set('Access-Control-Expose-Headers', 'Content-Disposition');
  next();
});

// --- tiny in-memory rate limiter ---
const hits = new Map();
function limit(max, windowMs) {
  return (req, res, next) => {
    const key = req.ip + req.path;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: 'Too many requests. Please wait a few minutes.' });
    arr.push(now); hits.set(key, arr);
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

// --- URL validation: only a single YouTube video, rebuilt into a canonical URL ---
function videoId(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com') {
    const p = u.pathname.split('/').filter(Boolean);
    if (p[0] === 'watch') id = u.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(p[0])) id = p[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function baseArgs() {
  const a = ['--no-playlist', '--no-warnings', '--no-progress', ...EXTRA_ARGS];
  if (COOKIES_FILE && fs.existsSync(COOKIES_FILE)) a.push('--cookies', COOKIES_FILE);
  return a;
}

// --- video info (cached 10 min) ---
const cache = new Map();
function getInfo(id) {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.t < 600e3) return Promise.resolve(hit.v);
  return new Promise((resolve, reject) => {
    const p = spawn('yt-dlp', [...baseArgs(), '-J', '--skip-download', '--', 'https://www.youtube.com/watch?v=' + id]);
    let out = '', err = '';
    const kill = setTimeout(() => p.kill('SIGKILL'), 45e3);
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (err += d));
    p.on('error', () => { clearTimeout(kill); reject(new Error('Server is missing yt-dlp.')); });
    p.on('close', code => {
      clearTimeout(kill);
      if (code !== 0) {
        console.error('yt-dlp info failed:', err.slice(-500));
        if (/Sign in to confirm|not a bot|cookies/i.test(err)) return reject(new Error('YouTube is blocking this server right now. Please try again later.'));
        if (/Private video|unavailable|removed|copyright/i.test(err)) return reject(new Error('This video is unavailable or private.'));
        return reject(new Error('Could not read this video. Check the link and try again.'));
      }
      try {
        const j = JSON.parse(out);
        const v = { id, title: j.title || 'audio', uploader: j.uploader || j.channel || '', duration: j.duration || 0, live: !!j.is_live };
        cache.set(id, { t: Date.now(), v });
        resolve(v);
      } catch { reject(new Error('Could not read this video.')); }
    });
  });
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/info', limit(30, 10 * 60e3), async (req, res) => {
  const id = videoId(String(req.query.url || ''));
  if (!id) return res.status(400).json({ error: 'Please paste a valid YouTube video link.' });
  try {
    const v = await getInfo(id);
    if (v.live) return res.status(400).json({ error: 'Live streams are not supported.' });
    if (v.duration > MAX_SECONDS) return res.status(400).json({ error: `Video is too long (max ${Math.round(MAX_SECONDS / 60)} minutes).` });
    res.json({ id, title: v.title, uploader: v.uploader, duration: v.duration, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/download', limit(10, 10 * 60e3), async (req, res) => {
  const id = videoId(String(req.query.url || ''));
  const br = BITRATES.has(String(req.query.bitrate)) ? String(req.query.bitrate) : '128';
  if (!id) return res.status(400).json({ error: 'Invalid YouTube link.' });
  let v;
  try { v = await getInfo(id); } catch (e) { return res.status(502).json({ error: e.message }); }
  if (v.live || v.duration > MAX_SECONDS) return res.status(400).json({ error: 'This video cannot be converted.' });

  const safe = v.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim().slice(0, 120) || 'audio';
  const ascii = safe.replace(/[^\x20-\x7e]/g, '_');
  res.set({
    'Content-Type': 'audio/mpeg',
    'Content-Disposition': `attachment; filename="${ascii}.mp3"; filename*=UTF-8''${encodeURIComponent(safe)}.mp3`,
    'Cache-Control': 'no-store',
  });

  const yt = spawn('yt-dlp', [...baseArgs(), '-f', 'bestaudio/best', '-o', '-', '--', 'https://www.youtube.com/watch?v=' + id]);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-vn', '-codec:a', 'libmp3lame', '-b:a', br + 'k',
    '-metadata', `title=${safe}`, '-f', 'mp3', 'pipe:1']);

  yt.stdout.pipe(ff.stdin);
  ff.stdout.pipe(res);
  ff.stdin.on('error', () => {});
  yt.stdout.on('error', () => {});
  yt.stderr.on('data', d => console.error('yt-dlp:', String(d).slice(0, 300)));
  ff.stderr.on('data', d => console.error('ffmpeg:', String(d).slice(0, 300)));

  const stop = () => { yt.kill('SIGKILL'); ff.kill('SIGKILL'); };
  res.on('close', stop);
  yt.on('error', () => { stop(); res.destroy(); });
  ff.on('error', () => { stop(); res.destroy(); });
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(PORT, () => console.log('YT→MP3 server on :' + PORT));
