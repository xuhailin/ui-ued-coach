// The catalogue uses posters. The study page and detail view mount interactive previews.
(() => {
  'use strict';
  const registry = window.MotionEffects;
  const button = (action, label, attrs = '') =>
    `<button type="button" data-ci="${action}" ${attrs}>${label}</button>`;
  const mark = (seed) => (Math.sin(seed * 923.9 + 19.3) * 10000 % 1 + 1) % 1;

  function firstLook(root, on, reduced, preview) {
    let timer = 0;
    let finished = false;
    let restore;
    function stop() {
      clearTimeout(timer);
      timer = 0;
      restore?.();
      restore = undefined;
    }
    function takeControl() {
      finished = true;
      restore = undefined;
      stop();
    }
    on(root, 'pointerdown', takeControl, { capture: true });
    on(root, 'keydown', takeControl, { capture: true });
    on(root, 'focusin', takeControl);
    on(reduced, 'change', () => { if (reduced.matches) stop(); });
    return {
      start() {
        if (finished || timer || reduced.matches) return;
        timer = setTimeout(() => {
          finished = true;
          timer = 0;
          restore = preview();
          if (restore) timer = setTimeout(stop, 1600);
        }, 260);
      },
      stop
    };
  }

  function register(key, render, bind) {
    function frame(modal) {
      const { art, controls = '' } = render(modal);
      return `<div class="ci-frame ci-${key} ${modal ? 'ci-detail' : 'ci-poster'}" ${modal ? '' : 'aria-hidden="true"'}>
        <div class="ci-work">${art}</div>${modal && controls ? `<div class="ci-controls">${controls}</div>` : ''}
      </div>`;
    }
    registry.register('coco_' + key, {
      card: () => frame(false),
      modal: () => frame(true),
      init(stage, { isModal, prefersReducedMotion }) {
        const root = stage.querySelector('.ci-frame');
        if (!root) return;
        const controller = new AbortController();
        const on = (node, type, handler, opts = {}) =>
          node.addEventListener(type, handler, { ...opts, signal: controller.signal });
        const handle = isModal && bind ? bind(root, on, prefersReducedMotion) : null;
        const introduction = stage.matches('.study-stage') && handle?.preview
          ? firstLook(root, on, prefersReducedMotion, handle.preview)
          : null;
        function stop() {
          root.classList.remove('ci-active');
          introduction?.stop();
          handle?.stop?.();
        }
        return {
          start() { root.classList.add('ci-active'); handle?.start?.(); introduction?.start(); },
          stop,
          destroy() { controller.abort(); stop(); handle?.destroy?.(); }
        };
      }
    });
  }

  function canvasSurface(root) {
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    return { ctx, fit() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return [w, h];
    } };
  }

  const stars = Array.from({ length: 84 }, (_, i) => ({
    angle: Math.PI * 2 * mark(i + 4), phase: mark(i + 95), weight: .35 + mark(i + 162)
  }));
  function linePoints(star, phase, width, height, speed) {
    const radius = Math.pow(phase, 2.1) * Math.hypot(width, height) * .56;
    const tail = radius / (1.08 + phase * phase * (.11 + speed * .3));
    const dx = Math.cos(star.angle), dy = Math.sin(star.angle);
    return [width * .48 + dx * tail, height * .48 + dy * tail,
      width * .48 + dx * radius, height * .48 + dy * radius];
  }
  register('warp', modal => ({
    art: modal ? '<canvas aria-hidden="true"></canvas><div class="ci-warp-gate"></div>' :
      `<svg viewBox="0 0 280 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${stars.map(s => {
        const [x1,y1,x2,y2] = linePoints(s, s.phase, 280, 140, 2.4);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" opacity="${s.phase}" />`;
      }).join('')}</svg><div class="ci-warp-gate"></div>`,
    controls: `<span>滚动预览区可以提速</span>${button('boost','加速 ↗')}`
  }), (root, on, reduced) => {
    const surface = canvasSurface(root);
    let raf = 0, last = 0, travel = 0, boost = 0, running = false;
    function draw(ts) {
      raf = 0;
      const dt = Math.min(50, ts - (last || ts)) / 1000;
      last = ts;
      travel += dt * (.055 + boost * .23);
      boost *= Math.exp(-dt * 2.1);
      const [w,h] = surface.fit(), { ctx } = surface;
      for (const s of stars) {
        const p = (s.phase + travel) % 1;
        const [x1,y1,x2,y2] = linePoints(s, p, w, h, reduced.matches ? .35 : boost);
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
        ctx.strokeStyle = `rgba(159, 225, 235,${.15 + .8 * p})`;
        ctx.lineWidth = .45 + s.weight * p;
        ctx.stroke();
      }
      if (running && !reduced.matches) raf = requestAnimationFrame(draw);
    }
    function kick() {
      boost = Math.min(3, boost + 1.75);
      if (reduced.matches) { travel += .12; draw(performance.now()); }
    }
    on(root, 'wheel', kick, { passive: true });
    on(root.querySelector('[data-ci=boost]'), 'click', kick);
    const refresh = () => { cancelAnimationFrame(raf); if (running) draw(performance.now()); };
    const ro = new ResizeObserver(refresh); ro.observe(root);
    on(reduced, 'change', refresh);
    return { start() { if (!running) { running = true; last = 0; draw(performance.now()); } },
      stop() { running = false; cancelAnimationFrame(raf); }, destroy() { ro.disconnect(); } };
  });

  const nodes = ['字阶', '留白', '色相', '对齐', '反馈', '节奏'];
  const traces = nodes.map((name,i) => {
    const side = i < 3 ? -1 : 1, row = i % 3, sy = 76 + (row - 1) * 9;
    const y = 34 + row * 42, x = 150 + side * 92;
    const d = `M${150 + side * 20} ${sy} H${150 + side * 36} L${150 + side * (36 + Math.abs(sy-y))} ${y} H${x}`;
    return `<path class="ci-wire" d="${d}"/><path class="ci-charge" pathLength="100" d="${d}"/>
      <circle cx="${x}" cy="${y}" r="2.6"/><text x="${x + side * 8}" y="${y + 3.8}" text-anchor="${side < 0 ? 'end' : 'start'}">${name}</text>`;
  }).join('');
  register('circuit', modal => ({
    art: `<div class="ci-board"><svg viewBox="0 0 300 152" aria-hidden="true">${traces}</svg>
      ${modal ? button('send','信号','class="ci-chip" aria-label="从芯片发送信号"') : '<b class="ci-chip">信号</b>'}</div>`,
    controls: '<span>点击中央芯片，沿线观察六个节点</span><output aria-live="polite">待发</output>'
  }), (root, on, reduced) => {
    let count = 0;
    const paths = [...root.querySelectorAll('.ci-charge')], contacts = [...root.querySelectorAll('.ci-board circle')];
    const clear = () => [...paths, ...contacts].forEach(el => el.getAnimations().forEach(a => a.cancel()));
    on(reduced, 'change', () => { if (reduced.matches) clear(); });
    function pulse() {
      clear();
      if (reduced.matches) return;
      for (const p of paths) {
        p.animate([
          { strokeDashoffset: 18, opacity: 0 },
          { strokeDashoffset: 6, opacity: 1, offset: .12 },
          { strokeDashoffset: -100, opacity: .95, offset: .88 },
          { strokeDashoffset: -112, opacity: 0 }
        ], { duration: 780, easing: 'linear' });
      }
      contacts.forEach(node => node.animate([
        { strokeWidth: 0, stroke: '#e1ffa2' }, { strokeWidth: 4, stroke: '#a2e49a' },
        { strokeWidth: 0, stroke: 'transparent' }
      ], { duration: 300, delay: 610 }));
    }
    on(root.querySelector('[data-ci=send]'), 'click', () => {
      root.querySelector('output').value = `已发送 ${++count}`;
      pulse();
    });
    return { preview: pulse, stop: clear };
  });

  register('burst', modal => ({
    art: `<div class="ci-burst-grid"></div><div class="ci-burst-target"></div>
      ${modal ? button('burst', '打点', 'class="ci-burst-key"') : '<b class="ci-burst-key">打点</b>'}
      ${modal ? '<canvas aria-hidden="true"></canvas>' : ''}`,
    controls: '<span>连续点击打点，观察波纹叠加</span><output aria-live="polite">00</output>'
  }), (root, on, reduced) => {
    const surface = canvasSurface(root), waves = [];
    let raf = 0, count = 0;
    function paint(ts) {
      raf = 0;
      const [w,h] = surface.fit(), { ctx } = surface;
      while (waves.length && ts - waves[0].t >= 650) waves.shift();
      for (const wave of waves) {
        const u = Math.max(0, (ts - wave.t) / 650), ease = 1 - (1 - u) ** 2;
        const radius = Math.min(w, h) * .38;
        ctx.strokeStyle = `rgba(246, 193, 126, ${(1-u)**1.4})`;
        ctx.lineWidth = 1.2;
        for (const ratio of [.74, 1]) {
          ctx.beginPath(); ctx.arc(w/2, h/2, 27 + radius * ease * ratio, 0, 2*Math.PI); ctx.stroke();
        }
        for (let i=0;i<26;i++) {
          const a = wave.n + i * Math.PI * 2 / 26 + mark(i) * .06;
          const r = 24 + radius * (.6 + mark(i + 55)*.7) * ease;
          const s = r + 9 * (1-u);
          ctx.beginPath();
          ctx.moveTo(w/2 + Math.cos(a)*r, h/2 + Math.sin(a)*r);
          ctx.lineTo(w/2 + Math.cos(a)*s, h/2 + Math.sin(a)*s);
          ctx.stroke();
        }
      }
      if (waves.length) raf = requestAnimationFrame(paint);
    }
    function clear() { cancelAnimationFrame(raf); raf = 0; waves.length = 0; surface.fit(); }
    on(reduced, 'change', () => { if (reduced.matches) clear(); });
    function burst() {
      if (reduced.matches) return;
      if (waves.length >= 16) waves.shift();
      waves.push({ t: performance.now(), n: count * .4 });
      if (!raf) raf = requestAnimationFrame(paint);
    }
    on(root.querySelector('[data-ci=burst]'), 'click', () => {
      root.querySelector('output').value = String(++count).padStart(2, '0');
      burst();
    });
    return { preview: burst, stop: clear };
  });

  register('glass', modal => ({
    art: `<div class="ci-glass-orbit"></div><div class="ci-glass-slip"><b>Aa</b><div><i></i> 光学样片</div></div>`,
    controls: `<span>观察顶部折光和底色</span>${button('light','切到浅色','aria-pressed="false"')}`
  }), (root, on) => {
    const control = root.querySelector('[data-ci=light]');
    function setLight(light) {
      root.classList.toggle('ci-light', light);
      control.setAttribute('aria-pressed', String(light));
      control.textContent = light ? '切到深色' : '切到浅色';
    }
    on(control, 'click', () => setLight(!root.classList.contains('ci-light')));
    return { preview() { setLight(true); return () => setLight(false); } };
  });

  register('shimmer', modal => ({
    art: '<div class="ci-edge"><div class="ci-edge-copy"><b>编辑精选</b></div></div>',
    controls: `<span>沿边缘追踪一段高光</span>${button('pause','暂停','aria-pressed="false"')}`
  }), pauseToggle);
  function pauseToggle(root, on) {
    const control = root.querySelector('[data-ci=pause]');
    on(control, 'click', () => {
      const paused = root.classList.toggle('ci-paused');
      control.setAttribute('aria-pressed', String(paused));
      control.textContent = paused ? '继续' : '暂停';
    });
  }

  const topics = ['版式', '色彩', '交互'];
  register('menu', modal => ({
    art: `<div class="ci-page"><div class="ci-nav"><div class="ci-bar"><b>笔记索引</b>
      ${modal ? button('menu','目录 ⌄','aria-expanded="false"') : '<span>目录 ⌄</span>'}</div>
      ${modal ? `<div class="ci-pop" hidden>${topics.map(s=>button('topic',s)).join('')}</div>` : ''}</div>
      <div class="ci-page-copy"><strong data-ci="chapter">版式</strong>
      <div class="ci-lines"></div><div class="ci-page-plate"></div><div class="ci-lines"></div></div></div>`,
    controls: '<span>展开目录选专题，向下滚动可观察吸顶</span>'
  }), (root, on) => {
    const trigger = root.querySelector('[data-ci=menu]'), pop = root.querySelector('.ci-pop');
    const page = root.querySelector('.ci-page'), chapter = root.querySelector('[data-ci=chapter]');
    let hoverTimer, openedByHover = false;
    function setOpen(open) {
      clearTimeout(hoverTimer);
      root.classList.toggle('ci-open', open);
      pop.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (!open) openedByHover = false;
    }
    on(trigger, 'pointerenter', e => {
      if (e.pointerType === 'mouse' && pop.hidden) {
        hoverTimer = setTimeout(() => { openedByHover = true; setOpen(true); }, 140);
      }
    });
    on(trigger, 'pointerleave', () => clearTimeout(hoverTimer));
    on(trigger, 'click', () => {
      if (openedByHover) { openedByHover = false; return; }
      setOpen(pop.hidden);
    });
    on(page, 'pointerleave', () => { if (openedByHover) setOpen(false); });
    on(page, 'focusout', e => { if (!page.contains(e.relatedTarget)) setOpen(false); });
    on(page, 'keydown', e => {
      if (e.key === 'Escape' && !pop.hidden) {
        e.preventDefault(); e.stopPropagation(); setOpen(false); trigger.focus();
      }
    });
    on(page, 'click', e => {
      const topic = e.target.closest('[data-ci=topic]');
      if (topic) {
        chapter.textContent = topics[[...pop.querySelectorAll('button')].indexOf(topic)];
        page.scrollTop = 0;
        setOpen(false); trigger.focus();
      } else if (!e.target.closest('[data-ci=menu], .ci-pop')) setOpen(false);
    });
    return {
      preview() {
        if (!pop.hidden) return;
        setOpen(true);
        return () => setOpen(false);
      },
      stop() { setOpen(false); }
    };
  });

  const rows = [['网格','字阶','留白','对比'],['曲线','节奏','轨迹','时序']];
  register('marquee', modal => ({
    art: `<div class="ci-rails">${rows.map(row=>{
      const cells = row.map(s=>`<span>${s}</span>`).join('');
      return `<div class="ci-track"><div class="ci-belt"><div>${cells}</div><div aria-hidden="true">${cells}</div></div></div>`;
    }).join('')}</div>`,
    controls: `<span>悬停轨道或手动暂停</span>${button('pause','暂停','aria-pressed="false"')}`
  }), pauseToggle);
})();
