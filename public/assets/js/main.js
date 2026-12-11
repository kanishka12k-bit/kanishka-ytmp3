/* ============================================================
   main.js  -  CODE USED ON ALL PAGES
   (home.js, about.js ... only hold page-specific code)

   Contents:
     1. Preloader
     2. Navbar changes after scrolling
     3. Scroll reveal animations
     4. Counter animation
     5. Scroll bar + floating WhatsApp + back-to-top
     6. Technology ticker
     7. 3D tilt cards + mouse glow
     8. Footer year
   ============================================================ */

/* Your WhatsApp number (also used by contact.js) */
const WHATSAPP_NUMBER = '94756270025';

function whatsappLink(message) {
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
}

document.documentElement.classList.add('js');

/* ── 1. Preloader ──
   Stays until the page is fully loaded AND the animation had time to play.
   Runs on requestAnimationFrame and only moves the bar with "transform",
   so the animation stays smooth (no layout work on every tick). */
(function () {
  const preloader = document.getElementById('preloader');
  if (!preloader) { document.body.classList.add('page-ready'); return; }

  let seen = false;
  try { seen = sessionStorage.getItem('kws-loaded') === '1'; } catch (e) {}

  const MIN_TIME = seen ? 2500 : 3700;   // first visit shows the full animation
  const MAX_TIME = 12000;                // safety: never block the page forever
  const bar = preloader.querySelector('.loader-line div');
  const percentText = document.getElementById('loaderPercent');
  const statusText = document.getElementById('loaderText');
  const start = performance.now();
  let loaded = document.readyState === 'complete';
  let done = false;
  let lastPercent = -1;

  window.addEventListener('load', () => { loaded = true; });

  function finish() {
    setTimeout(() => {
      preloader.classList.add('hide');
      document.body.classList.add('page-ready');
      try { sessionStorage.setItem('kws-loaded', '1'); } catch (e) {}
      setTimeout(() => preloader.remove(), 700);
    }, 200);
  }

  function frame(now) {
    const time = now - start;
    const finished = (loaded && time >= MIN_TIME) || time >= MAX_TIME;
    let ratio = Math.min(0.99, time / MIN_TIME);
    ratio = 1 - Math.pow(1 - ratio, 1.6);            // soft ease-out, feels smoother
    const percent = finished ? 100 : Math.round(ratio * 99);

    bar.style.transform = 'scaleX(' + (finished ? 1 : ratio) + ')';
    if (percent !== lastPercent) {                    // touch the text only when it changes
      lastPercent = percent;
      percentText.textContent = percent + '%';
      statusText.textContent =
        percent < 35 ? 'Loading…' :
        percent < 70 ? 'Designing…' :
        percent < 100 ? 'Almost ready…' : 'Welcome 👋';
    }

    if (finished) { if (!done) { done = true; finish(); } return; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ── Shared helper: run a function at most once per frame while scrolling ── */
const scrollTasks = [];
let scrollQueued = false;
function onScrollFrame(fn) {
  scrollTasks.push(fn);
  fn();
}
window.addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => {
    scrollQueued = false;
    scrollTasks.forEach(fn => fn());
  });
}, { passive: true });

/* ── 2. Navbar changes after scrolling ── */
const mainNav = document.getElementById('mainNav');
let navScrolled = null;
onScrollFrame(() => {
  const now = window.scrollY > 60;
  if (now !== navScrolled) { navScrolled = now; mainNav.classList.toggle('scrolled', now); }
});

/* close the side menu if the screen becomes desktop size */
window.matchMedia('(min-width: 1200px)').addEventListener('change', e => {
  const side = document.getElementById('sideNav');
  if (e.matches && window.bootstrap && side.classList.contains('show')) {
    bootstrap.Offcanvas.getOrCreateInstance(side).hide();
  }
});

/* ── 3. Scroll reveal animations ── */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    el.classList.add('visible');
    revealObserver.unobserve(el);
    // remove the helper classes afterwards so hover effects work normally
    setTimeout(() => el.classList.remove('reveal', 'reveal-left', 'reveal-right', 'delay-100', 'delay-200', 'delay-300'), 1300);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-zoom').forEach(el => revealObserver.observe(el));

/* ── 4. Counter animation ── */
const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = Number(el.dataset.target);
    const start = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - start) / 1600);
      el.textContent = Math.round(target * progress);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    counterObserver.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll('.count-up').forEach(el => counterObserver.observe(el));

/* ── 5. Scroll bar + floating buttons (made here so HTML is not repeated) ── */
document.body.insertAdjacentHTML('beforeend',
  '<div id="scrollBar"></div>' +
  '<a class="float-whatsapp" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><i class="bi bi-whatsapp"></i></a>' +
  '<button type="button" class="back-top" aria-label="Back to top"><i class="bi bi-arrow-up"></i></button>');

