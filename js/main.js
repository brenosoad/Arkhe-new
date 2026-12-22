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

/* ferramentas: números no iceberg ligados por linhas; cada número abre o card da ferramenta */
(function () {
  const list = document.getElementById('tools'), box = document.querySelector('#ferramentas .berg'), card = document.getElementById('tcard');
  if (!list || !box || !card) return;
  const rows = [...list.querySelectorAll('.tool')], dots = [...document.querySelectorAll('#bergDots circle')];
  const art = box.querySelector('.berg-art'), svg = art.querySelector('svg'), ns = 'http://www.w3.org/2000/svg';
  const pts = dots.map(d => [+d.getAttribute('cx'), +d.getAttribute('cy')]);
  const g = document.createElementNS(ns, 'g'); g.setAttribute('id', 'bergLines');
  const segs = pts.slice(1).map((p, i) => {
    const l = document.createElementNS(ns, 'line');
    l.setAttribute('x1', pts[i][0]); l.setAttribute('y1', pts[i][1]); l.setAttribute('x2', p[0]); l.setAttribute('y2', p[1]);
    g.appendChild(l); return l;
  });
  svg.insertBefore(g, svg.querySelector('#bergDots'));
  const data = rows.map(r => ({ t: r.querySelector('b').textContent, m: r.querySelector('em').textContent, d: r.querySelector('span').textContent }));
  const tabs = card.querySelector('.tc-tabs');
  const pins = pts.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pin'; b.textContent = i + 1;
    b.style.setProperty('--x', p[0] / 4); b.style.setProperty('--y', p[1] / 5.2);
    b.setAttribute('aria-label', 'Ferramenta ' + (i + 1) + ': ' + data[i].t);
    b.addEventListener('click', () => show(i));
    art.appendChild(b); return b;
  });
  const tabBtns = data.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tc-tab'; b.textContent = i + 1; b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', data[i].t);
    b.addEventListener('click', () => show(i));
    tabs.appendChild(b); return b;
  });
  let cur = -1;
  const show = i => {
    if (i === cur) return;
    cur = i;
    pins.forEach((p, n) => { p.classList.toggle('on', n === i); p.setAttribute('aria-pressed', n === i); });
    tabBtns.forEach((p, n) => { p.classList.toggle('on', n === i); p.setAttribute('aria-selected', n === i); });
    segs.forEach((l, n) => l.classList.toggle('done', n < i));
    card.querySelector('.tc-num').textContent = String(i + 1).padStart(2, '0');
    card.querySelector('.tc-mod').textContent = data[i].m;
    card.querySelector('.tc-title').textContent = data[i].t;
    card.querySelector('.tc-text').textContent = data[i].d;
    box.style.setProperty('--p', (i / (data.length - 1)).toFixed(3));
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
  };
  card.querySelector('.tc-prev').addEventListener('click', () => show((cur + data.length - 1) % data.length));
  card.querySelector('.tc-next').addEventListener('click', () => show((cur + 1) % data.length));
  card.hidden = false;
  document.documentElement.classList.add('js-tools');
  show(0);
})();

