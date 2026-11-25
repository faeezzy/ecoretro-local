'use strict';

// Basic interactions work independently of the animation libraries.
const menu = document.querySelector('.menu');
const links = document.querySelector('.links');
function closeMenu() {
  links.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    closeMenu(); menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('nav')) closeMenu();
});
window.matchMedia('(min-width:621px)').addEventListener('change', closeMenu);

let drawChart = () => {};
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
    document.getElementById('curve').setAttribute('d', paths[period]);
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
    drawChart();
  });
});

const modal = document.getElementById('contact-dialog');
document.getElementById('consult').addEventListener('click', () => {
  modal.showModal(); document.body.classList.add('modal-open');
});
['close-dialog','dialog-done'].forEach(id => {
  document.getElementById(id).addEventListener('click', () => modal.close());
});
modal.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
  document.getElementById('consult').focus();
});
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const b = modal.getBoundingClientRect();
  if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) modal.close();
});

// Local copies: no CDN or network request needed at runtime.
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();

  // Active nav link
  links.querySelectorAll('a').forEach(a => {
    const section = document.querySelector(a.getAttribute('href'));
    if (!section) return;
    ScrollTrigger.create({trigger:section, start:'top 55%', end:'bottom 55%',
      onToggle:self => a.classList.toggle('active', self.isActive)});
  });

  media.add('(prefers-reduced-motion: no-preference)', () => {
    // One orchestrated moment: the headline rises line by line, the rest follows.
    gsap.timeline({defaults:{ease:'power3.out'}})
      .from('h1 .line>span', {yPercent:110, duration:.9, stagger:.1})
      .from('.hero .eyebrow, .hero .intro, .hero .actions, .hero-note', {y:14, opacity:0, duration:.6, stagger:.07}, '-=.6')
      .from('.scene', {opacity:0, duration:1}, 0.2);

    // Everything else: a short, quiet fade once.
    gsap.set('.reveal', {y:16, opacity:0});
    ScrollTrigger.batch('.reveal', {start:'top 92%', once:true, onEnter:batch =>
      gsap.to(batch, {y:0, opacity:1, duration:.6, stagger:.08, ease:'power2.out', overwrite:true})});

    // Chart draws once, and again when the tab changes (this is a response to a click).
    drawChart = () => {
      gsap.fromTo('#curve', {strokeDashoffset:1}, {strokeDashoffset:0, duration:1, ease:'power2.inOut', overwrite:true});
      gsap.fromTo('#area', {opacity:0}, {opacity:1, duration:.8, delay:.3, overwrite:true});
    };
    gsap.set('#curve', {strokeDashoffset:1}); gsap.set('#area', {opacity:0});
    ScrollTrigger.create({trigger:'.dashboard', start:'top 80%', once:true, onEnter:() => drawChart()});
    return () => { drawChart = () => {}; gsap.set('#curve', {strokeDashoffset:0}); gsap.set('#area', {opacity:1}); };
  });

  // Parallax: only the hero illustration and the two showcase cards, desktop only.
  media.add('(min-width:851px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to('.scene-parallax', {y:50, ease:'none',
      scrollTrigger:{trigger:'.hero', start:'top top', end:'bottom top', scrub:true}});
    gsap.fromTo('.dashboard-shell', {y:24}, {y:-16, ease:'none',
      scrollTrigger:{trigger:'.monitor', start:'top bottom', end:'bottom top', scrub:true}});
    gsap.fromTo('.property-tag', {y:20, rotation:7}, {y:-14, rotation:3, ease:'none',
      scrollTrigger:{trigger:'.fit', start:'top bottom', end:'bottom top', scrub:true}});
  });

  window.addEventListener('load', () => ScrollTrigger.refresh(), {once:true});
  document.querySelectorAll('details').forEach(el => el.addEventListener('toggle', () => ScrollTrigger.refresh()));
}