document.querySelector('.float-whatsapp').href = whatsappLink('👋 Hello! Kanishka Web Studio... 💻');
const scrollBar = document.getElementById('scrollBar');
const backTop = document.querySelector('.back-top');
backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

let pageHeight = 0;
function measurePage() { pageHeight = document.documentElement.scrollHeight - window.innerHeight; }
measurePage();
window.addEventListener('load', measurePage);
window.addEventListener('resize', measurePage);
let backTopShown = null;
onScrollFrame(() => {
  scrollBar.style.transform = 'scaleX(' + (pageHeight > 0 ? Math.min(1, window.scrollY / pageHeight) : 0) + ')';
  const show = window.scrollY > 500;
  if (show !== backTopShown) { backTopShown = show; backTop.classList.toggle('show', show); }
});

/* ── 6. Technology ticker: copy the items once so it loops forever ── */
document.querySelectorAll('.marquee-track').forEach(track => {
  track.innerHTML += track.innerHTML;
});

/* ── 6b. Pause endless animations while they are off screen (saves CPU/GPU) ── */
if ('IntersectionObserver' in window) {
  const loopObserver = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('is-offscreen', !e.isIntersecting));
  }, { rootMargin: '80px' });
  document.querySelectorAll('.marquee-track, .photo-box, .cta-box, .float-chip, .code-window, .page-hero, .hero-bg, .float-whatsapp')
    .forEach(el => loopObserver.observe(el));
}

/* ── 7. 3D tilt cards + mouse glow (only with a real mouse) ── */
const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hasMouse && !calm) {
  document.querySelectorAll('.tilt').forEach(card => {
    let frameId = 0, tx = 0, ty = 0;
    function paint() {
      frameId = 0;
      card.style.transform = `perspective(800px) rotateX(${-ty * 8}deg) rotateY(${tx * 8}deg) translateY(-6px)`;
    }
    card.addEventListener('mousemove', e => {
      const box = card.getBoundingClientRect();
      tx = (e.clientX - box.left) / box.width - 0.5;
      ty = (e.clientY - box.top) / box.height - 0.5;
      if (!frameId) frameId = requestAnimationFrame(paint);
    }, { passive: true });
    card.addEventListener('mouseleave', () => {
      if (frameId) { cancelAnimationFrame(frameId); frameId = 0; }
      card.style.transform = '';
    });
  });

  /* 3 soft balls follow the mouse with different delays.
     When the mouse stops, they slowly float around the pointer. */
  const balls = [
    { size: 11, ease: 0.20, orbit: 18, speed: 0.0005, phase: 0 },
    { size: 8,  ease: 0.12, orbit: 28, speed: -0.00036, phase: 2.1 },
    { size: 5,  ease: 0.075, orbit: 38, speed: 0.00028, phase: 4.2 }
  ].map((cfg, i) => {
    const el = document.createElement('div');
    el.className = 'cursor-ball b' + (i + 1);
    el.style.width = el.style.height = cfg.size + 'px';
    el.style.margin = (-cfg.size / 2) + 'px 0 0 ' + (-cfg.size / 2) + 'px';
    document.body.appendChild(el);
    return Object.assign(cfg, { el, x: -100, y: -100 });
  });

  let mx = -100, my = -100, ax = -100, ay = -100, lastMove = 0, idle = 0, shown = false;

  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY; lastMove = performance.now();
    if (!shown) {                                   // first move: appear right at the pointer
      shown = true;
      ax = mx; ay = my;
      balls.forEach(b => { b.x = mx; b.y = my; b.el.classList.add('on'); });
    }
    const hit = e.target.closest('a, button, .project-card, label, input, textarea, select, [role="button"]');
    document.body.classList.toggle('cursor-link', !!hit);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => balls.forEach(b => b.el.classList.remove('on')));
  document.documentElement.addEventListener('mouseenter', () => { if (shown) balls.forEach(b => b.el.classList.add('on')); });

  function animateBalls(now) {
    if (!document.hidden && shown) {
      const still = now - lastMove > 250;
      idle += ((still ? 1 : 0) - idle) * 0.05;       // 0 = moving, 1 = floating around the pointer
      ax = mx; ay = my;                              // always stay with the pointer, also on buttons
      balls.forEach(b => {
        const a = now * b.speed * 6 + b.phase;
        const tx = ax + Math.cos(a) * b.orbit * idle;
        const ty = ay + Math.sin(a) * b.orbit * idle;
        b.x += (tx - b.x) * b.ease;
        b.y += (ty - b.y) * b.ease;
        b.el.style.transform = 'translate3d(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0)';
      });
    }
    requestAnimationFrame(animateBalls);
  }
  requestAnimationFrame(animateBalls);
}

/* ── 8. Footer year ── */
document.querySelectorAll('.year').forEach(el => { el.textContent = new Date().getFullYear(); });
