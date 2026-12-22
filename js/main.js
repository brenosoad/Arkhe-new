/* ao recarregar, sempre volta para o hero */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
(function () {
  const top = () => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    scrollTo(0, 0);
  };
  top();
  addEventListener('load', top);
  addEventListener('pageshow', (e) => { if (e.persisted) top(); });
})();

/* ARKHÉ · Turma 2027 — Creative Codex Studio */
(() => {
  /* abertura: libera a rolagem quando a cortina sobe */
  const introEl = document.getElementById('intro');
  if (introEl) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { introEl.remove(); document.documentElement.classList.remove('intro-lock'); }
    else {
      setTimeout(() => document.documentElement.classList.remove('intro-lock'), 2500);
      setTimeout(() => introEl.remove(), 3300);
    }
  }
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* navbar: progresso, link ativo, menu mobile */
  const nav = $('#nav'), bar = $('#navProgress'), toggle = $('#navToggle');
  const links = $$('#navLinks a');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const onScroll = () => {
    const h = document.documentElement;
    nav.classList.toggle('scrolled', scrollY > 24);
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight || 1) * 100) + '%';
    const y = h.scrollTop + innerHeight * 0.35;
    let cur = null;
    sections.forEach(s => { if (s.offsetTop <= y) cur = s; });
    links.forEach(a => a.classList.toggle('on', cur && a.getAttribute('href') === '#' + cur.id));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  links.forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', false); }));

  /* ferramentas: lista e iceberg respondem juntos */
  const rows = $$('#tools .tool'), dots = $$('#bergDots circle');
  const pick = i => {
    rows.forEach((r, n) => r.classList.toggle('on', n === i));
    dots.forEach((d, n) => d.classList.toggle('on', n === i));
  };
  rows.forEach((r, n) => {
    r.addEventListener('click', () => pick(n));
    r.addEventListener('mouseenter', () => pick(n));
    r.addEventListener('focus', () => pick(n));
  });
  pick(0);

  /* faq: um aberto por vez */
  const ds = $$('#faq details');
  ds.forEach(d => d.addEventListener('toggle', () => { if (d.open) ds.forEach(o => { if (o !== d) o.open = false; }); }));

  /* vídeo: toca quando houver data-src no card */
  const card = $('#videoCard'), btn = $('#playBtn');
  btn.addEventListener('click', () => {
    const src = card.dataset.src;
    if (!src) return;
    card.innerHTML = `<iframe src="${src}" title="Apresentação da ARKHÉ" allow="autoplay; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:8px"></iframe>`;
  });
})();

/* revelar ao rolar */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const sel = '.blk .side, .blk .main > *, .tool, .row, .mentor, .receipt, .offer, .faq-item, .statement, .cta-h, .cta-row';
  const els = [...document.querySelectorAll(sel)].filter(e => !e.closest('.hero') && !e.closest('#intro') && !e.closest('.rv'));
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting && !en.target.dataset.vis) { en.target.classList.add('rv-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(e => {
    const sib = e.parentElement ? [...e.parentElement.children].indexOf(e) : 0;
    e.style.setProperty('--rd', Math.min(sib, 6) * 0.07 + 's');
    e.classList.add('rv');
    io.observe(e);
  });
})();

/* gráficos que crescem ao entrar na tela */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const els = [...document.querySelectorAll('.figs, .tools')];
  if (!els.length) return;
  document.documentElement.classList.add('js-anim');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('go'); io.unobserve(en.target); } });
  }, { threshold: 0.3 });
  els.forEach(e => io.observe(e));
})();

/* revelação e gráficos repetem sempre que o bloco entra na tela (também em rolagem rápida) */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rules = [['.rv', 'rv-in'], ['.figs, .tools', 'go']];
  let t = false;
  const run = () => {
    t = false;
    const vh = innerHeight;
    rules.forEach(([sel, cls]) => document.querySelectorAll(sel).forEach(e => {
      const r = e.getBoundingClientRect();
      if (e.dataset.vis) {
        const f = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height;
        if (f >= +e.dataset.vis) e.classList.add(cls); else if (f < 0.15) e.classList.remove(cls);
        return;
      }
      if (r.bottom < 0 || r.top > vh) e.classList.remove(cls);
      else if (r.top < vh * 0.92) e.classList.add(cls);
    }));
    const vc = document.getElementById('videoCard');
    if (vc && vc.parentElement) vc.parentElement.classList.toggle('vin', vc.classList.contains('rv-in'));
    const vs = document.getElementById('video');
    if (vs && vc) vs.classList.toggle('vplay', vc.classList.contains('rv-in'));
  };
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('load', run);
})();

