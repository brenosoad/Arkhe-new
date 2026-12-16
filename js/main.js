/* ══════════════════════════════════════════════════════
   ARKHÉ – main.js
   Creative Codex Studio
   ══════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  // ─────────────────────────────────────────
  // AOS — Animate on Scroll
  // ─────────────────────────────────────────
  const introEl = document.getElementById('intro');
  const startAOS = () => {
    if (typeof AOS !== 'undefined') {
      AOS.init({ duration: 700, easing: 'ease-out-cubic', once: true, offset: 60 });
    }
  };
  if (introEl && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { introEl.remove(); document.documentElement.classList.remove('intro-lock'); }
  if (document.getElementById('intro')) {
    // libera a rolagem e inicia as animações de entrada quando a cortina sobe
    setTimeout(() => { document.documentElement.classList.remove('intro-lock'); startAOS(); }, 2500);
    setTimeout(() => { const el = document.getElementById('intro'); if (el) el.remove(); }, 3300);
  } else {
    startAOS();
  }

  // ─────────────────────────────────────────
  // NAVBAR – scroll effect
  // ─────────────────────────────────────────
  const navbar = document.getElementById('navbar');
  const onScroll = () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ─────────────────────────────────────────
  // NAVBAR – mobile burger menu
  // ─────────────────────────────────────────
  const burger  = document.getElementById('navBurger');
  const mobileMenu = document.getElementById('navMobile');

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.contains('open');
      mobileMenu.classList.toggle('open', !isOpen);
      burger.innerHTML = isOpen
        ? '<i class="fas fa-bars"></i>'
        : '<i class="fas fa-times"></i>';
    });

    // Fecha ao clicar em um link
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        burger.innerHTML = '<i class="fas fa-bars"></i>';
      });
    });

    // Fecha ao clicar fora
    document.addEventListener('click', (e) => {
      if (!navbar.contains(e.target)) {
        mobileMenu.classList.remove('open');
        burger.innerHTML = '<i class="fas fa-bars"></i>';
      }
    });
  }

  // ─────────────────────────────────────────
  // VAGAS — decrementa lentamente para urgência
  // ─────────────────────────────────────────
  const VAGAS_KEY = 'arkhe_vagas';
  const VAGAS_TS_KEY = 'arkhe_vagas_ts';
  const VAGAS_INICIAL = 23;
  const VAGAS_MINIMO  = 7;
  const DECREMENTO_INTERVALO_MS = 4 * 60 * 60 * 1000;

  function getVagas() {
    if (!localStorage.getItem(VAGAS_TS_KEY)) {
      localStorage.setItem(VAGAS_TS_KEY, Date.now());
      localStorage.setItem(VAGAS_KEY, VAGAS_INICIAL);
      return VAGAS_INICIAL;
    }

    let vagas = parseInt(localStorage.getItem(VAGAS_KEY) || VAGAS_INICIAL, 10);
    let lastTs = parseInt(localStorage.getItem(VAGAS_TS_KEY), 10);
    const elapsed = Date.now() - lastTs;
    const decrementos = Math.floor(elapsed / DECREMENTO_INTERVALO_MS);

    if (decrementos > 0) {
      vagas = Math.max(VAGAS_MINIMO, vagas - decrementos);
      localStorage.setItem(VAGAS_KEY, vagas);
      localStorage.setItem(VAGAS_TS_KEY, Date.now());
    }
    return vagas;
  }

  const vagas = getVagas();
  const elVagasOferta = document.getElementById('vagas-oferta');
  if (elVagasOferta) elVagasOferta.textContent = vagas;

  // ─────────────────────────────────────────
  // CONTADOR ANIMADO — prova social
  // ─────────────────────────────────────────
  const countEls = document.querySelectorAll('[data-count]');
  if (countEls.length && 'IntersectionObserver' in window) {
    const animateCount = (el) => {
      const target = parseFloat(el.getAttribute('data-count'));
      const suffix = el.getAttribute('data-suffix') || '';
      const isDecimal = !Number.isInteger(target);
      const duration = 1400;
      const start = performance.now();

      const render = (v) => {
        const sfx = suffix === '★' ? '<span class="ps-star">★</span>' : suffix;
        el.innerHTML = v + sfx;
      };

      render(isDecimal ? '0.0' : '0');

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out
        const value = target * eased;
        render(isDecimal ? value.toFixed(1) : Math.floor(value));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    countEls.forEach(el => countObserver.observe(el));
  }

  // ─────────────────────────────────────────
  // FAQ – accordion
  // ─────────────────────────────────────────
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    const answer   = item.querySelector('.faq-answer');
    const icon     = item.querySelector('.faq-icon');

    if (!question || !answer) return;

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      faqItems.forEach(i => {
        i.classList.remove('open');
        const a = i.querySelector('.faq-answer');
        const ic = i.querySelector('.faq-icon');
        if (a) { a.classList.remove('open'); a.style.maxHeight = '0px'; }
        if (ic) ic.style.transform = '';
      });

      if (!isOpen) {
        item.classList.add('open');
        answer.classList.add('open');
        answer.style.maxHeight = answer.scrollHeight + 'px';
        if (icon) icon.style.transform = 'rotate(180deg)';
      }
    });
  });

  // ─────────────────────────────────────────
  // SMOOTH SCROLL – internal anchors
  // ─────────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const offset = 80; // altura da navbar
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  // ─────────────────────────────────────────
  // HERO IMAGE – fallback handling
  // ─────────────────────────────────────────
  const heroImg = document.querySelector('.hero-img');
  const heroPlaceholder = document.querySelector('.hero-img-placeholder');

  if (heroImg && heroPlaceholder) {
    heroImg.addEventListener('load', () => {
      heroPlaceholder.style.display = 'none';
      heroImg.style.display = 'block';
    });
    heroImg.addEventListener('error', () => {
      heroImg.style.display = 'none';
      heroPlaceholder.style.display = 'flex';
    });
  }

  // ─────────────────────────────────────────
  // BUTTON – ripple effect on CTA clicks
  // ─────────────────────────────────────────
  document.querySelectorAll('.btn-primary').forEach(btn => {
    btn.addEventListener('click', function (e) {
      const ripple = document.createElement('span');
      ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(255,255,255,0.3);
        width: 10px; height: 10px;
        transform: scale(0);
        animation: ripple 0.6s linear;
        pointer-events: none;
      `;
      const rect = this.getBoundingClientRect();
      ripple.style.left = (e.clientX - rect.left - 5) + 'px';
      ripple.style.top  = (e.clientY - rect.top - 5) + 'px';

      if (getComputedStyle(this).position === 'static') {
        this.style.position = 'relative';
      }
      this.style.overflow = 'hidden';
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    });
  });

  // Injeta keyframe do ripple uma única vez
  const rippleStyle = document.createElement('style');
  rippleStyle.textContent = `
    @keyframes ripple {
      to { transform: scale(40); opacity: 0; }
    }
  `;
  document.head.appendChild(rippleStyle);

  // ─────────────────────────────────────────
  // ACTIVE NAV LINK – highlight on scroll
  // ─────────────────────────────────────────
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

  const highlightNav = () => {
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 120) {
        current = sec.getAttribute('id');
      }
    });
    navLinks.forEach(link => {
      link.style.color = link.getAttribute('href') === '#' + current
        ? 'var(--accent)'
        : '';
    });
  };
  window.addEventListener('scroll', highlightNav, { passive: true });

  // ─────────────────────────────────────────
  // MOBILE FLOATING CTA
  // ─────────────────────────────────────────
  const floatCta = document.getElementById('mobileFloatCta');
  if (floatCta) {
    const footer = document.getElementById('footer');
    const onFloatScroll = () => {
      const scrolled = window.scrollY > 400;
      const nearFooter = footer && (window.scrollY + window.innerHeight > footer.offsetTop - 80);
      floatCta.classList.toggle('visible', scrolled && !nearFooter);
    };
    window.addEventListener('scroll', onFloatScroll, { passive: true });
  }

  // ─────────────────────────────────────────
  // CARROSSEL – Da Plataforma
  // ─────────────────────────────────────────
  const track = document.getElementById('plataformaTrack');
  if (track) {
    const prevBtn = document.getElementById('plataformaPrev');
    const nextBtn = document.getElementById('plataformaNext');
    const currentEl = document.getElementById('plataformaCurrent');
    const totalEl = document.getElementById('plataformaTotal');
    const progressFill = document.getElementById('plataformaProgressFill');
    const totalSlides = track.children.length;
    let index = 0;

    if (totalEl) totalEl.textContent = totalSlides;

    const update = () => {
      track.style.transform = `translateX(-${index * 100}%)`;
      if (currentEl) currentEl.textContent = index + 1;
      if (progressFill) progressFill.style.width = `${((index + 1) / totalSlides) * 100}%`;
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        index = (index - 1 + totalSlides) % totalSlides;
        update();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        index = (index + 1) % totalSlides;
        update();
      });
    }

    // Swipe por toque (mobile)
    let touchStartX = 0;
    let touchEndX = 0;
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    track.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) < 40) return; // ignora toques/arrastos curtos
      if (diff > 0) {
        index = (index + 1) % totalSlides;
      } else {
        index = (index - 1 + totalSlides) % totalSlides;
      }
      update();
    }, { passive: true });

    // Lightbox — expande o print clicado, com navegação
    const lightbox = document.getElementById('plataformaLightbox');
    const lightboxImg = document.getElementById('plataformaLightboxImg');
    const lightboxClose = document.getElementById('plataformaLightboxClose');
    const lightboxPrev = document.getElementById('plataformaLightboxPrev');
    const lightboxNext = document.getElementById('plataformaLightboxNext');
    const lightboxCounter = document.getElementById('plataformaLightboxCounter');

    if (lightbox && lightboxImg) {
      const slideImgs = Array.from(track.querySelectorAll('.plataforma-slide img'));
      let lightboxIndex = 0;

      const openLightbox = (i) => {
        lightboxIndex = i;
        showLightboxImage();
        lightbox.classList.add('open');
      };

      const showLightboxImage = () => {
        const img = slideImgs[lightboxIndex];
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        if (lightboxCounter) lightboxCounter.textContent = `${lightboxIndex + 1} / ${slideImgs.length}`;
        // sincroniza o carrossel de fundo com a imagem exibida
        index = lightboxIndex;
        update();
      };

      slideImgs.forEach((img, i) => {
        img.addEventListener('click', () => openLightbox(i));
      });

      const goPrev = () => {
        lightboxIndex = (lightboxIndex - 1 + slideImgs.length) % slideImgs.length;
        showLightboxImage();
      };
      const goNext = () => {
        lightboxIndex = (lightboxIndex + 1) % slideImgs.length;
        showLightboxImage();
      };

      if (lightboxPrev) lightboxPrev.addEventListener('click', (e) => { e.stopPropagation(); goPrev(); });
      if (lightboxNext) lightboxNext.addEventListener('click', (e) => { e.stopPropagation(); goNext(); });

      const closeLightbox = () => lightbox.classList.remove('open');

      if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('open')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      });

      // Swipe por toque no lightbox
      let lbTouchStartX = 0;
      lightbox.addEventListener('touchstart', (e) => {
        lbTouchStartX = e.changedTouches[0].screenX;
      }, { passive: true });
      lightbox.addEventListener('touchend', (e) => {
        const diff = lbTouchStartX - e.changedTouches[0].screenX;
        if (Math.abs(diff) < 40) return;
        diff > 0 ? goNext() : goPrev();
      }, { passive: true });
    }
  }

  // ============================================
  // HERO INTERATIVO – tilt 3D que segue mouse/toque
  // ============================================
  const heroSection = document.getElementById('hero');
  const heroWrap = document.querySelector('.hero-img-wrapper');
  if (heroSection && heroWrap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const shine = document.createElement('div');
    shine.className = 'hero-img-shine';
    heroWrap.appendChild(shine);

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    let frame = null;

    const setTilt = (e) => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = heroWrap.getBoundingClientRect();
        const px = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
        const py = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9), -1, 1);
        heroWrap.style.setProperty('--px', px.toFixed(3));
        heroWrap.style.setProperty('--py', py.toFixed(3));
        heroWrap.style.setProperty('--mx', clamp(((e.clientX - r.left) / r.width) * 100, 0, 100).toFixed(1) + '%');
        heroWrap.style.setProperty('--my', clamp(((e.clientY - r.top) / r.height) * 100, 0, 100).toFixed(1) + '%');
        heroWrap.classList.add('is-tilting');
      });
    };

    const resetTilt = () => {
      if (frame) cancelAnimationFrame(frame);
      heroWrap.classList.remove('is-tilting');
      heroWrap.style.setProperty('--px', 0);
      heroWrap.style.setProperty('--py', 0);
    };

    heroSection.addEventListener('pointermove', setTilt);
    heroSection.addEventListener('pointerleave', resetTilt);
    heroSection.addEventListener('pointercancel', resetTilt);
    heroSection.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') resetTilt(); });
  }

  // ============================================
  // INTERAÇÕES – progresso, títulos e cards
  // ============================================
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Barra de progresso de rolagem
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progressBar);
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Títulos: as palavras sobem de uma máscara ao entrar na tela
  if (!prefersReduced && 'IntersectionObserver' in window) {
    let wordIndex = 0;
    const wrap = (node) => {
      const outer = document.createElement('span');
      outer.className = 'rw';
      const inner = document.createElement('span');
      inner.style.setProperty('--i', wordIndex++);
      outer.appendChild(inner);
      node.replaceWith(outer);
      inner.appendChild(node);
    };
    const splitWords = (el) => {
      Array.from(el.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            outer.className = 'rw';
            const inner = document.createElement('span');
            inner.style.setProperty('--i', wordIndex++);
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          wrap(child);
        }
      });
    };
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('.section-header h2, #cta-final h2').forEach((h) => {
      h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
      wordIndex = 0;
      splitWords(h);
      h.classList.add('reveal');
      revealObserver.observe(h);
    });
  }

  // Cards: brilho que segue o cursor
  document.querySelectorAll('.problem-card, .feature-card, .pillar-card, .mentor-card, .testimonial-card, .modulo-item').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

});

/* Fundo do hero interativo: paralaxe suave + luz que segue o cursor */
(function () {
  var hero = document.getElementById('hero');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tx = 0, ty = 0, cx = 0, cy = 0, sx = 70, sy = 40, tsx = 70, tsy = 40, active = false, visible = true, raf = 0, hasPointer = false, t0 = performance.now();
  function onMove(e) {
    var r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    tsx = (e.clientX - r.left) / r.width * 100;
    tsy = (e.clientY - r.top) / r.height * 100;
    hasPointer = true; active = true;
  }
  function onLeave() { hasPointer = false; }
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave);
  function frame(now) {
    raf = 0; if (!visible) return;
    if (!hasPointer) { var t = (now - t0) / 1000; tx = Math.sin(t * 0.35) * 0.45; ty = Math.cos(t * 0.28) * 0.35; tsx = 70 + Math.sin(t * 0.3) * 12; tsy = 42 + Math.cos(t * 0.25) * 10; }
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06; sx += (tsx - sx) * 0.08; sy += (tsy - sy) * 0.08;
    hero.style.setProperty('--bx', cx.toFixed(3)); hero.style.setProperty('--by', cy.toFixed(3));
    hero.style.setProperty('--sx', sx.toFixed(1) + '%'); hero.style.setProperty('--sy', sy.toFixed(1) + '%');
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; kick(); });
  kick();
})();

