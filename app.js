'use strict';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* =========================================================
   1. Menu (tautan ke halaman lain; menu tarik-turun di HP)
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
window.matchMedia('(min-width:821px)').addEventListener('change', () => setMenu(false));

// Header sembunyi saat scroll ke bawah, muncul saat scroll ke atas
const topbar = document.querySelector('.topbar');
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  const down = y > lastY + 4, up = y < lastY - 4;
  if (down && y > 140 && !links.classList.contains('open')) topbar.classList.add('is-hidden');
  else if (up || y <= 140) topbar.classList.remove('is-hidden');
  if (down || up) lastY = y;
}, { passive: true });

/* =========================================================
   2. Grafik pemakaian (contoh data, kWh) dengan sumbu dan satuan
   ========================================================= */
const datasets = {
  week: { caption: 'kWh per hari · 7 hari terakhir', avgLabel: 'Rata-rata per hari',
    labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
    long: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
    values: [38, 42, 35, 47, 44, 52, 49] },
  month: { caption: 'Rata-rata kWh per hari · 4 minggu terakhir', avgLabel: 'Rata-rata per hari',
    labels: ['Mg 1', 'Mg 2', 'Mg 3', 'Mg 4'],
    long: ['Minggu ke-1', 'Minggu ke-2', 'Minggu ke-3', 'Minggu ke-4'],
    values: [46, 44, 41, 43] }
};
const chart = document.getElementById('chart');
if (chart) {
const NS = 'http://www.w3.org/2000/svg';
const box = { left: 40, right: 450, top: 22, bottom: 168, max: 60 };
let currentKey = 'week';

function el(name, attrs, text) {
  const node = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text != null) node.textContent = text;
  return node;
}

function renderChart(key, animate) {
  const d = datasets[key];
  currentKey = key;
  // Lebar viewBox = lebar asli di layar, jadi teks sumbu tetap 12px di HP
  const W = Math.max(280, Math.round(chart.getBoundingClientRect().width) || 460);
  box.right = W - 10;
  chart.setAttribute('viewBox', `0 0 ${W} 200`);
  const title = chart.querySelector('title');
  const n = d.values.length;
  const x = i => box.left + 14 + i * ((box.right - box.left - 28) / (n - 1));
  const y = v => box.bottom - (v / box.max) * (box.bottom - box.top);
  const maxV = Math.max(...d.values), maxI = d.values.indexOf(maxV);
  const avg = Math.round(d.values.reduce((a, b) => a + b, 0) / n);

  const grid = el('g', { class: 'grid' }), axis = el('g', { class: 'axis' });
  [0, 20, 40, 60].forEach(t => {
    grid.append(el('line', { x1: box.left, x2: box.right, y1: y(t), y2: y(t) }));
    axis.append(el('text', { x: box.left - 8, y: y(t) + 4, 'text-anchor': 'end' }, t));
  });
  d.labels.forEach((l, i) => axis.append(el('text', { x: x(i), y: box.bottom + 22, 'text-anchor': 'middle' }, l)));

  const pts = d.values.map((v, i) => `${x(i)},${y(v)}`);
  const line = el('polyline', { class: 'line', points: pts.join(' ') });
  const area = el('polygon', { class: 'area', points: `${x(0)},${box.bottom} ${pts.join(' ')} ${x(n - 1)},${box.bottom}` });
  const dots = el('g', {});
  d.values.forEach((v, i) => dots.append(el('circle', { class: i === maxI ? 'dot max' : 'dot', cx: x(i), cy: y(v), r: i === maxI ? 5 : 3.5 })));
  const maxLabel = el('text', { class: 'max-label', x: x(maxI), y: y(maxV) - 12, 'text-anchor': 'middle' }, `${maxV} kWh`);
  const unit = el('text', { class: 'unit', x: box.left - 8, y: 8, 'text-anchor': 'end' }, 'kWh');

  chart.replaceChildren(title, grid, area, line, dots, maxLabel, axis, unit);
  title.textContent = `Contoh grafik pemakaian listrik, ${d.caption}. Tertinggi ${maxV} kWh pada ${d.long[maxI]}, rata-rata ${avg} kWh. Bukan data aktual.`;

  document.getElementById('chart-caption').textContent = d.caption;
  document.getElementById('stat-avg').textContent = avg;
  document.getElementById('stat-max').textContent = maxV;
  document.getElementById('stat-max-day').textContent = d.long[maxI];

  if (animate && window.gsap && !reduceMotion()) {
    const len = line.getTotalLength();
    gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' });
    gsap.from([area, dots, maxLabel], { opacity: 0, duration: .6, delay: .5 });
  }
}
renderChart('week', false);
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => renderChart(currentKey, false), 150); });

