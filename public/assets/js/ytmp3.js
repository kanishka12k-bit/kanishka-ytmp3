/* Hero dots + YouTube -> MP3 converter. Set window.YT_API_BASE only if the backend is on another domain. */
(function () {
  const c = document.getElementById('particles'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const g = c.getContext('2d'); let w, h, dots = [];
  function size() { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight;
    dots = Array.from({ length: Math.min(60, Math.round(w / 22)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2 + .6, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 })); }
  size(); addEventListener('resize', size);
  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(c);
  (function loop() {
    if (vis) {
      g.clearRect(0, 0, w, h);
      for (const d of dots) { d.x = (d.x + d.vx + w) % w; d.y = (d.y + d.vy + h) % h; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 6.283); g.fillStyle = 'rgba(95,220,245,.75)'; g.fill(); }
      for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
        const dx = dots[i].x - dots[j].x, dy = dots[i].y - dots[j].y, d = dx * dx + dy * dy;
        if (d < 12000) { g.strokeStyle = 'rgba(59,130,246,' + (.28 * (1 - d / 12000)) + ')'; g.beginPath(); g.moveTo(dots[i].x, dots[i].y); g.lineTo(dots[j].x, dots[j].y); g.stroke(); }
      }
    }
    requestAnimationFrame(loop);
  })();
})();

const API_BASE = window.YT_API_BASE || '';
const $ = id => document.getElementById(id);
const form = $('f'), urlIn = $('url'), go = $('go'), msg = $('msg'), res = $('res'), dl = $('dl');
const setMsg = (t, err) => { msg.textContent = t || ''; msg.className = 'yt-msg' + (err ? ' err' : ''); };
const fmt = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const isYT = u => /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com|youtu\.be)\//i.test(u.trim());
const quality = () => document.querySelector('input[name=br]:checked').value;

async function convert() {
  res.classList.remove('show'); setMsg('');
  let u = urlIn.value.trim();
  if (!isYT(u)) { setMsg('Please paste a valid YouTube link.', true); return; }
  if (!/^https?:/i.test(u)) u = 'https://' + u;
  if (location.protocol === 'file:' && !API_BASE) { setMsg('This page was opened as a file. Start the server (start.bat) and open http://localhost:3000 instead.', true); return; }
  go.disabled = true; go.classList.add('is-loading'); $('goTxt').textContent = 'Checking…';
  try {
    const r = await fetch(API_BASE + '/api/info?url=' + encodeURIComponent(u));
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
    $('thumb').src = d.thumbnail; $('title').textContent = d.title;
    $('meta').textContent = (d.uploader ? d.uploader + ' · ' : '') + fmt(d.duration) + ' · MP3 ' + quality() + ' kbps';
    dl.href = API_BASE + '/api/download?url=' + encodeURIComponent(u) + '&bitrate=' + quality();
    res.classList.add('show');
  } catch (err) {
    setMsg(err.message === 'Failed to fetch' ? 'Cannot reach the converter server. Is it running?' : err.message, true);
  } finally { go.disabled = false; go.classList.remove('is-loading'); $('goTxt').textContent = 'Convert'; }
}
form.addEventListener('submit', e => { e.preventDefault(); convert(); });
document.querySelectorAll('input[name=br]').forEach(r => r.addEventListener('change', () => { if (res.classList.contains('show')) convert(); }));
dl.addEventListener('click', () => { setMsg('Preparing your MP3… the download starts in a few seconds.'); setTimeout(() => setMsg(''), 15000); });

/* Top scroll bar: measure the page live so it reaches the full width at the very bottom */
(function () {
  const bar = document.getElementById('scrollBar'); if (!bar) return;
  let t = false;
  function upd() {
    t = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const r = max > 0 ? Math.min(1, scrollY / max) : 0;
    bar.style.transform = 'scaleX(' + (max - scrollY <= 3 && max > 0 ? 1 : r) + ')';
  }
  const req = () => { if (!t) { t = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  document.addEventListener('transitionend', req); document.addEventListener('animationend', req);
  upd();
})();
