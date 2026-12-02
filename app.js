'use strict';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   1. Menu (satu navigasi: tautan biasa di desktop, menu tarik-turun di mobile)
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

// Tandai menu sesuai bagian yang sedang dilihat (pemetaan 1:1 dengan id section)
const navLinks = [...links.querySelectorAll('a:not(.btn)')];
const spy = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(a => {
      const on = a.getAttribute('href') === '#' + entry.target.id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id], #layanan').forEach(s => spy.observe(s));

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

/* =========================================================
   3. Formulir konsultasi
   Belum tersambung ke mana pun. Untuk mengaktifkan, isi salah satu atribut di <form>:
   - data-whatsapp="62812xxxx"  → membuka WhatsApp dengan pesan terisi otomatis
   - data-endpoint="https://..." → mengirim data (POST JSON) ke layanan formulir
   ========================================================= */
const form = document.getElementById('consult-form');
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

/* =========================================================
   4. Header: sembunyi saat scroll ke bawah, muncul saat scroll ke atas
   ========================================================= */
const topbar = document.querySelector('.topbar');
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
  if (goingDown && y > 140 && !links.classList.contains('open')) topbar.classList.add('is-hidden');
  else if (goingUp || y <= 140) topbar.classList.remove('is-hidden');
  if (goingDown || goingUp) lastY = y;
}, { passive: true });

/* =========================================================
   5. Si Adem: pose ikut langkah yang sedang dibaca
   ========================================================= */
const mascotWrap = document.querySelector('.mascot-wrap');
const bubble = mascotWrap.querySelector('.bubble');
const howSteps = [...document.querySelectorAll('.steps .step')];
const bubbles = ['Halo! Saya Si Adem.<br>Ceritakan kos Anda.', 'Semua AC per kamar<br>saya catat.', 'Sip! Hasilnya kelihatan<br>di dashboard.'];
let currentPose = 0;
function setPose(i) {
  if (i === currentPose) return;
  currentPose = i;
  mascotWrap.dataset.pose = String(i + 1);
  howSteps.forEach((li, n) => li.classList.toggle('is-active', n === i));
  bubble.innerHTML = bubbles[i];
}
setPose(0);

/* =========================================================
   6. Animasi (GSAP lokal). Preloader, adegan foto penuh dengan lapisan cutout
   (parallax), jeda yang memunculkan kata-kata, cara kerja yang menempel.
   Jika pengunjung memilih "kurangi gerak", semuanya tampil diam.
   ========================================================= */
const root = document.documentElement;
function endIntro() {
  root.classList.remove('intro');
  try { sessionStorage.setItem('er-intro', '1'); } catch (e) { /* abaikan */ }
}

/* =========================================================
   Potongan foto: [kiri, atas, lebar, tinggi (dalam %), kecepatan parallax]
   ========================================================= */
