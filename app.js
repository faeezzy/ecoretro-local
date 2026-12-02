'use strict';

/* =========================================================
   1. Interaksi dasar (jalan walau GSAP gagal dimuat)
   ========================================================= */
const menu = document.querySelector('.menu');
const links = document.getElementById('navlinks');
const menuIcon = menu.querySelector('use');

function setMenu(open) {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  menuIcon.setAttribute('href', open ? '#i-close' : '#i-menu');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menu.focus(); }
});
document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });
window.matchMedia('(min-width:761px)').addEventListener('change', () => setMenu(false));

// Tandai menu & dock sesuai bagian yang sedang dilihat
const navTargets = [...document.querySelectorAll('.links a, .dock-btn')];
const sections = ['home', 'solusi', 'monitoring', 'cara-kerja', 'faq', 'konsultasi']
  .map(id => document.getElementById(id)).filter(Boolean);
const dockFor = { home: 'home', statement: 'home', solusi: 'solusi', monitoring: 'monitoring', 'cara-kerja': 'monitoring', faq: 'konsultasi', konsultasi: 'konsultasi' };
const spy = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const id = entry.target.id;
    navTargets.forEach(a => {
      const target = a.getAttribute('href').slice(1);
      const on = a.classList.contains('dock-btn') ? target === dockFor[id] : target === id;
      a.classList.toggle(a.classList.contains('dock-btn') ? 'is-active' : 'active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(s => spy.observe(s));

// Tab grafik
const paths = {
  week: 'M0 100 Q35 110 65 65 T135 75 T210 45 T285 80 T360 60 T440 82',
  month: 'M0 85 Q35 60 65 80 T135 40 T210 70 T285 48 T360 76 T440 55'
};
document.querySelectorAll('[data-period]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-period]').forEach(b => {
      b.classList.toggle('active', b === button);
      b.setAttribute('aria-pressed', String(b === button));
    });
    const period = button.dataset.period;
    const curve = document.getElementById('curve');
    curve.setAttribute('d', paths[period]);
    document.getElementById('area').setAttribute('d', paths[period] + ' L440 150H0Z');
    document.getElementById('chart-caption').textContent = period === 'week'
      ? 'Contoh pola konsumsi · 7 hari' : 'Contoh pola konsumsi · 4 minggu';
    document.getElementById('chart-title').textContent = period === 'week'
      ? 'Grafik ilustratif pola konsumsi selama tujuh hari; bukan data aktual.'
      : 'Grafik ilustratif pola konsumsi selama empat minggu; bukan data aktual.';
    const labels = period === 'week' ? ['Sen','Sel','Rab','Kam','Jum','Sab','Min']
      : ['Minggu 1','Minggu 2','Minggu 3','Minggu 4'];
    document.getElementById('chart-labels').replaceChildren(...labels.map(label => {
      const span = document.createElement('span'); span.textContent = label; return span;
    }));
    if (window.gsap && !reduceMotion()) {
      const len = curve.getTotalLength();
      gsap.fromTo(curve, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut' });
      gsap.fromTo('#area', { opacity: 0 }, { opacity: 1, duration: .8, delay: .3 });
    }
  });
});

// Dialog konsultasi
const modal = document.getElementById('contact-dialog');
const consult = document.getElementById('consult');
consult.addEventListener('click', () => { modal.showModal(); document.body.classList.add('modal-open'); });
['close-dialog', 'dialog-done'].forEach(id => document.getElementById(id).addEventListener('click', () => modal.close()));
modal.addEventListener('close', () => { document.body.classList.remove('modal-open'); consult.focus(); });
modal.addEventListener('click', e => {
  if (e.target !== modal) return;
  const b = modal.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
});

function reduceMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* =========================================================
   2. Pecah teks jadi kata (pengganti SplitText, tanpa plugin)
   ========================================================= */
function splitWords(el, wrapClass, mask) {
  const walk = node => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const outer = document.createElement('span');
          outer.className = wrapClass;
          if (mask) { const inner = document.createElement('span'); inner.textContent = part; outer.append(inner); }
          else outer.textContent = part;
          frag.append(outer);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
    });
  };
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  walk(el);
  [...el.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
}

