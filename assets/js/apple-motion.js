/* ============================================================================
   Quantro ABS — Apple-Grade Cursor & Mouse Interaction Engine
   1. Adaptive Frosted Magnetic Cursor (iPadOS-style, auto-adapts to dark/light)
   2. Magnetic Button Pull Physics (spring return)
   3. Apple Card 3D Tilt & Specular Sheen on Cards & Promo Tiles
   4. Hero Interactive Spring-Physics Dot Field Canvas (repels & glows on mouse)
   ============================================================================ */
(function () {
  'use strict';

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer =
    window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  if (prefersReduced) return;

  /* ===== 1. ADAPTIVE FROSTED MAGNETIC POINTER ===== */
  function initAppleCursor() {
    if (!hasFinePointer) return;

    const ring = document.createElement('div');
    ring.id = 'apple-cursor-ring';
    ring.setAttribute('aria-hidden', 'true');

    const dot = document.createElement('div');
    dot.id = 'apple-cursor-dot';
    dot.setAttribute('aria-hidden', 'true');

    document.body.appendChild(ring);
    document.body.appendChild(dot);

    let mx = -200, my = -200;
    let rx = -200, ry = -200;
    let visible = false;
    let isHover = false;
    let isDown = false;
    let isDark = false;

    const INTERACTIVE_SEL =
      'a, button, [role="button"], input, select, textarea, .apple-utility-card, .ilan-card, .profil-card, .mentor-kart, .proje-kart';

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        ring.classList.add('visible');
        dot.classList.add('visible');
      }
      const target = e.target && e.target.closest ? e.target : null;
      const hoverEl = target ? target.closest(INTERACTIVE_SEL) : null;
      const darkEl = target ? target.closest('.apple-dark, .apple-dark-alt') : null;

      isHover = Boolean(hoverEl);
      isDark = Boolean(darkEl);

      ring.classList.toggle('hover', isHover);
      ring.classList.toggle('on-dark', isDark);
      dot.classList.toggle('hover', isHover);
      dot.classList.toggle('on-dark', isDark);
    }, { passive: true });

    window.addEventListener('mousedown', () => {
      isDown = true;
      ring.classList.add('down');
      dot.classList.add('down');
    }, { passive: true });

    window.addEventListener('mouseup', () => {
      isDown = false;
      ring.classList.remove('down');
      dot.classList.remove('down');
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      visible = false;
      ring.classList.remove('visible');
      dot.classList.remove('visible');
    });

    function tick() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${isDown ? 0.82 : isHover ? 1.55 : 1})`;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%) scale(${isDown ? 0.65 : isHover ? 0.5 : 1})`;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ===== 2. MAGNETIC PULL BUTTONS ===== */
  function initMagneticButtons() {
    if (!hasFinePointer) return;
    const btns = document.querySelectorAll('.apple-pill-primary, .apple-pill-outline, .btn-primary, .btn-secondary');
    btns.forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ===== 3. SPECULAR SHEEN & 3D TILT ON TILES & CARDS ===== */
  function initTileAndCardPhysics() {
    if (!hasFinePointer) return;

    // Specular spotlight + micro-parallax on full-bleed Apple tiles
    document.querySelectorAll('.apple-hero-tile, .apple-promo-tile').forEach((tile) => {
      tile.addEventListener('mousemove', (e) => {
        const r = tile.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        tile.style.setProperty('--mx', x + 'px');
        tile.style.setProperty('--my', y + 'px');

        const nx = (x / r.width - 0.5) * 2;
        const ny = (y / r.height - 0.5) * 2;
        const inner = tile.querySelector('.apple-tile-inner');
        if (inner) {
          inner.style.transform = `translate3d(${(nx * 6).toFixed(1)}px, ${(ny * 5).toFixed(1)}px, 0)`;
        }
      }, { passive: true });

      tile.addEventListener('mouseleave', () => {
        const inner = tile.querySelector('.apple-tile-inner');
        if (inner) inner.style.transform = '';
      });
    });

    // Smooth Apple Card 3D tilt + glare on utility cards
    document.querySelectorAll('.apple-utility-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const rx = ((y / r.height) - 0.5) * -9;
        const ry = ((x / r.width) - 0.5) * 9;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ===== 4. INTERACTIVE SPRING-PHYSICS DOT FIELD CANVAS ===== */
  function initInteractiveCanvases() {
    const canvases = document.querySelectorAll('.apple-interactive-canvas');
    if (!canvases.length) return;

    canvases.forEach((canvas) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const isDark = canvas.dataset.theme === 'dark';

      let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
      let points = [];
      const mouse = { x: -9999, y: -9999, active: false };

      function resize() {
        const rect = parent.getBoundingClientRect();
        w = Math.max(1, Math.floor(rect.width));
        h = Math.max(1, Math.floor(rect.height));
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const gap = w < 640 ? 34 : 38;
        points = [];
        for (let y = gap * 0.6; y < h; y += gap) {
          for (let x = gap * 0.6; x < w; x += gap) {
            points.push({ ox: x, oy: y, x, y, vx: 0, vy: 0 });
          }
        }
      }

      parent.addEventListener('mousemove', (e) => {
        const r = parent.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
        mouse.active = true;
      }, { passive: true });

      parent.addEventListener('mouseleave', () => {
        mouse.active = false;
      });

      window.addEventListener('resize', resize, { passive: true });
      resize();

      const RADIUS = 155;
      const BASE_COLOR = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(29,29,31,0.11)';

      function draw() {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          let prox = 0;

          if (mouse.active) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < RADIUS && dist > 0.01) {
              prox = 1 - dist / RADIUS;
              const force = prox * prox * 5.2;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          // Spring back to origin
          p.vx += (p.ox - p.x) * 0.09;
          p.vy += (p.oy - p.y) * 0.09;
          p.vx *= 0.8;
          p.vy *= 0.8;
          p.x += p.vx;
          p.y += p.vy;

          const size = 1.35 + prox * 2.1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          if (prox > 0.05) {
            ctx.fillStyle = isDark
              ? `rgba(41, 151, 255, ${(0.22 + prox * 0.72).toFixed(2)})`
              : `rgba(0, 113, 227, ${(0.18 + prox * 0.7).toFixed(2)})`;
          } else {
            ctx.fillStyle = BASE_COLOR;
          }
          ctx.fill();
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAppleCursor();
    initMagneticButtons();
    initTileAndCardPhysics();
    initInteractiveCanvases();
  });
})();
