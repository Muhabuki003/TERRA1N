/* ============================================================
   T3RRAIN — Scroll-Triggered 3D Animation Engine
   ============================================================ */

(function () {
  'use strict';

  // ─── State ────────────────────────────────────────────────
  let currentPhase = 0;
  const totalPhases = 4;
  let isTransitioning = false;
  let lastScrollTime = 0;
  const SCROLL_COOLDOWN = 1000;

  // ─── DOM Refs ─────────────────────────────────────────────
  const body        = document.body;
  const journey     = document.getElementById('journey');
  const progressBar = document.getElementById('progressBar');
  const navDots     = document.querySelectorAll('.nav__phase-dot');
  const phaseEls    = document.querySelectorAll('.phase');
  const phaseLabelNum  = document.getElementById('phaseLabelNum');
  const phaseLabelName = document.getElementById('phaseLabelName');
  const scrollIndicator = document.getElementById('scrollIndicator');
  const wipe = document.getElementById('wipe');
  const scrollVideo = document.getElementById('scrollVideo');

  // ─── Scroll-driven video ──────────────────────────────────
  let videoTargetTime = 0;
  let videoCurrentTime = 0;
  let videoReady = false;

  if (scrollVideo) {
    scrollVideo.addEventListener('loadedmetadata', () => {
      videoReady = true;
      scrollVideo.pause();
      scrollVideo.currentTime = 0;
    });
    scrollVideo.addEventListener('canplay', () => { videoReady = true; });
    // Some browsers need a play() then pause() to allow seeking
    scrollVideo.play().then(() => scrollVideo.pause()).catch(() => {});
  }

  function setVideoProgress(ratio) {
    if (!scrollVideo) return;
    const dur = scrollVideo.duration;
    if (!dur || isNaN(dur)) return;
    videoTargetTime = Math.max(0, Math.min(dur - 0.05, ratio * dur));
  }

  function tickVideo() {
    if (scrollVideo && videoReady && scrollVideo.duration) {
      videoCurrentTime += (videoTargetTime - videoCurrentTime) * 0.12;
      try { scrollVideo.currentTime = videoCurrentTime; } catch (_) {}
    }
    requestAnimationFrame(tickVideo);
  }
  requestAnimationFrame(tickVideo);

  const phaseData = [
    { num: '01', name: 'The Frozen Sentinels',   wipeColor: '#0a1628' },
    { num: '02', name: 'The Emerald Canopy',      wipeColor: '#071a0f' },
    { num: '03', name: 'The Gilded Sands',        wipeColor: '#1a0d00' },
    { num: '04', name: 'The Rugged Edge',         wipeColor: '#060d14' },
  ];

  // ─── Init ─────────────────────────────────────────────────
  function init() {
    body.setAttribute('data-phase', '0');
    phaseEls[0].classList.add('active');
    updateProgress(0);
    buildParticles();
    buildAurora();
    buildStars();
    buildDepthLines();
    startParallax();
    bindEvents();
    animatePhaseLabel(0);
    setTimeout(() => {
      scrollIndicator.style.opacity = '1';
    }, 1500);
  }

  // ─── Phase Transition ─────────────────────────────────────
  function goToPhase(index) {
    if (isTransitioning || index === currentPhase) return;
    if (index < 0 || index >= totalPhases) return;

    isTransitioning = true;
    const from = currentPhase;
    const to   = index;

    // Wipe in
    wipe.style.background = phaseData[to].wipeColor;
    wipe.classList.remove('animate-out');
    wipe.classList.add('animate-in');

    setTimeout(() => {
      // Swap phases
      phaseEls[from].classList.remove('active');
      phaseEls[to].classList.add('active');
      body.setAttribute('data-phase', String(to));
      currentPhase = to;
      updateProgress(to / (totalPhases - 1));
      updateNavDots(to);
      animatePhaseLabel(to);

      // Wipe out
      wipe.classList.remove('animate-in');
      wipe.classList.add('animate-out');

      setTimeout(() => {
        wipe.classList.remove('animate-out');
        isTransitioning = false;
      }, 500);
    }, 460);

    // Hide scroll indicator after first transition
    if (from === 0) {
      scrollIndicator.style.opacity = '0';
    }
  }

  // ─── Progress Bar ─────────────────────────────────────────
  function updateProgress(ratio) {
    progressBar.style.width = (ratio * 100) + '%';
    setVideoProgress(ratio);
  }

  // ─── Nav Dots ─────────────────────────────────────────────
  function updateNavDots(index) {
    navDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }

  // ─── Phase Label ──────────────────────────────────────────
  function animatePhaseLabel(index) {
    const data = phaseData[index];
    phaseLabelNum.style.opacity = '0';
    phaseLabelName.style.opacity = '0';
    phaseLabelNum.style.transform = 'translateY(8px)';
    phaseLabelName.style.transform = 'translateY(8px)';

    setTimeout(() => {
      phaseLabelNum.textContent  = data.num;
      phaseLabelName.textContent = data.name;
      phaseLabelNum.style.transition = 'opacity 0.5s, transform 0.5s';
      phaseLabelName.style.transition = 'opacity 0.5s 0.1s, transform 0.5s 0.1s';
      phaseLabelNum.style.opacity = '1';
      phaseLabelName.style.opacity = '1';
      phaseLabelNum.style.transform = 'translateY(0)';
      phaseLabelName.style.transform = 'translateY(0)';
    }, 300);
  }

  // ─── Scroll Events ────────────────────────────────────────
  function onWheel(e) {
    e.preventDefault();
    const now = Date.now();
    if (now - lastScrollTime < SCROLL_COOLDOWN) return;
    lastScrollTime = now;

    if (e.deltaY > 0) {
      goToPhase(currentPhase + 1);
    } else {
      goToPhase(currentPhase - 1);
    }
  }

  // ─── Touch Events ─────────────────────────────────────────
  let touchStartY = 0;

  function onTouchStart(e) {
    touchStartY = e.touches[0].clientY;
  }

  function onTouchEnd(e) {
    const delta = touchStartY - e.changedTouches[0].clientY;
    const now = Date.now();
    if (Math.abs(delta) < 40) return;
    if (now - lastScrollTime < SCROLL_COOLDOWN) return;
    lastScrollTime = now;

    if (delta > 0) {
      goToPhase(currentPhase + 1);
    } else {
      goToPhase(currentPhase - 1);
    }
  }

  // ─── Keyboard ─────────────────────────────────────────────
  function onKeydown(e) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      goToPhase(currentPhase + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      goToPhase(currentPhase - 1);
    } else if (e.key >= '1' && e.key <= '4') {
      goToPhase(parseInt(e.key) - 1);
    }
  }

  // ─── Custom Cursor ────────────────────────────────────────
  function onMouseMove(e) {
    document.documentElement.style.setProperty('--cx', e.clientX + 'px');
    document.documentElement.style.setProperty('--cy', e.clientY + 'px');
  }

  // ─── Parallax on Mouse ────────────────────────────────────
  let mouseX = 0, mouseY = 0;
  let targetX = 0, targetY = 0;

  function startParallax() {
    if (prefersReducedMotion) return;
    document.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    requestAnimationFrame(parallaxLoop);
  }

  function parallaxLoop() {
    targetX += (mouseX - targetX) * 0.04;
    targetY += (mouseY - targetY) * 0.04;

    phaseEls.forEach((phase, i) => {
      const mountains = phase.querySelector('.phase__mountains, .phase__forest, .phase__dunes, .phase__cliffs');
      const content   = phase.querySelector('.phase__content');
      const layer3d   = phase.querySelector('.phase__3d-layer');

      if (mountains) {
        mountains.style.transform = `translate3d(${targetX * -12}px, ${targetY * -8}px, 0)`;
      }
      if (content) {
        content.style.transform = `translate3d(${targetX * 8}px, ${targetY * 5}px, 0)`;
      }
      if (layer3d) {
        layer3d.style.transform = `translate3d(${targetX * -20}px, ${targetY * -14}px, 0)`;
      }
    });

    requestAnimationFrame(parallaxLoop);
  }

  // ─── Particle Systems ────────────────────────────────────
  function buildParticles() {
    const configs = [
      // Phase 1: Snow particles
      { count: 80, create: createSnowParticle },
      // Phase 2: Spore/dust particles
      { count: 50, create: createSporeParticle },
      // Phase 3: Sand motes
      { count: 60, create: createSandParticle },
      // Phase 4: Sea spray
      { count: 40, create: createSprayParticle },
    ];

    configs.forEach((cfg, i) => {
      const container = document.getElementById(`particles-${i}`);
      if (!container) return;
      for (let j = 0; j < cfg.count; j++) {
        container.appendChild(cfg.create());
      }
    });
  }

  function createSnowParticle() {
    const el = document.createElement('div');
    const size = Math.random() * 3 + 1;
    const x = Math.random() * 100;
    const delay = Math.random() * 15;
    const dur = 8 + Math.random() * 12;
    const drift = (Math.random() - 0.5) * 60;

    Object.assign(el.style, {
      position: 'absolute',
      top: '-4px',
      left: x + '%',
      width:  size + 'px',
      height: size + 'px',
      background: 'rgba(220,240,255,0.85)',
      borderRadius: '50%',
      animation: `snow-fall ${dur}s ${delay}s linear infinite`,
      filter: 'blur(0.3px)',
      '--drift': drift + 'px',
    });

    if (!document.getElementById('snow-keyframes')) {
      const style = document.createElement('style');
      style.id = 'snow-keyframes';
      style.textContent = `
        @keyframes snow-fall {
          0%   { transform: translateY(-10px) translateX(0); opacity: 0; }
          5%   { opacity: 0.9; }
          95%  { opacity: 0.7; }
          100% { transform: translateY(101vh) translateX(var(--drift, 30px)); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    return el;
  }

  function createSporeParticle() {
    const el = document.createElement('div');
    const size = Math.random() * 4 + 2;
    const x = Math.random() * 100;
    const y = 30 + Math.random() * 60;
    const delay = Math.random() * 20;
    const dur = 12 + Math.random() * 18;

    Object.assign(el.style, {
      position: 'absolute',
      top: y + '%',
      left: x + '%',
      width:  size + 'px',
      height: size + 'px',
      background: 'radial-gradient(circle, rgba(150,255,180,0.7), transparent)',
      borderRadius: '50%',
      animation: `spore-float ${dur}s ${delay}s ease-in-out infinite`,
      filter: 'blur(0.5px)',
    });

    if (!document.getElementById('spore-keyframes')) {
      const style = document.createElement('style');
      style.id = 'spore-keyframes';
      style.textContent = `
        @keyframes spore-float {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 0; }
          20%       { opacity: 0.8; }
          50%       { transform: translate(${(Math.random()-0.5)*80}px, -40px) scale(1.2); opacity: 0.5; }
          80%       { opacity: 0.3; }
        }
      `;
      document.head.appendChild(style);
    }

    return el;
  }

  function createSandParticle() {
    const el = document.createElement('div');
    const size = Math.random() * 2 + 1;
    const x = 40 + Math.random() * 55;
    const y = 10 + Math.random() * 55;
    const delay = Math.random() * 15;
    const dur = 5 + Math.random() * 10;

    Object.assign(el.style, {
      position: 'absolute',
      top:  y + '%',
      left: x + '%',
      width:  size + 'px',
      height: size + 'px',
      background: 'rgba(210,170,70,0.7)',
      borderRadius: '50%',
      animation: `sand-blow ${dur}s ${delay}s linear infinite`,
    });

    if (!document.getElementById('sand-keyframes')) {
      const style = document.createElement('style');
      style.id = 'sand-keyframes';
      style.textContent = `
        @keyframes sand-blow {
          0%   { transform: translateX(0) translateY(0); opacity: 0.7; }
          100% { transform: translateX(-200px) translateY(${(Math.random()-0.3)*30}px); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    return el;
  }

  function createSprayParticle() {
    const el = document.createElement('div');
    const size = Math.random() * 3 + 1;
    const x = 10 + Math.random() * 80;
    const delay = Math.random() * 8;
    const dur = 3 + Math.random() * 5;

    Object.assign(el.style, {
      position: 'absolute',
      bottom: '28%',
      left: x + '%',
      width:  size + 'px',
      height: size + 'px',
      background: 'rgba(180,220,255,0.6)',
      borderRadius: '50%',
      animation: `sea-spray ${dur}s ${delay}s ease-out infinite`,
    });

    if (!document.getElementById('spray-keyframes')) {
      const style = document.createElement('style');
      style.id = 'spray-keyframes';
      style.textContent = `
        @keyframes sea-spray {
          0%   { transform: translateY(0) scale(1); opacity: 0.8; }
          100% { transform: translateY(-80px) scale(3); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    return el;
  }

  // ─── Aurora (Phase 1) ─────────────────────────────────────
  function buildAurora() {
    const canvas0 = document.getElementById('canvas-0');
    if (!canvas0) return;
    const aurora = document.createElement('div');
    aurora.className = 'aurora';
    aurora.innerHTML = `
      <div class="aurora__band aurora__band--1"></div>
      <div class="aurora__band aurora__band--2"></div>
      <div class="aurora__band aurora__band--3"></div>
    `;
    canvas0.appendChild(aurora);
  }

  // ─── Stars (Phase 1) ──────────────────────────────────────
  function buildStars() {
    const canvas0 = document.getElementById('canvas-0');
    if (!canvas0) return;
    const stars = document.createElement('div');
    stars.className = 'stars';

    for (let i = 0; i < 120; i++) {
      const star = document.createElement('div');
      star.className = 'star';
      const size = Math.random() * 2 + 0.5;
      Object.assign(star.style, {
        left:   Math.random() * 100 + '%',
        top:    Math.random() * 60  + '%',
        width:  size + 'px',
        height: size + 'px',
        animationDuration:  (3 + Math.random() * 5) + 's',
        animationDelay:    -(Math.random() * 8) + 's',
      });
      stars.appendChild(star);
    }
    canvas0.appendChild(stars);
  }

  // ─── Desert Depth Lines ───────────────────────────────────
  function buildDepthLines() {
    const canvas2 = document.getElementById('canvas-2');
    if (!canvas2) return;
    const depthLines = document.createElement('div');
    depthLines.className = 'depth-lines';

    for (let i = 0; i < 12; i++) {
      const line = document.createElement('div');
      line.className = 'depth-line';
      Object.assign(line.style, {
        bottom:          (35 + i * 3) + '%',
        left:            '-5%',
        right:           '-5%',
        animationDuration:  (4 + i * 0.5) + 's',
        animationDelay:    -(i * 0.4) + 's',
      });
      depthLines.appendChild(line);
    }
    canvas2.appendChild(depthLines);
  }

  // ─── Respect prefers-reduced-motion ──────────────────────
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ─── Bind All Events ─────────────────────────────────────
  function bindEvents() {
    // Scroll wheel
    window.addEventListener('wheel', onWheel, { passive: false });

    // Touch
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend',   onTouchEnd,   { passive: true });

    // Keyboard
    window.addEventListener('keydown', onKeydown);

    // Cursor
    window.addEventListener('mousemove', onMouseMove);

    // Nav dots
    navDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        goToPhase(parseInt(dot.dataset.phase));
      });
    });

    // Resize
    window.addEventListener('resize', onResize);
  }

  function onResize() {
    // Nothing to recalculate for now — CSS handles responsive
  }

  // ─── Ripple Effect on Click ───────────────────────────────
  document.addEventListener('click', (e) => {
    const ripple = document.createElement('div');
    Object.assign(ripple.style, {
      position:      'fixed',
      left:          e.clientX + 'px',
      top:           e.clientY + 'px',
      width:         '6px',
      height:        '6px',
      borderRadius:  '50%',
      background:    'rgba(255,255,255,0.4)',
      transform:     'translate(-50%, -50%) scale(0)',
      pointerEvents: 'none',
      zIndex:        '9998',
      animation:     'ripple-expand 0.6s ease-out forwards',
    });

    if (!document.getElementById('ripple-keyframes')) {
      const style = document.createElement('style');
      style.id = 'ripple-keyframes';
      style.textContent = `
        @keyframes ripple-expand {
          to { transform: translate(-50%, -50%) scale(20); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
  });

  // ─── Ambient Pulse on Phase Change ───────────────────────
  function phaseGlowPulse(index) {
    const glows = ['var(--p1-glow)', 'var(--p2-glow)', 'var(--p3-glow)', 'var(--p4-glow)'];
    document.documentElement.style.setProperty('--current-glow', glows[index]);
  }

  // ─── Override goToPhase to include glow ──────────────────
  const _origGoto = goToPhase;

  // ─── Start ────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