document.querySelectorAll('[data-period]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-period]').forEach(b => {
      b.classList.toggle('active', b === button);
      b.setAttribute('aria-pressed', String(b === button));
    });
    renderChart(button.dataset.period, true);
  });
});
}

/* =========================================================
   3. Formulir konsultasi
   Belum tersambung ke mana pun. Untuk mengaktifkan, isi salah satu atribut di <form>:
   - data-whatsapp="62812xxxx"  → membuka WhatsApp dengan pesan terisi otomatis
   - data-endpoint="https://..." → mengirim data (POST JSON) ke layanan formulir
   ========================================================= */
const form = document.getElementById('consult-form');
if (form) {
const status = document.getElementById('form-status');

function setStatus(text, kind) {
  status.textContent = text;
  status.className = 'form-status' + (kind ? ' is-' + kind : '');
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const required = [...form.querySelectorAll('[required]')];
  let firstInvalid = null;
  required.forEach(input => {
    const bad = !input.value.trim();
    input.setAttribute('aria-invalid', String(bad));
    if (bad && !firstInvalid) firstInvalid = input;
  });
  if (firstInvalid) { setStatus('Mohon isi nama dan nomor WhatsApp Anda.', 'error'); firstInvalid.focus(); return; }

  const data = Object.fromEntries(new FormData(form));
  const { whatsapp: waNumber, endpoint } = form.dataset;

  if (waNumber) {
    const text = `Halo EcoRetro, saya ${data.nama}. Saya ingin konsultasi.\n` +
      `Lokasi kos: ${data.lokasi || '-'}\nKamar ber-AC: ${data.kamar_ac || '-'}\nTopik: ${data.kebutuhan}\nNo. WA: ${data.whatsapp}`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    setStatus('WhatsApp dibuka di tab baru. Tinggal tekan kirim.', 'info');
    return;
  }
  if (endpoint) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      setStatus('Terima kasih. Kami akan menghubungi Anda lewat WhatsApp.', 'info');
    } catch {
      setStatus('Maaf, permintaan belum terkirim. Coba lagi beberapa saat lagi.', 'error');
    }
    return;
  }
  setStatus('Formulir ini belum aktif, jadi data Anda tidak dikirim ke mana pun. Saluran konsultasi segera dibuka.', 'info');
});
form.querySelectorAll('[required]').forEach(input =>
  input.addEventListener('input', () => input.removeAttribute('aria-invalid')));
}

/* =========================================================
   4. Si Adem (halaman Cara kerja): pose ikut langkah
   ========================================================= */
const mascotWrap = document.querySelector('.mascot-wrap');
const howSteps = [...document.querySelectorAll('.steps .step')];
let currentPose = -1;
function setPose(i) {
  if (!mascotWrap || i === currentPose) return;
  currentPose = i;
  mascotWrap.dataset.pose = String(i + 1);
  howSteps.forEach((li, n) => li.classList.toggle('is-active', n === i));
  mascotWrap.querySelector('.bubble').innerHTML = ['Halo! Saya Si Adem.<br>Ceritakan kos Anda.', 'Semua AC per kamar<br>saya catat.', 'Sip! Hasilnya kelihatan<br>di dashboard.'][i];
}
setPose(0);

/* =========================================================
   5. Potongan foto (adegan "tiga janji"): [kiri, atas, lebar, tinggi %, kecepatan]
   ========================================================= */
const SLICE_LAYOUTS = {
  a: [[0, 0, 38, 56, .35], [38, 0, 34, 42, 1], [72, 0, 28, 62, .55], [0, 56, 24, 44, 1.25], [24, 42, 48, 58, .15], [72, 62, 28, 38, .9]]
};
function buildSlices(scene) {
  const layout = SLICE_LAYOUTS[scene.dataset.slices];
  const img = scene.querySelector('.st-bg img');
  if (!layout || !img) return [];
  const wrap = document.createElement('div');
  wrap.className = 'slices';
  wrap.setAttribute('aria-hidden', 'true');
  const pieces = layout.map(([l, t, w, h, speed]) => {
    const piece = document.createElement('div');
    piece.className = 'slice';
    piece.dataset.speed = speed;
    piece.style.clipPath = `inset(calc(${t}% + 5px) calc(${100 - l - w}% + 5px) calc(${100 - t - h}% + 5px) calc(${l}% + 5px))`;
    const copy = document.createElement('img');
    copy.src = img.currentSrc || img.src;
    copy.alt = '';
    piece.append(copy);
    wrap.append(piece);
    return piece;
  });
  scene.prepend(wrap);
  scene.classList.add('is-sliced');
  return pieces;
}