const SLICE_LAYOUTS = {
  a: [[0, 0, 38, 56, .35], [38, 0, 34, 42, 1], [72, 0, 28, 62, .55], [0, 56, 24, 44, 1.25], [24, 42, 48, 58, .15], [72, 62, 28, 38, .9]],
  b: [[0, 0, 56, 48, .6], [56, 0, 44, 32, .2], [56, 32, 44, 68, 1.1], [0, 48, 30, 52, .3], [30, 48, 26, 52, 1.35]],
  c: [[0, 0, 30, 100, .9], [30, 0, 40, 58, .2], [30, 58, 40, 42, 1.2], [70, 0, 30, 46, .5], [70, 46, 30, 54, .1]]
};
function buildSlices(scene) {
  const layout = SLICE_LAYOUTS[scene.dataset.slices];
  const img = scene.querySelector('.scene-bg img');
  if (!layout || !img) return [];
  const wrap = document.createElement('div');
  wrap.className = 'slices';
  wrap.setAttribute('aria-hidden', 'true');
  const gap = 5; // px, setengah celah antar potongan
  const pieces = layout.map(([l, t, w, h, speed]) => {
    const piece = document.createElement('div');
    piece.className = 'slice';
    piece.dataset.speed = speed;
    piece.style.clipPath = `inset(calc(${t}% + ${gap}px) calc(${100 - l - w}% + ${gap}px) calc(${100 - t - h}% + ${gap}px) calc(${l}% + ${gap}px))`;
    const copy = document.createElement('img');
    copy.src = img.currentSrc || img.src;
    copy.alt = '';
    copy.decoding = 'async';
    piece.append(copy);
    wrap.append(piece);
    return piece;
  });
  scene.prepend(wrap);
  scene.classList.add('is-sliced');
  return pieces;
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // --- Preloader lalu intro hero
    const heroIntro = () => {
      const tl = gsap.timeline();
      tl.from('.scene-hero .cut', { opacity: 0, scale: .6, duration: .9, stagger: .07, ease: 'back.out(1.6)' })
        .from('h1 .line > span', { yPercent: 110, duration: 1, stagger: .12, ease: 'power4.out' }, .1)
        .from('.hero-in', { y: 24, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' }, .4);
      return tl;
    };
    const pre = document.querySelector('.preloader');
    if (root.classList.contains('intro')) {
      gsap.set(pre, { animation: 'none' });
      const wait = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 900))]);
      Promise.all([wait, new Promise(r => setTimeout(r, 700))]).then(() => {
        gsap.timeline({ onComplete: endIntro })
          .to('.pre-inner', { y: -20, opacity: 0, duration: .35, ease: 'power2.in' })
          .to(pre, { yPercent: -100, duration: .8, ease: 'power4.inOut' })
          .add(heroIntro(), '-=.45');
      });
    } else {
      heroIntro();
    }

    // --- Parallax: foto dipotong-potong, tiap potongan bergerak beda kecepatan.
    //     Cutout hiasan (daun, Si Adem) ikut bergerak di lapisan atasnya.
    gsap.utils.toArray('.scene').forEach(scene => {
      const isHero = scene.classList.contains('scene-hero');
      const range = { trigger: scene, start: isHero ? 'top top' : 'top bottom', end: 'bottom top', scrub: true };
      const pieces = buildSlices(scene);
      pieces.forEach(piece => {
        const speed = parseFloat(piece.dataset.speed);
        gsap.fromTo(piece, { y: isHero ? 0 : speed * 90 }, { y: -speed * 160, ease: 'none', scrollTrigger: range });
        if (isHero) gsap.from(piece, { opacity: 0, scale: 1.06, duration: 1.2, delay: .1 + speed * .2, ease: 'power3.out' });
      });
      scene.querySelectorAll('.cut').forEach(cut => {
        const speed = parseFloat(cut.dataset.speed) || 1;
        gsap.fromTo(cut, { y: isHero ? 0 : speed * 120 }, { y: -speed * 220, rotation: (speed - 1) * 14, ease: 'none', scrollTrigger: range });
      });
      if (isHero) {
        gsap.to('.scene-copy', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom 30%', scrub: true } });
      } else {
        gsap.from(scene.querySelector('.scene-card'), { y: 120, opacity: 0, ease: 'none', scrollTrigger: { trigger: scene, start: 'top 85%', end: 'top 15%', scrub: true } });
      }
    });

    // --- Jeda: cutout kecil menempel di layar, ruang kosong, lalu kata-kata muncul satu per satu
    gsap.utils.toArray('.pause').forEach(pause => {
      const lines = pause.querySelectorAll('.p-line');
      const tl = gsap.timeline({ scrollTrigger: { trigger: pause, start: 'top top', end: '+=' + (90 + lines.length * 35) + '%', pin: true, scrub: .5 } });
      tl.fromTo(pause.querySelector('.pause-cut'), { scale: 1.8, rotation: -8 }, { scale: 1, rotation: 0, duration: 1, ease: 'power2.out' })
        .to({}, { duration: .5 }) // ruang kosong sebentar
        .fromTo(lines, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, stagger: .6, ease: 'power2.out' })
        .to({}, { duration: .6 });
    });

    // --- Foto "Untuk siapa" melebar dari kartu jadi selebar layar
    gsap.fromTo('.wide-media .media-clip', { clipPath: 'inset(6% 8% 6% 8% round 40px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: '.wide-media', start: 'top 90%', end: 'top 10%', scrub: .6 }
    });

    // --- Judul besar lain muncul halus sekali
    gsap.utils.toArray('.reveal').forEach(node => gsap.from(node, {
      y: 28, opacity: 0, duration: .9, ease: 'power3.out',
      scrollTrigger: { trigger: node, start: 'top 88%', once: true }
    }));

    ScrollTrigger.create({
      trigger: '.dashboard', start: 'top 75%', once: true,
      onEnter: () => renderChart(document.querySelector('[data-period].active').dataset.period, true)
    });
  });

  // --- Cara kerja menempel di desktop; Si Adem berganti pose tiap langkah
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const how = document.querySelector('.how');
    how.classList.add('is-pinned');
    ScrollTrigger.create({
      trigger: '#cara-kerja', start: 'top top', end: '+=140%', pin: true,
      onUpdate: self => setPose(Math.min(2, Math.floor(self.progress * 3)))
    });
    return () => { how.classList.remove('is-pinned'); setPose(0); };
  });

  // Di HP: pose berganti saat langkah melewati tengah layar
  mm.add('(max-width: 900px), (prefers-reduced-motion: reduce)', () => {
    howSteps.forEach((li, i) => ScrollTrigger.create({
      trigger: li, start: 'top 60%', end: 'bottom 60%',
      onToggle: self => { if (self.isActive) setPose(i); }
    }));
  });

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
} else {
  endIntro();
}