/* faixa em ciclo contínuo, em qualquer largura de tela */
(function () {
  const track = document.querySelector('.marquee-track');
  if (!track) return;
  const half = [...track.children].slice(0, track.children.length / 2);
  const build = () => {
    track.innerHTML = '';
    const add = () => half.forEach(n => track.appendChild(n.cloneNode(true)));
    add();
    let w = track.scrollWidth, copies = 1;
    while (w < innerWidth + 200 && copies < 12) { add(); copies++; w = track.scrollWidth; }
    [...track.children].slice(0).forEach(n => track.appendChild(n.cloneNode(true)));
  };
  build();
  let tm;
  addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(build, 250); });
})();

/* vídeo: brilho e inclinação seguem o mouse */
(function () {
  const v = document.getElementById('videoCard');
  if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  v.addEventListener('pointermove', (e) => {
    const r = v.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    v.style.setProperty('--mx', (x * 100) + '%');
    v.style.setProperty('--my', (y * 100) + '%');
    v.style.setProperty('--ry', ((x - .5) * 7) + 'deg');
    v.style.setProperty('--rx', ((.5 - y) * 5) + 'deg');
  });
  v.addEventListener('pointerleave', () => {
    ['--rx', '--ry'].forEach(k => v.style.setProperty(k, '0deg'));
    v.style.setProperty('--mx', '50%'); v.style.setProperty('--my', '30%');
  });
})();

/* ferramentas: a câmera desce pelo iceberg junto com a rolagem */
(function () {
  const fig = document.querySelector('#ferramentas .berg svg'), list = document.getElementById('tools');
  if (!fig || !list) return;
  const rows = [...list.querySelectorAll('.tool')], dots = [...document.querySelectorAll('#bergDots circle')];
  const W = 400, H = 380, MAX = 520 - H, wide = matchMedia('(min-width: 1100px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, target = 0, raf = 0, manualAt = 0;
  const tag = document.getElementById('bergTag'), tagRect = tag && tag.querySelector('rect'), tagText = tag && tag.querySelector('text');
  const rays = document.getElementById('bergRays'), box = fig.closest('.berg');
  let tagFor = -1;
  const placeTag = i => {
    if (!tag || !dots[i] || tagFor === i) return;
    tagFor = i;
    tagText.textContent = String(i + 1).padStart(2, '0') + '  ' + rows[i].querySelector('b').textContent;
    const w = tagText.getComputedTextLength() + 28, cx = +dots[i].getAttribute('cx'), cy = +dots[i].getAttribute('cy');
    const right = cx + 20 + w <= 392;
    const x = Math.max(8, right ? cx + 20 : cx - 20 - w);
    tagRect.setAttribute('width', w); tagText.setAttribute('x', 14);
    tag.style.transform = `translate(${x}px, ${cy - 14}px)`;
  };
  const apply = () => {
    fig.setAttribute('viewBox', wide.matches ? `0 ${cur.toFixed(1)} ${W} ${H}` : '0 0 400 520');
    if (rays) rays.style.transform = `translateY(${(cur * 0.35).toFixed(1)}px)`;
    if (box) box.style.setProperty('--p', (cur / MAX).toFixed(3));
  };
  const setActive = i => {
    rows.forEach((r, n) => r.classList.toggle('on', n === i));
    dots.forEach((d, n) => d.classList.toggle('on', n === i));
    placeTag(i);
  };
  const tick = () => {
    cur += (target - cur) * (reduce ? 1 : 0.1);
    if (Math.abs(target - cur) < 0.2) cur = target;
    apply();
    raf = cur === target ? 0 : requestAnimationFrame(tick);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const camFor = i => Math.max(0, Math.min(MAX, +dots[i].getAttribute('cy') - H / 2));
  const onScroll = () => {
    if (!wide.matches || Date.now() - manualAt < 1400) return;
    const line = innerHeight * 0.45;
    const cs = rows.map(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; });
    let f = 0;
    if (line >= cs[cs.length - 1]) f = rows.length - 1;
    else if (line > cs[0]) {
      const i = cs.findIndex((c, n) => line < cs[n + 1]);
      f = i + (line - cs[i]) / (cs[i + 1] - cs[i]);
    }
    const i0 = Math.floor(f), i1 = Math.min(rows.length - 1, i0 + 1), t = f - i0;
    target = camFor(i0) + (camFor(i1) - camFor(i0)) * t;
    setActive(Math.round(f));
    go();
  };
  rows.forEach((row, i) => row.addEventListener('click', () => {
    manualAt = Date.now();
    target = camFor(i);
    setActive(i); go();
  }));
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { apply(); onScroll(); });
  apply(); onScroll();
})();