/* =========================================================
   3. Animasi GSAP + ScrollTrigger (file lokal, tanpa CDN)
   ========================================================= */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const h1 = document.querySelector('.hero h1');
    const statement = document.querySelector('.reveal-text');
    const h1HTML = h1.innerHTML, stHTML = statement.innerHTML;
    splitWords(h1, 'w', true);
    splitWords(statement, 'rw', false);

    // --- Intro hero ---
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro
      .from('.hero h1 .w > span', { yPercent: 115, rotate: 4, duration: 1.3, stagger: .07 })
      .from('.hero-in', { y: 24, opacity: 0, duration: 1, stagger: .08 }, '-=1')
      .fromTo('.hero-card', { clipPath: 'inset(14% 10% 14% 10% round 32px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 32px)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.1)
      .from('.scene .layer', { y: 60, opacity: 0, duration: 1.4, stagger: .1 }, 0.4)
      .from('.badge-float, .hero-card-foot', { y: 20, opacity: 0, duration: .9, stagger: .1 }, 1)
      .from('.scene-panel', { y: 30, opacity: 0, duration: 1.1 }, 1.1)
      .from('.sp-row', { x: -16, opacity: 0, duration: .8, stagger: .12 }, 1.3);

    // Badge melayang pelan
    gsap.to('.b1', { y: -8, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.b2', { y: 8, duration: 3.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.sun', { scale: 1.06, duration: 4, repeat: -1, yoyo: true, ease: 'sine.inOut' });

    // --- Parallax berlapis (ilusi kedalaman) saat scroll ---
    gsap.utils.toArray('.scene .layer').forEach(layer => {
      const depth = parseFloat(layer.dataset.depth || 0);
      gsap.to(layer, {
        yPercent: -depth * 14, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });
    gsap.to('.hero-copy', {
      y: -60, opacity: .2, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    // --- "Genjutsu": kalimat tersembunyi muncul kata demi kata ---
    gsap.fromTo('.reveal-text .rw', { opacity: .12 }, {
      opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: '.statement', start: 'top 75%', end: 'bottom 55%', scrub: true }
    });

    // --- Reveal umum ---
    ScrollTrigger.batch('.reveal', {
      start: 'top 88%', once: true,
      onEnter: els => gsap.from(els, { y: 48, opacity: 0, duration: 1.1, stagger: .12, ease: 'expo.out' })
    });

    // Grafik tergambar saat terlihat
    const curve = document.getElementById('curve');
    const len = curve.getTotalLength();
    gsap.fromTo(curve, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut',
      scrollTrigger: { trigger: '.dashboard', start: 'top 75%', once: true }
    });

    // Kartu statistik: meter terisi & angka menghitung naik
    gsap.from('.meter i', { scaleX: 0, duration: 1.4, stagger: .12, ease: 'expo.out',
      scrollTrigger: { trigger: '.stats', start: 'top 85%', once: true } });
    document.querySelectorAll('.stat b[data-count]').forEach(el => {
      const end = Number(el.dataset.count), o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); },
        scrollTrigger: { trigger: '.stats', start: 'top 85%', once: true } });
    });

    return () => { h1.innerHTML = h1HTML; statement.innerHTML = stHTML; h1.removeAttribute('aria-label'); statement.removeAttribute('aria-label'); };
  });

  // Desktop: parallax tambahan + garis proses horizontal
  mm.add('(min-width:761px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.dashboard', { y: 60 }, { y: -40, ease: 'none',
      scrollTrigger: { trigger: '.monitor', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.float-pill', { y: 80 }, { y: -80, ease: 'none',
      scrollTrigger: { trigger: '.monitor', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.profile', { y: 70, rotate: 7 }, { y: -50, rotate: -2, ease: 'none',
      scrollTrigger: { trigger: '.fit', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.steps-line i', { scaleX: 0 }, { scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: true } });
    gsap.from('.contact-card', { scale: .92, borderRadius: 64, ease: 'none',
      scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 40%', scrub: true } });
  });

  // Mobile: garis proses vertikal
  mm.add('(max-width:760px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.steps-line i', { scaleY: 0 }, { scaleY: 1, scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 60%', scrub: true } });
  });

  // Mouse: lapisan ilustrasi bergeser beda kecepatan (ilusi 3D)
  mm.add('(pointer:fine) and (prefers-reduced-motion: no-preference)', () => {
    const card = document.querySelector('.hero-card');
    const movers = gsap.utils.toArray('.scene .layer').map(layer => ({
      depth: parseFloat(layer.dataset.depth || 0),
      x: gsap.quickTo(layer, 'x', { duration: .9, ease: 'power3.out' })
    }));
    const onMove = e => {
      const r = card.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5;
      movers.forEach(m => m.x(-dx * 28 * m.depth));
    };
    const reset = () => movers.forEach(m => m.x(0));
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerleave', reset);
    return () => { card.removeEventListener('pointermove', onMove); card.removeEventListener('pointerleave', reset); };
  });

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  document.querySelectorAll('details').forEach(el => el.addEventListener('toggle', () => ScrollTrigger.refresh()));
}
