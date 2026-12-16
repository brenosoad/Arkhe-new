/* ARKHÉ · Turma 2027 — Creative Codex Studio */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* navbar: progresso de scroll + link ativo + menu mobile */
  const nav = $('#nav'), bar = $('#navProgress'), toggle = $('#navToggle');
  const links = $$('#navLinks a');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 24);
    const h = document.documentElement;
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

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* iceberg: seis ferramentas */
  const tools = [
    ['Metodologia de estudo (módulo M2):', 'como estudar para lembrar na prova, e não só para sentir que estudou.'],
    ['Revisão (módulo M2):', 'revisar no tempo certo, com o caderno de erros e as listas de revisão da Matrix, para não esquecer o que já estudou.'],
    ['Cronograma (módulo M1):', 'montar uma semana que funcione no seu horário real, com tempo para revisar.'],
    ['Constância (módulo M1):', 'manter o ritmo o ano inteiro, inclusive nas semanas ruins.'],
    ['Foco (módulo M4):', 'dormir, comer e se exercitar para render mais, e tirar o celular e as distrações do caminho.'],
    ['Controle da ansiedade (módulo M3):', 'métodos da psicologia do esporte para o simulado e a prova: atenção plena, aclimatação e visualização guiada.']
  ];
  const chips = $$('#bergChips [data-i]'), cap = $('#bergCap'), pauseBtn = $('#bergPause');
  let idx = 0, paused = reduce, timer;
  const show = i => {
    idx = i;
    chips.forEach((c, n) => { c.classList.toggle('on', n === i); c.setAttribute('aria-selected', n === i); });
    cap.innerHTML = `<span><b>${tools[i][0]}</b> ${tools[i][1]}</span>`;
  };
  const play = () => { clearInterval(timer); if (!paused) timer = setInterval(() => show((idx + 1) % tools.length), 4500); };
  chips.forEach((c, n) => c.addEventListener('click', () => { show(n); paused = true; pauseBtn.style.opacity = .6; clearInterval(timer); }));
  pauseBtn.addEventListener('click', () => { paused = !paused; pauseBtn.style.opacity = paused ? .6 : 1; play(); });
  play();

  /* passo a passo + celular */
  const steps = $$('#steps .step'), scrs = $$('#stepScreens .scr');
  const setStep = s => {
    steps.forEach(el => el.classList.toggle('on', +el.dataset.s === s));
    scrs.forEach(el => el.classList.toggle('on', +el.dataset.s === s));
  };
  const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(+e.target.dataset.s); }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(el => so.observe(el));
  steps.forEach(el => el.addEventListener('click', () => setStep(+el.dataset.s)));

  /* faq: um aberto por vez */
  const ds = $$('#faq details');
  ds.forEach(d => d.addEventListener('toggle', () => { if (d.open) ds.forEach(o => { if (o !== d) o.open = false; }); }));

  /* vídeo: toca quando houver fonte (data-src no card) */
  const card = $('#videoCard'), play1 = $('#playBtn');
  play1.addEventListener('click', () => {
    const src = card.dataset.src;
    if (!src) return;
    card.innerHTML = `<iframe src="${src}" title="Apresentação da ARKHÉ" allow="autoplay; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>`;
  });
})();