/* =========================================================
   6. Animasi GSAP. Semua mati jika pengunjung memilih "kurangi gerak".
   ========================================================= */
function endIntro() {
  root.classList.remove('intro');
  try { sessionStorage.setItem('er-intro', '1'); } catch (e) { /* abaikan */ }
}
const speedOf = el => parseFloat(el.dataset.speed) || 1;

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.st-hero');

    // --- Pembuka: preloader, lalu lapisan cutout masuk satu per satu
    const heroIntro = () => {
      if (!hero) return gsap.from('.page-hero-copy > *', { y: 30, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' });
      return gsap.timeline()
        .from('.st-hero .bg-img', { scale: 1.35, duration: 2, ease: 'power3.out' })
        .from('.cut-stack', { yPercent: 60, opacity: 0, duration: 1.4, ease: 'power3.out' }, .1)
        .from('.cut-shard', { xPercent: 40, yPercent: -20, rotation: 8, opacity: 0, duration: 1.5, ease: 'power3.out' }, .15)
        .from('.cut-pump', { yPercent: 80, opacity: 0, duration: 1.3, ease: 'power3.out' }, .3)
        .from('.st-hero .cut-leaf', { scale: 0, rotation: -90, duration: 1, stagger: .1, ease: 'back.out(1.7)' }, .5)
        .from('h1 .line > span', { yPercent: 110, duration: 1, stagger: .12, ease: 'power4.out' }, .2)
        .from('.hero-in', { y: 24, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' }, .55);
    };
    const pre = document.querySelector('.preloader');
    if (pre && root.classList.contains('intro')) {
      gsap.set(pre, { animation: 'none' });
      Promise.all([
        Promise.race([document.fonts ? document.fonts.ready : null, new Promise(r => setTimeout(r, 900))]),
        new Promise(r => setTimeout(r, 700))
      ]).then(() => gsap.timeline({ onComplete: endIntro })
        .to('.pre-inner', { y: -20, opacity: 0, duration: .35, ease: 'power2.in' })
        .to(pre, { yPercent: -100, duration: .8, ease: 'power4.inOut' })
        .add(heroIntro(), '-=.45'));
    } else {
      endIntro();
      heroIntro();
    }

    // --- Pembuka saat di-scroll: menempel, lapisan bergerak beda kecepatan (parallax kedalaman)
    if (hero) {
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=110%', pin: true, scrub: true } })
        .to('.st-hero .bg-img', { scale: 1.25, yPercent: -4, ease: 'none' }, 0)
        .to('.cut-stack', { yPercent: -70, ease: 'none' }, 0)
        .to('.cut-shard', { yPercent: -45, xPercent: 18, rotation: 6, ease: 'none' }, 0)
        .to('.cut-pump', { yPercent: -120, scale: 1.5, xPercent: -20, ease: 'none' }, 0)
        .to('.lf1', { y: -420, rotation: 120, ease: 'none' }, 0)
        .to('.lf2', { y: -300, rotation: -90, ease: 'none' }, 0)
        .to('.st-copy', { yPercent: -40, opacity: 0, ease: 'none' }, 0)
        .to('.scroll-hint', { opacity: 0, duration: .1 }, 0);
    }

    // --- Jeda: cutout kecil menempel di tengah layar kosong, lalu kata muncul satu per satu
    gsap.utils.toArray('.pause').forEach(pause => {
      const lines = pause.querySelectorAll('.p-line');
      const tl = gsap.timeline({ scrollTrigger: { trigger: pause, start: 'top top', end: '+=' + (90 + lines.length * 35) + '%', pin: true, scrub: .5 } });
      tl
        .fromTo(pause.querySelector('.pause-cut'), { scale: 1.7, rotation: -4, y: 120 }, { scale: 1, rotation: 0, y: 0, duration: 1, ease: 'power2.out' })
        .to({}, { duration: .5 })
        .fromTo(lines, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, stagger: .6, ease: 'power2.out' })
        .to({}, { duration: .6 });
      // gugus potongan: tiap lapis bergeser beda kecepatan (parallax) + mengambang pelan
      const total = tl.duration();
      pause.querySelectorAll('.cl-item').forEach((el, i) => {
        const sp = parseFloat(el.dataset.speed) || 1;
        tl.fromTo(el, { y: sp * 45 }, { y: -sp * 45, ease: 'none', duration: total }, 0);
        gsap.to(el.querySelector('img'), { y: i % 2 ? 8 : -10, rotation: i % 2 ? -1.2 : 1.2, duration: 2.6 + i * .5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });
    });

    // --- Masalah: potongan gedung dan fasad melayang beda kecepatan
    document.querySelectorAll('.st-split').forEach(sec => {
      const range = { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.split-shard', { yPercent: 18, rotation: -4 }, { yPercent: -22, rotation: 3, ease: 'none', scrollTrigger: range });
      gsap.fromTo('.split-stack', { yPercent: 60 }, { yPercent: -60, ease: 'none', scrollTrigger: range });
      gsap.fromTo('.lf3', { y: 120, rotation: 0 }, { y: -260, rotation: 140, ease: 'none', scrollTrigger: range });
      gsap.from('.split-copy > *', { y: 50, opacity: 0, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 60%', once: true } });
    });

    // --- Tiga janji: fasad dipotong-potong, potongan bergeser; kalimat berganti sambil menempel
    document.querySelectorAll('.st-pillars').forEach(sec => {
      const pieces = buildSlices(sec);
      const pillars = sec.querySelectorAll('.pillar');
      sec.classList.add('js-pillars');
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=260%', pin: true, scrub: .6 } });
      pieces.forEach(p => tl.fromTo(p, { y: speedOf(p) * 110 }, { y: -speedOf(p) * 110, ease: "none", duration: 3 }, 0));
      tl.fromTo('.cut-pump2', { yPercent: 40 }, { yPercent: -160, rotation: -6, ease: 'none', duration: 3 }, 0)
        .fromTo('.lf4', { y: 100 }, { y: -500, rotation: 200, ease: 'none', duration: 3 }, 0);
      gsap.set(pillars, { opacity: 0, y: 60 });
      pillars.forEach((p, i) => {
        tl.to(p, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, i * 1 + .05);
        if (i < pillars.length - 1) tl.to(p, { opacity: 0, y: -60, duration: .3, ease: 'power2.in' }, i * 1 + .75);
      });
      tl.from('.pillars-link', { opacity: 0, duration: .3 }, 2.3);
    });

    // --- Penutup: heat pump dan daun melayang
    document.querySelectorAll('.st-end').forEach(sec => {
      const range = { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true };
      sec.querySelectorAll('.cut').forEach(c => gsap.fromTo(c, { y: speedOf(c) * 120 }, { y: -speedOf(c) * 200, rotation: (speedOf(c) - 1) * 30, ease: 'none', scrollTrigger: range }));
      gsap.from('.end-copy > *', { y: 50, opacity: 0, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 60%', once: true } });
    });

    // --- Latar halaman dalam bergeser pelan
    if (document.querySelector('.page-hero')) {
      gsap.to('.page-hero .bg-img', { yPercent: 12, scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    // --- Judul dan isi lain muncul halus sekali
    gsap.utils.toArray('.reveal').forEach(node => gsap.from(node, {
      y: 28, opacity: 0, duration: .9, ease: 'power3.out',
      scrollTrigger: { trigger: node, start: 'top 88%', once: true }
    }));

    if (document.querySelector('.dashboard')) {
      ScrollTrigger.create({
        trigger: '.dashboard', start: 'top 75%', once: true,
        onEnter: () => renderChart(document.querySelector('[data-period].active').dataset.period, true)
      });
    }
  });

  // Cara kerja: menempel di desktop, Si Adem ganti pose per langkah
  if (mascotWrap) {
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      const how = document.querySelector('.how');
      how.classList.add('is-pinned');
      ScrollTrigger.create({
        trigger: '#cara-kerja', start: 'top top', end: '+=140%', pin: true,
        onUpdate: self => setPose(Math.min(2, Math.floor(self.progress * 3)))
      });
      return () => { how.classList.remove('is-pinned'); setPose(0); };
    });
    mm.add('(max-width: 900px), (prefers-reduced-motion: reduce)', () => {
      howSteps.forEach((li, i) => ScrollTrigger.create({
        trigger: li, start: 'top 60%', end: 'bottom 60%',
        onToggle: self => { if (self.isActive) setPose(i); }
      }));
    });
  }

  mm.add('(prefers-reduced-motion: reduce)', () => { endIntro(); });
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
} else {
  endIntro();
}