/* ferramentas: ao rolar a página, o número ativo desce junto */
(function () {
  const grid = document.querySelector('#ferramentas .tools-grid'), pins = document.querySelectorAll('#ferramentas .pin');
  if (!grid || pins.length < 2) return;
  const mq = window.matchMedia('(min-width:1100px) and (min-height:760px) and (prefers-reduced-motion:no-preference)');
  const stage = grid.closest('.g') || grid, run = document.createElement('div'); run.className = 'tools-run';
  stage.parentNode.insertBefore(run, stage); run.appendChild(stage);
  const mqm = window.matchMedia('(max-width:720px) and (min-height:600px) and (prefers-reduced-motion:no-preference)');
  const spacer = document.createElement('div'); spacer.className = 'tools-spacer'; spacer.setAttribute('aria-hidden', 'true'); stage.appendChild(spacer);
  let last = -1;
  const tick = () => {
    if (mqm.matches && !mq.matches) {
      run.classList.remove('on'); run.classList.add('m');
      const T = parseFloat(getComputedStyle(grid).top) || 0, H = grid.offsetHeight, S = spacer.offsetHeight,
        gap = parseFloat(getComputedStyle(stage).rowGap) || 0, st = spacer.getBoundingClientRect().top,
        a = T + H + gap, b = T + H - S, p = (a - st) / (a - b);
      if (p >= 0 && p < 1) { const i = Math.min(pins.length - 1, Math.floor(p * pins.length)); if (i !== last) { last = i; pins[i].click(); } }
      else if (p >= 1 && last !== pins.length - 1) { last = pins.length - 1; pins[last].click(); }
      return;
    }
    run.classList.remove('m');
    if (!mq.matches) { run.classList.remove('on'); return; }
    run.classList.add('on');
    const r = run.getBoundingClientRect(), total = r.height - innerHeight;
    if (total <= 0) return;
    const p = Math.min(.999, Math.max(0, -r.top / total)), i = Math.floor(p * pins.length);
    if (r.top <= 0 && r.bottom >= innerHeight && i !== last) { last = i; pins[i].click(); }
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();

/* ferramentas: barra Superfície–Base arrastável */
(function () {
  const bar = document.querySelector('#ferramentas .depth i'), pins = document.querySelectorAll('#ferramentas .pin');
  if (!bar || pins.length < 2) return;
  const n = pins.length, cap = bar.parentNode;
  cap.removeAttribute('aria-hidden');
  bar.setAttribute('role', 'slider'); bar.tabIndex = 0;
  bar.setAttribute('aria-label', 'Profundidade'); bar.setAttribute('aria-valuemin', 1); bar.setAttribute('aria-valuemax', n);
  const cur = () => [...pins].findIndex(p => p.classList.contains('on'));
  const go = i => { i = Math.max(0, Math.min(n - 1, i)); pins[i].click(); bar.setAttribute('aria-valuenow', i + 1); };
  const at = e => { const r = bar.getBoundingClientRect(); go(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (n - 1))); };
  let drag = false;
  bar.addEventListener('pointerdown', e => { drag = true; bar.setPointerCapture(e.pointerId); cap.classList.add('drag'); at(e); });
  bar.addEventListener('pointermove', e => { if (drag) at(e); });
  const end = () => { drag = false; cap.classList.remove('drag'); };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  bar.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (k) { e.preventDefault(); go(cur() + k); }
  });
})();

/* como funciona: cards entram em sequência e repetem ao voltar à seção */
(function () {
  const sec = document.getElementById('como-funciona'), ol = sec && sec.querySelector('.flow');
  if (!ol) return;
  sec.classList.add('cf-anim');
  const tick = () => {
    const r = sec.getBoundingClientRect(), vis = r.top < innerHeight * .72 && r.bottom > innerHeight * .25;
    sec.classList.toggle('cf-in', vis);
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();

/* frase de fechamento: aparece ao entrar na tela e repete */
(function () {
  const st = document.querySelector('#ferramentas .statement');
  if (!st) return;
  st.classList.add('st-anim');
  const tick = () => {
    const r = st.getBoundingClientRect();
    st.classList.toggle('st-in', r.top < innerHeight * .8 && r.bottom > innerHeight * .2);
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();

/* módulos: abas à esquerda, detalhe à direita */
(function () {
  const tb = document.querySelector('#modulos .syl'), main = tb && tb.parentNode;
  if (!tb) return;
  const rows = [...tb.querySelectorAll('tbody tr')].map(r => ({
    m: r.querySelector('th b').textContent,
    t: r.querySelector('th').lastChild.textContent.trim(),
    d: r.querySelector('td').textContent.trim(),
    f: r.querySelectorAll('td')[1].textContent.split(',').map(s => s.trim()).filter(Boolean)
  }));
  const S = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICON = [
    S('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="m9 15 2 2 4-4"/>'),
    S('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h6M9 12h4"/>'),
    S('<path d="M3 9h10a3 3 0 1 0-3-3"/><path d="M3 14h14a3 3 0 1 1-3 3"/><path d="M3 19h6"/>'),
    S('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
    S('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="8" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 4.2a3.5 3.5 0 0 1 0 6.6"/>')
  ];
  const wrap = document.createElement('div'); wrap.className = 'mod-wrap';
  wrap.innerHTML = '<div class="mod-tabs" role="tablist" aria-label="Módulos"></div><div class="mod-panel" role="tabpanel" aria-live="polite"><div class="mp-top"><span class="mp-ico"></span><span class="mp-tag"></span></div><span class="mp-bg" aria-hidden="true"></span><h3 class="mp-title"></h3><p class="mp-text"></p><div class="mp-tools"><small>Ferramentas</small><div class="mp-chips"></div></div></div>';
  main.insertBefore(wrap, tb);
  const tabs = wrap.querySelector('.mod-tabs'), panel = wrap.querySelector('.mod-panel');
  const btns = rows.map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.innerHTML = '<em class="ti">' + ICON[i] + '</em><span><b>' + r.m + '</b>' + r.t + '</span><i aria-hidden="true">→</i>';
    b.addEventListener('click', () => show(i));
    b.addEventListener('keydown', e => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); const n = (i + k + rows.length) % rows.length; show(n); btns[n].focus(); }
    });
    tabs.appendChild(b); return b;
  });
  let cur = -1;
  const show = i => {
    if (i === cur) return; cur = i; const r = rows[i];
    btns.forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; });
    panel.querySelector('.mp-tag').textContent = 'Módulo ' + r.m;
    panel.querySelector('.mp-ico').innerHTML = ICON[i]; panel.querySelector('.mp-bg').innerHTML = ICON[i];
    panel.querySelector('.mp-title').textContent = r.t;
    panel.querySelector('.mp-text').textContent = r.d;
    panel.querySelector('.mp-chips').innerHTML = r.f.map(f => '<span>' + f + '</span>').join('');
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
  };
  document.documentElement.classList.add('js-mods');
  show(0);
})();

