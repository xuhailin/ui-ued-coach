// Small, self-contained studies for the COCO collection in Motion Lab.
(() => {
  const fx = window.MotionEffects;
  const clamp = value => Math.max(0, Math.min(1, value));
  const names = ['parallax', 'curtain', 'flip', 'path', 'layers', 'particles'];
  const sections = ['结构', '内容', '行动'];
  const solids = ['球面', '圆环', '螺旋'];
  const shapeNotes = ['球面上的点围成一个封闭的体积。', '相同的点让开中心，围成圆环。', '点沿竖轴展开，组成两条螺旋线。'];
  const route = 'M38 93 C38 45 112 32 155 69 S246 132 266 79 S337 35 340 57';
  const lengths = [0, 0.37, 0.73, 1];
  const stops = ['观察', '拆解', '调整', '复盘'];
  const svg = (content, viewBox = '0 0 380 160') => '<svg aria-hidden="true" viewBox="' + viewBox + '" preserveAspectRatio="xMidYMid meet">' + content + '</svg>';
  const ticks = Array.from({length: 28}, (_, i) => '<path d="M' + (17 + i * 13) + ' 146v-' + (i % 3 ? 3 : 7) + '"/>').join('');
  const progress = ['parallax', 'flip', 'path'];

  // Static, inexpensive previews also serve as the WebGL fallback.
  function position(shape, i, total) {
    const phi = i * Math.PI * (3 - Math.sqrt(5)), t = (i + 0.5) / total;
    if (shape === 0) {
      const y = 1 - 2 * t, r = Math.sqrt(1 - y * y);
      return [r * Math.cos(phi), y, r * Math.sin(phi)];
    }
    if (shape === 1) {
      const theta = t * Math.PI * 2, r = 0.72 + 0.26 * Math.cos(phi);
      return [r * Math.cos(theta), 0.65 * r * Math.sin(theta) + 0.2 * Math.sin(phi), r * Math.sin(theta) * 0.7 - 0.2 * Math.sin(phi)];
    }
    const a = t * Math.PI * 4 + i % 2 * Math.PI, jitter = Math.sin(phi) * 0.055;
    return [(0.53 + jitter) * Math.cos(a), (t - 0.5) * 1.85, (0.53 + jitter) * Math.sin(a)];
  }
  function plate(shape) {
    const dots = [];
    for (let i = 0; i < 240; i++) {
      const [x, y, z] = position(shape, i, 240);
      dots.push('<circle cx="' + (190 + (x * 0.94 + z * 0.34) * 64).toFixed(1) + '" cy="' + (82 - y * 64).toFixed(1) + '" r="' + (1.05 + z * 0.5).toFixed(2) + '" opacity="' + (0.64 + z * 0.34).toFixed(2) + '"/>');
    }
    return svg(dots.join(''));
  }
  const plates = solids.map((_, i) => plate(i));
  function scene(name, modal) {
    if (name === 'parallax') return svg(`<g class="csp-horizon"><circle cx="190" cy="80" r="55"/><circle cx="190" cy="80" r="43"/><path d="M12 80h356m-178-68v136"/></g>
      <g class="csp-chapter"><text x="190" y="82" text-anchor="middle" class="csp-type">版式研究</text></g>
      <g class="csp-headline"><text x="190" y="81" text-anchor="middle" class="csp-type">视觉档案</text></g>
      <g class="csp-tag-left"><rect x="28" y="102" width="78" height="25" rx="3"/><text x="67" y="119">目录</text></g>
      <g class="csp-tag-right"><rect x="274" y="33" width="78" height="25" rx="3"/><text x="313" y="50">索引</text></g>
      <g class="csp-scale">${ticks}</g>`);
    if (name === 'curtain') return `<div class="csp-press"><div class="csp-cover"><b>色阶打样</b><div class="csp-swatches"><i></i><i></i><i></i><i></i></div></div><div class="csp-print"><b>对比度检测</b><div class="csp-meter"><i></i></div></div></div>`;
    if (name === 'flip') return `<div class="csp-typeset" aria-hidden="true">${Array.from('观察界面').map((ch, i) => '<span><i style="--turn:0deg"><b>' + ch + '</b><b>' + '拆解层级'[i] + '</b></i></span>').join('')}</div>`;
    if (name === 'path') return svg(`<path class="csp-track" d="${route}"/><path class="csp-ink" d="${route}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="45"/>
      ${stops.map((s, i) => '<g class="csp-stop"><circle r="5"/><text text-anchor="middle" y="22">' + s + '</text></g>').join('')}
      <g class="csp-pen"><circle r="4"/><g><path d="M7 0h6m-23 -3 -5 -3m9 12 -4 4m10 -16 2 -5"/></g></g>`);
    if (name === 'layers') return `<div class="csp-stack" aria-hidden="true">${sections.map((s, i) => '<div class="csp-sheet" data-on="' + Number(i === 1) + '" style="--i:' + i + '"><b>' + s + '</b></div>').join('')}</div>`;
    return `<div class="csp-plate">${plates[0]}</div>${modal ? '<canvas aria-hidden="true"></canvas>' : ''}`;
  }

  function controls(name) {
    if (progress.includes(name)) return '<label class="csp-range"><span>滚动或拖动</span><input type="range" aria-label="预览进度" min="0" max="100" value="0"><output>0%</output></label>';
    if (name === 'curtain') return '<button type="button" data-reveal aria-pressed="false">揭开样张</button>';
    const labels = name === 'layers' ? sections : solids;
    return labels.map((s, i) => '<button type="button" data-mode="' + i + '" aria-pressed="' + (i === (name === 'layers' ? 1 : 0)) + '">' + s + '</button>').join('') + (name === 'particles' ? '<button type="button" data-play>暂停</button>' : '');
  }
  function render(name, modal) {
    return `<div class="csp csp-${name} ${modal ? 'csp-live' : 'csp-card'}">
        <div class="csp-frame">
        <div class="csp-art">${scene(name, modal)}${modal && progress.includes(name) ? '<div class="csp-scroll" tabindex="0" role="region" aria-label="滚动预览"><div></div></div>' : ''}</div>
        ${modal && name === 'particles' ? `<div class="csp-rail"><div>${shapeNotes.map((note, j) => `<p aria-hidden="${j !== 0}">${note}</p>`).join('')}</div></div>` : ''}
        <div class="${name === 'layers' ? 'csp-notes' : 'csp-accessible'}" data-caption></div></div>
        ${modal ? '<div class="csp-controls">' + controls(name) + '</div>' : ''}</div>`;
  }

  function makeGL(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return null;
    const buffers = [], shaders = [], program = gl.createProgram();
    function destroy() {
      buffers.forEach(b => gl.deleteBuffer(b));
      shaders.forEach(s => gl.deleteShader(s));
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    function shader(type, source) {
      const s = gl.createShader(type);
      shaders.push(s); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    try {
      shader(gl.VERTEX_SHADER, `
        attribute vec3 a, b; uniform float uMix, angle, ratio, dpi; varying float light;
        void main() {
          vec3 v = mix(a,b,uMix); vec2 rot = vec2(cos(angle),sin(angle));
          vec3 p = vec3(dot(v.xz,rot),v.y, dot(v.xz,vec2(-rot.y,rot.x)));
          float scale = 0.77 / (1.0-0.12*p.z);
          gl_Position = vec4(p.x*scale/ratio,p.y*scale,0.0,1.0);
          gl_PointSize = dpi*(2.0+0.9*p.z); light=0.6+0.39*p.z;
        }`);
      shader(gl.FRAGMENT_SHADER, `precision mediump float; varying float light;
        void main(){float r=length(gl_PointCoord-0.5); if(r>0.5)discard;
          gl_FragColor=vec4(mix(vec3(0.23,0.55,0.52),vec3(0.86,1.0,0.8),light),light*(1.0-smoothstep(0.27,0.5,r)));}`);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    } catch { destroy(); return null; }
    gl.useProgram(program);
    const count = 960, attrs = ['a','b'].map(n => gl.getAttribLocation(program,n));
    const u = Object.fromEntries(['uMix','angle','ratio','dpi'].map(n => [n, gl.getUniformLocation(program,n)]));
    solids.forEach((_, k) => {
      const data = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) data.set(position(k, i, count), i * 3);
      const b = gl.createBuffer(); buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    return {
      draw(from,to,mix,angle) {
        const dpi = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1,Math.round(canvas.clientWidth*dpi)), h = Math.max(1,Math.round(canvas.clientHeight*dpi));
        if (w !== canvas.width || h !== canvas.height) {canvas.width = w; canvas.height = h;}
        gl.viewport(0,0,w,h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
        [from,to].forEach((k,j) => {gl.bindBuffer(gl.ARRAY_BUFFER,buffers[k]); gl.enableVertexAttribArray(attrs[j]); gl.vertexAttribPointer(attrs[j],3,gl.FLOAT,false,0,0);});
        gl.uniform1f(u.uMix,mix); gl.uniform1f(u.angle,angle); gl.uniform1f(u.ratio,w/h); gl.uniform1f(u.dpi,dpi);
        gl.drawArrays(gl.POINTS,0,count);
      }, destroy
    };
  }

  // Count only time on screen. Once a reader takes over, keep their selection.
  function demoOnce(root, reduce, duration, update, signal) {
    let elapsed = 0;
    let previous = null;
    let frame = 0;
    let finished = false;

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = null;
    }
    function takeOver() {
      finished = true;
      stop();
    }
    function tick(now) {
      frame = 0;
      if (previous !== null) elapsed += Math.min(now - previous, 80);
      previous = now;
      update(clamp(elapsed / duration));
      if (elapsed >= duration) {
        finished = true;
      } else {
        frame = requestAnimationFrame(tick);
      }
    }
    function start() {
      if (!finished && !frame && !reduce.matches) frame = requestAnimationFrame(tick);
    }
    for (const event of ['pointerdown', 'wheel', 'focusin', 'keydown', 'input', 'click']) {
      root.addEventListener(event, takeOver, {capture: true, passive: true, signal});
    }
    reduce.addEventListener('change', () => {
      if (reduce.matches) stop();
      else if (root.hasAttribute('data-visible')) start();
    }, {signal});
    return {start, stop, takeOver};
  }

  function setup(name, stage, {isModal, prefersReducedMotion: reduce}) {
    const root = stage.querySelector('.csp'), art = root.querySelector('.csp-art');
    const caption = root.querySelector('[data-caption]'), controller = new AbortController();
    const on = (node, event, fn) => node?.addEventListener(event,fn,{signal:controller.signal});
    let start = () => {}, stop = () => {}, dispose = () => {};
    let demo;
    const introduce = (duration, update) => {
      if (isModal) demo = demoOnce(root, reduce, duration, update, controller.signal);
    };
    const noted = value => {if (caption.textContent !== value) caption.textContent = value;};

    if (progress.includes(name)) {
      const range = root.querySelector('input'), area = root.querySelector('.csp-scroll');
      const path = root.querySelector('.csp-ink'), pen = root.querySelector('.csp-pen');
      const len = path?.getTotalLength();
      const nodes = [...root.querySelectorAll('.csp-stop')], chars = [...root.querySelectorAll('.csp-typeset i')];
      nodes.forEach((n, i) => {const {x,y} = path.getPointAtLength(lengths[i]*len); n.setAttribute('transform', 'translate(' + x + ' ' + y + ')');});
      let value = isModal ? 0 : name === 'path' ? 0.6 : name === 'flip' ? 0.2 : 0.08;
      function draw(p) {
        value=p; const percent = Math.round(p*100);
        if (range) {range.value = percent; root.querySelector('output').textContent = percent + '%';}
        if (name === 'path') {
          path.setAttribute('stroke-dashoffset',100*(1-p));
          const pos = path.getPointAtLength(len*p); pen.setAttribute('transform','translate('+pos.x+' '+pos.y+')');
          pen.style.opacity = Math.min(1, p*22, (1-p)*22);
          nodes.forEach((n,i) => n.classList.toggle('csp-on',p >= lengths[i]-0.0001));
          noted(stops[lengths.reduce((s,n,i) => p >= n ? i : s,0)]);
        } else if (name === 'flip') {
          chars.forEach((c,i) => c.style.setProperty('--turn', (reduce.matches ? +(p>=0.5) : clamp((p-i*0.12)/0.64))*180 + 'deg'));
          noted(p>=0.5 ? '拆解层级' : '观察界面');
        } else {
          root.style.setProperty('--p', reduce.matches ? +(p>=0.5) : p);
          noted(p>=0.5 ? '章节 02' : '章节 01');
        }
      }
      on(area,'scroll',() => draw(clamp(area.scrollTop / Math.max(1,area.scrollHeight-area.clientHeight))));
      function seek(p) {
        area.scrollTop = p * (area.scrollHeight - area.clientHeight);
        draw(p);
      }
      on(range, 'input', () => seek(Number(range.value) / 100));
      introduce(3200, t => {
        const p = clamp((t - 0.06) / 0.94);
        seek(p*p*(3-2*p));
      });
      on(reduce,'change',() => draw(value)); draw(value);
    } else if (name === 'curtain') {
      const btn = root.querySelector('[data-reveal]'); let pinned=false, hover=false;
      function display() {
        const open = pinned || hover; root.dataset.reveal = open;
        if(btn) {btn.setAttribute('aria-pressed',String(pinned)); btn.textContent = pinned ? '收起样张' : '揭开样张';}
        noted(open ? '检验中' : '待揭样');
      }
      on(btn,'click',() => {pinned=!pinned; hover=false; display();});
      if(isModal) {
        on(art,'pointerenter',e => {if(e.pointerType==='mouse'){demo?.takeOver(); hover=true; display();}});
        on(art,'pointerleave',() => {hover=false; display();});
      }
      introduce(2600, t => {
        const open = t > 0.14 && t < 0.8;
        if (pinned !== open) { pinned = open; display(); }
      });
      display();
    } else if (name === 'layers') {
      const items = [...root.querySelectorAll('.csp-sheet')], buttons = [...root.querySelectorAll('[data-mode]')];
      let current;
      const select = i => {
        if (i === current) return;
        current = i;
        items.forEach((s,j) => {s.dataset.on = +(i===j);});
        buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
        noted(['用列宽和边距定骨架','用字阶排阅读顺序','把主行动留给一个入口'][i]);
      };
      buttons.forEach((b,i) => on(b,'click',() => select(i)));
      select(isModal ? 0 : 1);
      introduce(2600, t => select(Math.min(2, Math.floor(t * 3))));
    } else {
      const canvas = root.querySelector('canvas'), plateEl = root.querySelector('.csp-plate');
      const buttons = [...root.querySelectorAll('[data-mode]')], play = root.querySelector('[data-play]');
      let gl = null, attempted = false;
      let live=false, paused=false, hover=false, id=0, prev=0, elapsed=0, angle=0.25, from=0, to=0, blend=1;
      const panel = root.querySelector('.csp-frame'), rail = root.querySelector('.csp-rail > div');
      function status() {
        if (rail) {
          rail.style.transform = `translateX(${-100 * to}%)`;
          [...rail.children].forEach((el, i) => el.setAttribute('aria-hidden', String(i !== to)));
        }
        noted(solids[to]); buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i===to)));
        if (play) {play.disabled=!gl || reduce.matches; play.textContent=play.disabled?'静态图':paused?'播放':'暂停';}
      }
      function paint() {
        if (!live && isModal) return;
        if (gl && !reduce.matches) {canvas.hidden=false; gl.draw(from,to,blend*blend*(3-2*blend),angle); plateEl.hidden=true;}
        else {if(canvas) canvas.hidden = true; plateEl.hidden=false; if(plateEl.dataset.shape!==String(to)){plateEl.innerHTML=plates[to];plateEl.dataset.shape=to;}}
      }
      function select(k, instant=false) {
        from=to; to=k; blend=instant || paused || hover || reduce.matches || !gl ? 1 : 0;
        elapsed=0; status(); paint();
      }
      function halt(){if(id) cancelAnimationFrame(id); id=0; prev=0;}
      function loop(now){
        id=0; const dt = prev ? Math.min(64,now-prev) : 0; prev=now;
        angle+=dt*0.00022; elapsed+=dt;
        if(elapsed>4000){from=to;to=(to+1)%solids.length;elapsed=0;blend=0;status();}
        blend=clamp(blend+dt/1050); paint(); id=requestAnimationFrame(loop);
      }
      function refresh() {
        halt();
        if (!live) return;
        if (canvas && !reduce.matches && !attempted) {
          attempted = true;
          gl = makeGL(canvas);
        }
        paint();
        status();
        if (gl && !paused && !hover && !reduce.matches) id = requestAnimationFrame(loop);
      }
      buttons.forEach((b,i) => on(b,'click',() => select(i)));
      on(play,'click',() => {paused=!paused;status();refresh();});
      on(panel,'pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;refresh();}});
      on(panel,'pointerleave',()=>{hover=false;refresh();});
      on(reduce,'change', refresh);
      on(canvas,'webglcontextlost',() => {gl=null; status(); refresh();});
      const ro = canvas && new ResizeObserver(paint);
      if(ro) ro.observe(art);
      start = () => {live=true;refresh();}; stop=()=>{live=false;hover=false;halt();};
      dispose=()=>{ro?.disconnect(); gl?.destroy();}; select(0,true);
    }
    return {
      start() { root.setAttribute('data-visible',''); start(); demo?.start(); },
      stop() { root.removeAttribute('data-visible'); stop(); demo?.stop(); },
      destroy() { controller.abort(); stop(); demo?.stop(); dispose(); }
    };
  }
  names.forEach(name => fx.register('coco_'+name, {
    card:() => render(name,false), modal:() => render(name,true),
    init:(stage,ctx) => setup(name,stage,ctx)
  }));
})();