/* Campo de partículas interativo em todo o fundo do hero */
(function () {
  var hero = document.getElementById('hero');
  if (!hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas'); cv.className = 'hero-field'; cv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(cv, hero.firstChild);
  var ctx = cv.getContext('2d'); if (!ctx) return;
  var W = 0, H = 0, dpr = 1, P = [], mx = -9999, my = -9999, visible = true, raf = 0;
  var small = window.matchMedia('(max-width: 720px)').matches;
  function size() {
    var r = hero.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(90, Math.max(28, W * H / 16000))); if (small) n = Math.round(n * 0.6);
    P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22, r: Math.random() * 1.3 + .5, o: Math.random() < .12 });
  }
  function draw() {
    raf = 0; if (!visible) return;
    ctx.clearRect(0, 0, W, H);
    var link = small ? 90 : 120, i, j, p, q, dx, dy, d, f;
    for (i = 0; i < P.length; i++) {
      p = P[i];
      dx = p.x - mx; dy = p.y - my; d = Math.sqrt(dx * dx + dy * dy);
      if (d < 160 && d > 0.1) { f = (160 - d) / 160; p.vx += dx / d * f * 0.06; p.vy += dy / d * f * 0.06; }
      p.vx *= 0.985; p.vy *= 0.985;
      if (Math.abs(p.vx) < .06) p.vx += (Math.random() - .5) * .01; if (Math.abs(p.vy) < .06) p.vy += (Math.random() - .5) * .01;
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
    }
    ctx.lineWidth = 1;
    for (i = 0; i < P.length; i++) {
      p = P[i];
      for (j = i + 1; j < P.length; j++) {
        q = P[j]; dx = p.x - q.x; dy = p.y - q.y; d = dx * dx + dy * dy;
        if (d < link * link) { f = 1 - Math.sqrt(d) / link; ctx.strokeStyle = 'rgba(90,170,255,' + (f * 0.16).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
      dx = p.x - mx; dy = p.y - my; d = Math.sqrt(dx * dx + dy * dy);
      if (d < 190) { f = 1 - d / 190; ctx.strokeStyle = 'rgba(120,190,255,' + (f * 0.4).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke(); }
    }
    for (i = 0; i < P.length; i++) {
      p = P[i]; ctx.fillStyle = p.o ? 'rgba(255,150,60,.75)' : 'rgba(150,205,255,.7)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    if (!reduce) raf = requestAnimationFrame(draw);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(draw); }
  hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  hero.addEventListener('pointerleave', function () { mx = my = -9999; });
  if ('ResizeObserver' in window) new ResizeObserver(function () { size(); kick(); }).observe(hero); else { size(); window.addEventListener('resize', size); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; kick(); });
  size(); kick();
})();