/* módulos: a rolagem avança o módulo ativo */
(function () {
  const sec = document.getElementById('modulos'), stage = sec && sec.querySelector('.g'), tabs = sec && sec.querySelectorAll('.mod-tabs button');
  if (!stage || !tabs || tabs.length < 2) return;
  const mq = window.matchMedia('(min-width:1000px) and (min-height:860px) and (prefers-reduced-motion:no-preference)');
  const run = document.createElement('div'); run.className = 'mod-run';
  stage.parentNode.insertBefore(run, stage); run.appendChild(stage);
  const wrap = sec.querySelector('.mod-wrap'), mqm = window.matchMedia('(max-width:720px) and (min-height:600px) and (prefers-reduced-motion:no-preference)');
  let box = null, spacer = null;
  if (wrap) {
    box = document.createElement('div'); box.className = 'mod-stage';
    wrap.parentNode.insertBefore(box, wrap); box.appendChild(wrap);
    spacer = document.createElement('div'); spacer.className = 'mod-spacer'; spacer.setAttribute('aria-hidden', 'true'); box.appendChild(spacer);
  }
  let last = -1;
  const tick = () => {
    if (wrap && mqm.matches && !mq.matches) {
      run.classList.remove('on'); run.classList.add('m');
      const T = parseFloat(getComputedStyle(wrap).top) || 0, H = wrap.offsetHeight, S = spacer.offsetHeight,
        st = spacer.getBoundingClientRect().top, p = (T + H - st) / S;
      if (p >= 0 && p < 1) { const i = Math.min(tabs.length - 1, Math.floor(p * tabs.length)); if (i !== last) { last = i; tabs[i].click(); } }
      else if (p >= 1 && last !== tabs.length - 1) { last = tabs.length - 1; tabs[last].click(); }
      return;
    }
    run.classList.remove('m');
    run.classList.toggle('on', mq.matches);
    if (!mq.matches) return;
    const r = run.getBoundingClientRect(), total = r.height - innerHeight;
    if (total <= 0) return;
    const i = Math.min(tabs.length - 1, Math.floor(Math.min(.999, Math.max(0, -r.top / total)) * tabs.length));
    if (i !== last) { last = i; tabs[i].click(); }
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();

/* módulos: benefícios com texto em um único bloco */
document.querySelectorAll('#modulos .pair ul.plain li').forEach(li => { li.innerHTML = '<span>' + li.innerHTML + '</span>'; });
