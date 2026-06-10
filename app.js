/* ============================================================
   PalmX — app.js
   ============================================================ */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isSmallScreen = window.innerWidth < 640;

  /* ============================================================
     1. BOOT SEQUENCE
     ============================================================ */
  const boot = document.getElementById('boot');
  const bootFill = document.getElementById('bootFill');
  const bootText = document.getElementById('bootText');

  if (boot) {
    requestAnimationFrame(() => {
      if (bootFill) bootFill.style.width = '100%';
    });

    const bootStates = ['INITIALIZING', 'LOADING MODULES', 'SYSTEMS ONLINE'];
    let bIdx = 0;
    const bootInterval = setInterval(() => {
      bIdx = (bIdx + 1) % bootStates.length;
      if (bootText) bootText.textContent = bootStates[bIdx];
      if (bIdx === bootStates.length - 1) clearInterval(bootInterval);
    }, 500);

    setTimeout(() => {
      boot.classList.add('hidden');
      setTimeout(() => boot.remove(), 700);
    }, prefersReducedMotion ? 300 : 1700);
  }

  /* ============================================================
     2. PARTICLE CONSTELLATION (WebGL-free canvas)
     ============================================================ */
  const canvas = document.getElementById('particles');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let particles = [];
    let mx = -9999, my = -9999;
    let w, h, dpr;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.scale(dpr, dpr);

      const targetCount = isSmallScreen ? 35 : Math.min(80, Math.floor((w * h) / 22000));
      particles = [];
      for (let i = 0; i < targetCount; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.2 + 0.4
        });
      }
    }
    resize();
    window.addEventListener('resize', resize);

    if (isFinePointer) {
      window.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
      });
      window.addEventListener('mouseleave', () => { mx = -9999; my = -9999; });
    }

    const MAX_DIST = isSmallScreen ? 90 : 140;
    const MOUSE_DIST = 180;

    function draw() {
      ctx.clearRect(0, 0, w, h);

      // Update positions
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        // Subtle mouse repulsion
        if (mx > 0) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < MOUSE_DIST && d > 0) {
            const force = (1 - d / MOUSE_DIST) * 0.6;
            p.x += (dx / d) * force;
            p.y += (dy / d) * force;
          }
        }

        // Bounce off edges
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h, p.y));
      }

      // Connections
      ctx.strokeStyle = 'rgba(46, 230, 133, 0.4)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < MAX_DIST) {
            const alpha = (1 - d / MAX_DIST) * 0.4;
            ctx.strokeStyle = `rgba(46, 230, 133, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Nodes
      for (const p of particles) {
        // Mouse proximity glow
        let glow = 0;
        if (mx > 0) {
          const dx = p.x - mx, dy = p.y - my;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < MOUSE_DIST) glow = 1 - d / MOUSE_DIST;
        }
        ctx.fillStyle = `rgba(46, 230, 133, ${0.6 + glow * 0.4})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + glow * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }
    draw();
  }

  /* ============================================================
     3. CUSTOM CURSOR (desktop only)
     ============================================================ */
  if (isFinePointer && !prefersReducedMotion) {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    const aurora = document.getElementById('aurora');

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my, ax = mx, ay = my;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.left = mx + 'px';
      dot.style.top = my + 'px';
    });

    function tick() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';

      ax += (mx - ax) * 0.05;
      ay += (my - ay) * 0.05;
      aurora.style.left = ax + 'px';
      aurora.style.top = ay + 'px';

      requestAnimationFrame(tick);
    }
    tick();

    document.querySelectorAll('[data-hover]').forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });
    window.addEventListener('mousedown', () => ring.classList.add('click'));
    window.addEventListener('mouseup', () => ring.classList.remove('click'));
  }

  /* ============================================================
     4. MAGNETIC BUTTONS
     ============================================================ */
  if (isFinePointer && !prefersReducedMotion) {
    document.querySelectorAll('.magnetic').forEach(btn => {
      const strength = 22;

      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = (e.clientX - cx) / (r.width / 2);
        const dy = (e.clientY - cy) / (r.height / 2);
        btn.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0, 0)';
      });
    });
  }

  /* ============================================================
     5. 3D TILT CARDS (capability pillars)
     ============================================================ */
  if (isFinePointer && !prefersReducedMotion) {
    document.querySelectorAll('.tilt-card').forEach(card => {
      const inner = card.querySelector('.pillar-inner');
      if (!inner) return;

      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;

        // Radial spotlight position
        card.style.setProperty('--mx', (x * 100) + '%');
        card.style.setProperty('--my', (y * 100) + '%');

        // 3D tilt
        const tiltX = (y - 0.5) * -8;
        const tiltY = (x - 0.5) * 8;
        inner.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
      });

      card.addEventListener('mouseleave', () => {
        inner.style.transform = 'rotateX(0) rotateY(0)';
      });
    });
  } else {
    // Mobile: keep the radial hover working with touch
    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('touchstart', (e) => {
        const r = card.getBoundingClientRect();
        const t = e.touches[0];
        card.style.setProperty('--mx', ((t.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((t.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  /* ============================================================
     6. HERO LOGO PARALLAX (desktop)
     ============================================================ */
  const heroLogo = document.getElementById('heroLogo');
  if (heroLogo && isFinePointer && !prefersReducedMotion) {
    window.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 14;
      const y = (e.clientY / window.innerHeight - 0.5) * 14;
      heroLogo.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  /* ============================================================
     7. MOBILE NAV TOGGLE
     ============================================================ */
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    const openNav = () => {
      navLinks.classList.add('open');
      navToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    };
    const closeNav = () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };

    navToggle.addEventListener('click', () => {
      navLinks.classList.contains('open') ? closeNav() : openNav();
    });

    // Tapping a link closes the menu...
    // ...and tapping anywhere else on the open overlay (the empty space)
    // dismisses it too — no need to pick a destination.
    navLinks.addEventListener('click', (e) => {
      if (e.target.closest('a') || e.target === navLinks || e.target.tagName === 'LI') {
        closeNav();
      }
    });

    // Escape key also closes it.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) closeNav();
    });
  }

  /* ============================================================
     8. SCAN RAIL (right-side scroll indicator)
     ============================================================ */
  const scanBead = document.getElementById('scanBead');
  if (scanBead) {
    function updateScanBead() {
      const scrollPct = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
      const clamped = Math.max(0, Math.min(1, scrollPct));
      scanBead.style.top = (clamped * 100) + 'vh';
    }
    window.addEventListener('scroll', updateScanBead, { passive: true });
    updateScanBead();
  }

  /* ============================================================
     9. SCROLL REVEAL
     ============================================================ */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ============================================================
     10. METRIC COUNT-UP
     ============================================================ */
  const metricObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const el = e.target;
        const target = parseInt(el.dataset.count, 10);
        const duration = 1800;
        const start = performance.now();

        const tickCount = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = Math.floor(eased * target);
          el.textContent = target >= 1000 ? val.toLocaleString() : val;
          if (t < 1) {
            requestAnimationFrame(tickCount);
          } else {
            if (target === 99) el.textContent = '99';
            else if (target >= 1000) el.textContent = '2,400+';
            else if (target === 48) el.textContent = '48';
            else if (target === 160) el.textContent = '160+';
          }
        };
        requestAnimationFrame(tickCount);
        metricObserver.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-count]').forEach(el => metricObserver.observe(el));

  /* ============================================================
     11. TERMINAL TYPING
     ============================================================ */
  const termLines = [
    { type: 'comment', text: '# palmx — engagement #042 / multi-disciplinary delivery' },
    { type: 'blank' },
    { type: 'cmd', prompt: '$', text: 'palmx pentest --target client.corp' },
    { type: 'out', text: '→ enumerating attack surface...' },
    { type: 'warn', text: '⚠ chained finding: auth bypass → RCE → domain admin' },
    { type: 'ok', text: '✓ 11 findings  |  3 critical  |  remediation included' },
    { type: 'blank' },
    { type: 'cmd', prompt: '$', text: 'palmx ai build --pipeline rag-agent' },
    { type: 'out', text: '→ training run · ckpt-04 · eval@1024' },
    { type: 'info', text: '→ accuracy 0.94  |  latency 11.8ms  |  jailbreak-resist 0.98' },
    { type: 'ok', text: '✓ model promoted to production' },
    { type: 'blank' },
    { type: 'cmd', prompt: '$', text: 'palmx ship --service platform-api --env prod' },
    { type: 'out', text: '→ migrations applied  |  health checks green' },
    { type: 'out', text: '→ canary 5% → 25% → 100%' },
    { type: 'ok', text: '✓ deployed in 47s  |  zero downtime' }
  ];

  const termBody = document.getElementById('terminalBody');
  let termStarted = false;

  if (termBody) {
    const termObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting && !termStarted) {
          termStarted = true;
          typeTerminal();
          termObserver.disconnect();
        }
      });
    }, { threshold: 0.3 });
    termObserver.observe(document.querySelector('.terminal'));
  }

  function typeTerminal() {
    let lineIdx = 0;

    function nextLine() {
      if (lineIdx >= termLines.length) {
        const cur = document.createElement('span');
        cur.className = 'cursor-blink';
        termBody.appendChild(cur);
        return;
      }
      const line = termLines[lineIdx];
      const el = document.createElement('span');
      el.className = 'term-line';

      if (line.type === 'blank') {
        el.innerHTML = '&nbsp;';
        termBody.appendChild(el);
        lineIdx++;
        setTimeout(nextLine, 80);
        return;
      }

      let prefix = '';
      let cls = 'term-out';
      if (line.type === 'comment') cls = 'term-comment';
      else if (line.type === 'cmd') { prefix = `<span class="term-prompt">${line.prompt}</span> `; cls = 'term-cmd'; }
      else if (line.type === 'ok') cls = 'term-ok';
      else if (line.type === 'warn') cls = 'term-warn';
      else if (line.type === 'crit') cls = 'term-crit';
      else if (line.type === 'info') cls = 'term-info';

      el.innerHTML = prefix + `<span class="${cls}"></span>`;
      termBody.appendChild(el);
      const target = el.querySelector(`.${cls}`);

      let charIdx = 0;
      const speed = line.type === 'cmd' ? 20 : 6;

      function typeChar() {
        if (charIdx >= line.text.length) {
          lineIdx++;
          setTimeout(nextLine, line.type === 'cmd' ? 280 : 90);
          return;
        }
        target.textContent += line.text[charIdx];
        charIdx++;
        setTimeout(typeChar, speed);
      }
      typeChar();
    }
    nextLine();
  }

  /* ============================================================
     12. SHOWCASE — capability switcher
     ============================================================ */
  const showcaseData = [
    {
      tagline: 'Offensive security',
      title: 'Find the gaps. <em>Close them.</em>',
      body: 'Methodical, evidence-driven testing across the surfaces that matter — networks, applications, cloud, and people. We don\'t ship reports; we ship reproducible findings your engineers can fix the same day.',
      stats: [
        { val: '~4 days', label: 'Avg engagement' },
        { val: '100%', label: 'Retest included' },
        { val: '11 avg', label: 'Findings / engagement' }
      ]
    },
    {
      tagline: 'Applied intelligence',
      title: 'Models that <em>ship</em>. And hold.',
      body: 'We design, build, and red-team AI systems — from RAG pipelines and agents to bespoke fine-tunes. Every model gets an eval harness; every deployment gets a safety review. Capability and trust, in the same release.',
      stats: [
        { val: '~12ms', label: 'Inference latency' },
        { val: '48', label: 'Models in production' },
        { val: '0.98', label: 'Avg jailbreak resistance' }
      ]
    },
    {
      tagline: 'Product engineering',
      title: 'Shipped. <em>Maintained.</em> Trusted.',
      body: 'Full-stack engineering across web, mobile, and backend — designed secure-by-default, instrumented from day one, and built to outlast the brief. We don\'t hand over a repo and disappear.',
      stats: [
        { val: '47s', label: 'Avg deploy time' },
        { val: '160+', label: 'Shipped projects' },
        { val: '99.99%', label: 'Production uptime' }
      ]
    }
  ];

  const showcase = document.querySelector('.showcase');
  const tabs = document.querySelectorAll('.showcase-tab');
  const tabIndicator = document.getElementById('tabIndicator');
  const visuals = document.querySelectorAll('.visual');
  const infoNum = document.getElementById('infoNum');
  const infoTagline = document.getElementById('infoTagline');
  const infoTitle = document.getElementById('infoTitle');
  const infoBody = document.getElementById('infoBody');
  const stat1 = document.getElementById('stat1');
  const stat2 = document.getElementById('stat2');
  const stat3 = document.getElementById('stat3');
  const statL1 = document.getElementById('statL1');
  const statL2 = document.getElementById('statL2');
  const statL3 = document.getElementById('statL3');
  const cycleFill = document.getElementById('cycleFill');

  let activeIdx = 0;
  let cycleTimer = null;
  let cycleStart = 0;
  const CYCLE_DURATION = 6000;
  let userControlled = false;

  function setActive(idx, fromUser = false) {
    if (idx === activeIdx && !fromUser) return;
    activeIdx = idx;
    const data = showcaseData[idx];

    tabs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (tabIndicator) {
      if (window.innerWidth > 640) {
        tabIndicator.style.transform = `translateX(${idx * 100}%)`;
      } else {
        tabIndicator.style.transform = `translateY(${idx * 100}%)`;
      }
    }

    visuals.forEach((v, i) => {
      v.classList.toggle('active', i === idx);
    });

    const infoBlock = document.querySelector('.stage-info');
    if (infoBlock) {
      infoBlock.classList.remove('info-fade');
      void infoBlock.offsetWidth;
      infoBlock.classList.add('info-fade');
    }

    if (infoNum) infoNum.textContent = String(idx + 1).padStart(2, '0');
    if (infoTagline) infoTagline.textContent = data.tagline;
    if (infoTitle) infoTitle.innerHTML = data.title;
    if (infoBody) infoBody.textContent = data.body;
    if (stat1) stat1.textContent = data.stats[0].val;
    if (stat2) stat2.textContent = data.stats[1].val;
    if (stat3) stat3.textContent = data.stats[2].val;
    if (statL1) statL1.textContent = data.stats[0].label;
    if (statL2) statL2.textContent = data.stats[1].label;
    if (statL3) statL3.textContent = data.stats[2].label;

    if (fromUser) {
      userControlled = true;
      stopCycle();
      setTimeout(() => {
        if (userControlled) {
          userControlled = false;
          startCycle();
        }
      }, 12000);
    }
  }

  function startCycle() {
    if (prefersReducedMotion) return;
    stopCycle();
    cycleStart = performance.now();

    function step(now) {
      const elapsed = now - cycleStart;
      const t = Math.min(1, elapsed / CYCLE_DURATION);
      if (cycleFill) cycleFill.style.width = (t * 100) + '%';

      if (t >= 1) {
        const next = (activeIdx + 1) % showcaseData.length;
        setActive(next);
        cycleStart = performance.now();
      }
      cycleTimer = requestAnimationFrame(step);
    }
    cycleTimer = requestAnimationFrame(step);
  }

  function stopCycle() {
    if (cycleTimer) cancelAnimationFrame(cycleTimer);
    cycleTimer = null;
    if (cycleFill) cycleFill.style.width = '0%';
  }

  tabs.forEach(t => {
    t.addEventListener('click', () => {
      const idx = parseInt(t.dataset.index, 10);
      setActive(idx, true);
    });
  });

  window.addEventListener('resize', () => {
    if (tabIndicator) {
      if (window.innerWidth > 640) {
        tabIndicator.style.transform = `translateX(${activeIdx * 100}%)`;
      } else {
        tabIndicator.style.transform = `translateY(${activeIdx * 100}%)`;
      }
    }
  });

  if (showcase) {
    const scObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting && !userControlled) {
          startCycle();
        } else if (!e.isIntersecting) {
          stopCycle();
        }
      });
    }, { threshold: 0.3 });
    scObs.observe(showcase);
  }

  setActive(0);

  /* ============================================================
     13. THREAT PULSE — live ops widget
     ============================================================ */
  const tpKey = document.getElementById('tpKey');
  const tpVal = document.getElementById('tpVal');
  const tpStatus = document.getElementById('tpStatus');
  const tpTime = document.getElementById('tpTime');
  const tpStream = document.querySelector('.tp-stream');
  const tpBars = document.getElementById('tpBars');

  if (tpKey && tpVal && tpStatus && tpTime) {

    // Believable rotating feed across all three disciplines
    const tpFeed = [
      { key: 'THREAT FEED',    val: 'NOMINAL',     status: '— 14 scans / hr · 0 incidents' },
      { key: 'AI MODELS',      val: '48 ACTIVE',   status: '— 11.8ms avg · 0.98 robustness' },
      { key: 'DEPLOYS',        val: '3 SHIPPED',   status: '— platform-api · 47s · canary green' },
      { key: 'PENTEST QUEUE',  val: 'ENGAGED',     status: '— 2 active · 1 retest pending' },
      { key: 'RAG PIPELINE',   val: 'INDEXING',    status: '— 12.4k docs · 94% recall' },
      { key: 'INFRASTRUCTURE', val: 'STABLE',      status: '— 99.99% uptime · 0 alerts' },
      { key: 'RED TEAM',       val: 'OPERATING',   status: '— social vector · phase 2' },
      { key: 'EVAL HARNESS',   val: 'PASS',        status: '— jailbreak-v3 · 247/250' }
    ];

    let tpIdx = 0;

    function updateTpTime() {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      tpTime.textContent = `${hh}:${mm}:${ss}`;
    }
    updateTpTime();
    setInterval(updateTpTime, 1000);

    function swapFeed() {
      tpIdx = (tpIdx + 1) % tpFeed.length;
      const entry = tpFeed[tpIdx];

      if (tpStream) tpStream.classList.add('swapping');

      setTimeout(() => {
        tpKey.textContent = entry.key;
        tpVal.textContent = entry.val;
        tpStatus.textContent = entry.status;
        if (tpStream) tpStream.classList.remove('swapping');
      }, 300);
    }

    // Initial entry
    setTimeout(() => {
      const entry = tpFeed[0];
      tpKey.textContent = entry.key;
      tpVal.textContent = entry.val;
      tpStatus.textContent = entry.status;
    }, 1700);

    if (!prefersReducedMotion) {
      setInterval(swapFeed, 3500);
    }

    // Animated bars — pseudo-random walk
    if (tpBars && !prefersReducedMotion) {
      const bars = tpBars.querySelectorAll('span');
      const targets = Array.from(bars).map(() => Math.random() * 80 + 15);

      function tickBars() {
        bars.forEach((bar, i) => {
          // Random walk: each bar drifts toward a new target
          targets[i] += (Math.random() - 0.5) * 30;
          targets[i] = Math.max(15, Math.min(95, targets[i]));
          bar.style.height = targets[i] + '%';
        });
      }
      tickBars();
      setInterval(tickBars, 900);
    }
  }

  /* ============================================================
     14. DISCOVERY-CALL POPUP  +  EMAIL
     ============================================================ */
  const callModal = document.getElementById('callModal');
  const bookCallBtn = document.getElementById('bookCallBtn');
  const emailBtn = document.getElementById('emailBtn');
  const PHONE_DISPLAY = '0571682789';
  const EMAIL = 'pxt@palmxthechnology.sa';

  if (callModal && bookCallBtn) {
    const openModal = () => {
      callModal.classList.add('open');
      callModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    const closeModal = () => {
      callModal.classList.remove('open');
      callModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    bookCallBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });

    // Close on backdrop tap or the X button.
    callModal.querySelectorAll('[data-close], #callModalClose').forEach(el => {
      el.addEventListener('click', closeModal);
    });
    // Close on Escape.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && callModal.classList.contains('open')) closeModal();
    });

    // "Call now" fires the tel: link; close the popup after it hands off.
    const callNow = document.getElementById('callNow');
    if (callNow) callNow.addEventListener('click', () => setTimeout(closeModal, 300));

    // Copy the number to the clipboard with a fallback for non-secure contexts.
    const copyBtn = document.getElementById('copyPhone');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const original = copyBtn.textContent;
        try {
          await navigator.clipboard.writeText(PHONE_DISPLAY);
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = PHONE_DISPLAY;
          ta.style.cssText = 'position:fixed;opacity:0;';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (e2) {}
          document.body.removeChild(ta);
        }
        copyBtn.textContent = 'Copied \u2713';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.textContent = original;
          copyBtn.classList.remove('copied');
        }, 1800);
      });
    }
  }

  // Email button — reliably open the mail composer addressed to PalmX.
  if (emailBtn) {
    emailBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Discovery call \u2014 PalmX');
    });
  }

})();
