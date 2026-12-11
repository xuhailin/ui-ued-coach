/* PARTICLE LAB — 5 Interactive Creative-Coding Particle Engines
 * 01. Silk Curl Noise Flow Field (Canvas 2D + Feedback Trails + Additive Blending)
 * 02. Physarum Slime Mold (42k Autonomous Agents + Pheromone Diffusion Field)
 * 03. Particle Life (Artificial Life + Spatial Hash + Interactive 5x5 Force Matrix)
 * 04. 3D Particle Morphing (Pure WebGL 36,000 Particles + Bokeh DOF + Curl Burst)
 * 05. Audio-Reactive Nebula (Web Audio Generative Synth + Live Mic FFT Visualizer)
 */
(function () {
  'use strict';

  /* =========================================================================
   * 1. CURATED COLOR PALETTES
   * ========================================================================= */
  const PALETTES = {
    aurora: {
      name: '星云极光',
      stops: [
        [24, 46, 138],
        [124, 92, 255],
        [34, 211, 238],
        [224, 249, 255]
      ],
      species: ['#6366f1', '#22d3ee', '#a855f7', '#38bdf8', '#f0abfc']
    },
    molten: {
      name: '熔金琥珀',
      stops: [
        [88, 22, 62],
        [225, 29, 72],
        [245, 158, 11],
        [254, 243, 199]
      ],
      species: ['#f43f5e', '#f59e0b', '#fb7185', '#fde047', '#c084fc']
    },
    biolum: {
      name: '深海生物光',
      stops: [
        [8, 66, 84],
        [16, 185, 129],
        [56, 189, 248],
        [254, 249, 195]
      ],
      species: ['#10b981', '#06b6d4', '#84cc16', '#38bdf8', '#fde68a']
    },
    sakura: {
      name: '霓虹樱潮',
      stops: [
        [45, 27, 105],
        [217, 70, 239],
        [251, 113, 133],
        [255, 228, 230]
      ],
      species: ['#ec4899', '#a855f7', '#fb7185', '#60a5fa', '#fed7aa']
    }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function samplePalette(paletteKey, t) {
    const stops = PALETTES[paletteKey].stops;
    const u = clamp(t, 0, 1) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(u));
    const f = u - i;
    const a = stops[i];
    const b = stops[i + 1];
    return [
      Math.round(lerp(a[0], b[0], f)),
      Math.round(lerp(a[1], b[1], f)),
      Math.round(lerp(a[2], b[2], f))
    ];
  }

  function paletteCssGradient(paletteKey) {
    const stops = PALETTES[paletteKey].stops;
    const parts = stops.map((c) => `rgb(${c[0]},${c[1]},${c[2]})`);
    return `linear-gradient(90deg, ${parts.join(', ')})`;
  }

  function buildPhysarumLUT(paletteKey) {
    const lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      const n = i / 255;
      if (n < 0.02) {
        // Pure deep space background
        lut[i] = (255 << 24) | (11 << 16) | (6 << 8) | 5;
        continue;
      }
      const curved = Math.pow(n, 0.78);
      const [r, g, b] = samplePalette(paletteKey, curved);
      const gain = Math.min(1, n * 1.45);
      const rr = Math.min(255, Math.round(5 + r * gain));
      const gg = Math.min(255, Math.round(6 + g * gain));
      const bb = Math.min(255, Math.round(11 + b * gain));
      lut[i] = (255 << 24) | (bb << 16) | (gg << 8) | rr;
    }
    return lut;
  }

  /* =========================================================================
   * 2. FAST 3D SIMPLEX NOISE (Zero-dependency analytic noise for Curl Fields)
   * ========================================================================= */
  const SimplexNoise = (function () {
    const F3 = 1 / 3;
    const G3 = 1 / 6;
    const grad3 = [
      [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
      [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
      [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
    ];
    const p = new Uint8Array(256);
    let seed = 1337;
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    const perm = new Uint8Array(512);
    const permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      perm[i] = p[i & 255];
      permMod12[i] = perm[i] % 12;
    }

    function noise3D(xin, yin, zin) {
      let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
      const s = (xin + yin + zin) * F3;
      const i = Math.floor(xin + s);
      const j = Math.floor(yin + s);
      const k = Math.floor(zin + s);
      const t = (i + j + k) * G3;
      const x0 = xin - (i - t);
      const y0 = yin - (j - t);
      const z0 = zin - (k - t);

      let i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
        else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
      } else {
        if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
        else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
        else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      }

      const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
      const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
      const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;

      const ii = i & 255, jj = j & 255, kk = k & 255;

      let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
      if (t0 >= 0) {
        const gi0 = grad3[permMod12[ii + perm[jj + perm[kk]]]];
        t0 *= t0;
        n0 = t0 * t0 * (gi0[0] * x0 + gi0[1] * y0 + gi0[2] * z0);
      }
      let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
      if (t1 >= 0) {
        const gi1 = grad3[permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]];
        t1 *= t1;
        n1 = t1 * t1 * (gi1[0] * x1 + gi1[1] * y1 + gi1[2] * z1);
      }
      let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
      if (t2 >= 0) {
        const gi2 = grad3[permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]];
        t2 *= t2;
        n2 = t2 * t2 * (gi2[0] * x2 + gi2[1] * y2 + gi2[2] * z2);
      }
      let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
      if (t3 >= 0) {
        const gi3 = grad3[permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]];
        t3 *= t3;
        n3 = t3 * t3 * (gi3[0] * x3 + gi3[1] * y3 + gi3[2] * z3);
      }

      return 32 * (n0 + n1 + n2 + n3);
    }

    // Divergence-free 2D curl computed from 3D scalar potential
    function curl2D(x, y, z) {
      const eps = 0.012;
      const n1 = noise3D(x, y + eps, z);
      const n2 = noise3D(x, y - eps, z);
      const a = (n1 - n2) / (2 * eps);
      const n3 = noise3D(x + eps, y, z);
      const n4 = noise3D(x - eps, y, z);
      const b = (n3 - n4) / (2 * eps);
      return [a, -b];
    }

    return { noise3D, curl2D };
  })();

  /* =========================================================================
   * 3. MODE 01: SILK CURL NOISE FLOW FIELD
   * ========================================================================= */
  class SilkFlowEngine {
    constructor() {
      this.params = {
        count: 5000,
        noiseScale: 2.6,
        speed: 1.35,
        persistence: 0.945,
        brush: 'vortex'
      };
      this.time = 0;
      this.waves = [];
      this.bucketCount = 12;
      this.buckets = Array.from({ length: this.bucketCount }, () => []);
      this.w = 1;
      this.h = 1;
      this.alloc(this.params.count);
    }

    alloc(count) {
      this.count = count;
      this.x = new Float32Array(count);
      this.y = new Float32Array(count);
      this.px = new Float32Array(count);
      this.py = new Float32Array(count);
      this.vx = new Float32Array(count);
      this.vy = new Float32Array(count);
      this.age = new Float32Array(count);
      this.life = new Float32Array(count);
      this.tone = new Float32Array(count);
      this.seedParticles();
    }

    seedParticles() {
      for (let i = 0; i < this.count; i++) {
        this.respawn(i, true);
      }
    }

    respawn(i, randomAge) {
      const x = Math.random() * this.w;
      const y = Math.random() * this.h;
      this.x[i] = x;
      this.y[i] = y;
      this.px[i] = x;
      this.py[i] = y;
      this.vx[i] = 0;
      this.vy[i] = 0;
      this.life[i] = 90 + Math.random() * 190;
      this.age[i] = randomAge ? Math.random() * this.life[i] : 0;
      this.tone[i] = Math.random();
    }

    resize(w, h, ctx) {
      this.w = Math.max(1, w);
      this.h = Math.max(1, h);
      this.clear(ctx);
      this.seedParticles();
    }

    clear(ctx) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05060b';
      ctx.fillRect(0, 0, this.w, this.h);
    }

    reset(ctx) {
      this.waves = [];
      this.time += 1.7;
      if (this.count !== this.params.count) {
        this.alloc(this.params.count);
      } else {
        this.seedParticles();
      }
      this.clear(ctx);
    }

    onClick(x, y) {
      this.waves.push({ x, y, r: 8, maxR: Math.min(this.w, this.h) * 0.55, strength: 1 });
    }

    getParticleCountLabel() {
      return `${this.count.toLocaleString()} 光丝`;
    }

    updateAndRender(ctx, dt, pointer, paletteKey) {
      if (this.count !== this.params.count) {
        this.alloc(this.params.count);
        this.clear(ctx);
      }

      const w = this.w;
      const h = this.h;
      const minDim = Math.min(w, h);
      const scale = (this.params.noiseScale * 0.00145) * (900 / Math.max(480, minDim));
      const speed = this.params.speed;
      this.time += dt * 0.14;

      // Feedback trail persistence
      ctx.globalCompositeOperation = 'source-over';
      const fadeAlpha = clamp(1 - this.params.persistence, 0.015, 0.28);
      ctx.fillStyle = `rgba(5, 6, 11, ${fadeAlpha.toFixed(4)})`;
      ctx.fillRect(0, 0, w, h);

      // Advance shockwaves
      for (let k = this.waves.length - 1; k >= 0; k--) {
        const wv = this.waves[k];
        wv.r += dt * 420;
        wv.strength = 1 - wv.r / wv.maxR;
        if (wv.strength <= 0) this.waves.splice(k, 1);
      }

      // Reset color buckets
      for (let b = 0; b < this.bucketCount; b++) this.buckets[b].length = 0;

      const ptrActive = pointer.inside || pointer.down;
      const ptrX = pointer.x;
      const ptrY = pointer.y;
      const ptrRadius = pointer.down ? 270 : 195;
      const ptrRadiusSq = ptrRadius * ptrRadius;
      const brush = this.params.brush;

      const xArr = this.x, yArr = this.y, pxArr = this.px, pyArr = this.py;
      const vxArr = this.vx, vyArr = this.vy, ageArr = this.age, lifeArr = this.life;
      const toneArr = this.tone;
      const tZ = this.time;
      const stepScale = Math.min(dt * 60, 1.8);

      for (let i = 0; i < this.count; i++) {
        let x = xArr[i];
        let y = yArr[i];
        pxArr[i] = x;
        pyArr[i] = y;

        const curl = SimplexNoise.curl2D(x * scale, y * scale, tZ);
        let fx = curl[0] * 1.45;
        let fy = curl[1] * 1.45;

        // Pointer interaction field
        if (ptrActive) {
          const dx = x - ptrX;
          const dy = y - ptrY;
          const d2 = dx * dx + dy * dy;
          if (d2 < ptrRadiusSq && d2 > 1) {
            const dist = Math.sqrt(d2);
            const falloff = (1 - dist / ptrRadius) * (pointer.down ? 4.4 : 2.2);
            const nx = dx / dist;
            const ny = dy / dist;
            if (brush === 'vortex') {
              fx += (-ny * 2.2 - nx * 0.45) * falloff;
              fy += (nx * 2.2 - ny * 0.45) * falloff;
            } else if (brush === 'repel') {
              fx += nx * 3.1 * falloff;
              fy += ny * 3.1 * falloff;
            } else {
              fx -= nx * 2.5 * falloff;
              fy -= ny * 2.5 * falloff;
            }
          }
        }

        // Expanding click shockwaves
        for (let k = 0; k < this.waves.length; k++) {
          const wv = this.waves[k];
          const dx = x - wv.x;
          const dy = y - wv.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const band = Math.abs(dist - wv.r);
          if (band < 48 && dist > 1) {
            const push = (1 - band / 48) * wv.strength * 6.5;
            fx += (dx / dist) * push;
            fy += (dy / dist) * push;
          }
        }

        const vx = vxArr[i] * 0.84 + fx * 0.42 * speed;
        const vy = vyArr[i] * 0.84 + fy * 0.42 * speed;
        vxArr[i] = vx;
        vyArr[i] = vy;

        x += vx * stepScale;
        y += vy * stepScale;
        ageArr[i] += stepScale;

        const outOfBounds = x < -10 || x > w + 10 || y < -10 || y > h + 10;
        if (outOfBounds || ageArr[i] > lifeArr[i]) {
          this.respawn(i, false);
          continue;
        }

        xArr[i] = x;
        yArr[i] = y;

        // Quantize particle into palette color bucket by velocity + spatial phase
        const spd = Math.sqrt(vx * vx + vy * vy);
        const norm = clamp(spd * 0.22 + toneArr[i] * 0.28, 0, 0.999);
        const bucketIdx = (norm * this.bucketCount) | 0;
        const b = this.buckets[bucketIdx];
        b.push(pxArr[i], pyArr[i], x, y);
      }

      // Batched additive silk rendering
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let b = 0; b < this.bucketCount; b++) {
        const segs = this.buckets[b];
        if (segs.length === 0) continue;
        const t = b / (this.bucketCount - 1);
        const [r, g, bl] = samplePalette(paletteKey, t);
        const alpha = 0.16 + t * 0.34;
        ctx.strokeStyle = `rgba(${r},${g},${bl},${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.75 + t * 0.85;
        ctx.beginPath();
        for (let j = 0; j < segs.length; j += 4) {
          ctx.moveTo(segs[j], segs[j + 1]);
          ctx.lineTo(segs[j + 2], segs[j + 3]);
        }
        ctx.stroke();
      }

      // Subtle glowing shockwave rings
      for (let k = 0; k < this.waves.length; k++) {
        const wv = this.waves[k];
        const [r, g, bl] = samplePalette(paletteKey, 0.85);
        ctx.strokeStyle = `rgba(${r},${g},${bl},${(wv.strength * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* =========================================================================
   * 4. MODE 02: PHYSARUM SLIME MOLD SIMULATION (42,000 Autonomous Agents)
   * ========================================================================= */
  const PHYSARUM_PRESETS = {
    neural: { name: '神经网络', sensorAngle: 0.42, sensorDist: 13, turnSpeed: 0.44, decay: 0.945, speed: 1.45 },
    cosmic: { name: '星系丝网', sensorAngle: 0.78, sensorDist: 20, turnSpeed: 0.32, decay: 0.96, speed: 1.75 },
    cells: { name: '脉动细胞', sensorAngle: 1.18, sensorDist: 8, turnSpeed: 0.82, decay: 0.925, speed: 1.25 },
    labyrinth: { name: '迷宫菌落', sensorAngle: 0.24, sensorDist: 17, turnSpeed: 0.68, decay: 0.952, speed: 1.38 }
  };

  class PhysarumEngine {
    constructor() {
      this.params = {
        preset: 'neural',
        sensorAngle: 0.42,
        sensorDist: 13,
        turnSpeed: 0.44,
        decay: 0.945,
        speed: 1.45,
        brush: 'food'
      };
      this.agentCount = 42000;
      this.ax = new Float32Array(this.agentCount);
      this.ay = new Float32Array(this.agentCount);
      this.aa = new Float32Array(this.agentCount);

      this.simW = 420;
      this.simH = 260;
      this.trail = new Float32Array(this.simW * this.simH);
      this.trailNext = new Float32Array(this.simW * this.simH);

      this.offCanvas = document.createElement('canvas');
      this.offCanvas.width = this.simW;
      this.offCanvas.height = this.simH;
      this.offCtx = this.offCanvas.getContext('2d');
      this.imgData = this.offCtx.createImageData(this.simW, this.simH);
      this.pixels32 = new Uint32Array(this.imgData.data.buffer);

      this.lutPalette = null;
      this.lut = null;
      this.w = 1;
      this.h = 1;
    }

    applyPreset(key) {
      const p = PHYSARUM_PRESETS[key];
      if (!p) return;
      this.params.preset = key;
      this.params.sensorAngle = p.sensorAngle;
      this.params.sensorDist = p.sensorDist;
      this.params.turnSpeed = p.turnSpeed;
      this.params.decay = p.decay;
      this.params.speed = p.speed;
    }

    resize(w, h) {
      this.w = Math.max(1, w);
      this.h = Math.max(1, h);
      const aspect = this.w / this.h;
      const targetPixels = 165000;
      const simH = clamp(Math.round(Math.sqrt(targetPixels / aspect)), 220, 380);
      const simW = clamp(Math.round(simH * aspect), 300, 640);

      if (simW !== this.simW || simH !== this.simH) {
        this.simW = simW;
        this.simH = simH;
        this.trail = new Float32Array(simW * simH);
        this.trailNext = new Float32Array(simW * simH);
        this.offCanvas.width = simW;
        this.offCanvas.height = simH;
        this.imgData = this.offCtx.createImageData(simW, simH);
        this.pixels32 = new Uint32Array(this.imgData.data.buffer);
        this.seedColony('ring');
      }
    }

    seedColony(pattern) {
      this.trail.fill(0);
      this.trailNext.fill(0);
      const cx = this.simW * 0.5;
      const cy = this.simH * 0.5;
      const maxR = Math.min(this.simW, this.simH) * 0.36;

      for (let i = 0; i < this.agentCount; i++) {
        if (pattern === 'scatter') {
          this.ax[i] = Math.random() * this.simW;
          this.ay[i] = Math.random() * this.simH;
          this.aa[i] = Math.random() * Math.PI * 2;
        } else {
          // Wide organic ring with tangential & inward jitter forms crisp neural webs without over-saturation
          const theta = Math.random() * Math.PI * 2;
          const r = maxR * (0.45 + Math.random() * 0.65);
          this.ax[i] = clamp(cx + Math.cos(theta) * r, 1, this.simW - 2);
          this.ay[i] = clamp(cy + Math.sin(theta) * r, 1, this.simH - 2);
          this.aa[i] = theta + Math.PI * 0.65 + (Math.random() - 0.5) * 1.4;
        }
      }
    }

    reset() {
      this.seedColony(Math.random() > 0.35 ? 'ring' : 'scatter');
    }

    onClick(x, y) {
      // Drop a bright pheromone spore bloom at click point
      const sx = (x / this.w) * this.simW;
      const sy = (y / this.h) * this.simH;
      this.paintPheromone(sx, sy, this.params.brush === 'food' ? 1.8 : 0, 18);
    }

    paintPheromone(cx, cy, value, radius) {
      const sw = this.simW, sh = this.simH;
      const r2 = radius * radius;
      const x0 = Math.max(0, Math.floor(cx - radius));
      const x1 = Math.min(sw - 1, Math.ceil(cx + radius));
      const y0 = Math.max(0, Math.floor(cy - radius));
      const y1 = Math.min(sh - 1, Math.ceil(cy + radius));
      const trail = this.trail;
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        const row = y * sw;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const f = 1 - Math.sqrt(d2) / radius;
            if (value > 0) {
              trail[row + x] = Math.min(2.2, trail[row + x] + value * f * 0.55);
            } else {
              trail[row + x] *= (1 - f * 0.92);
            }
          }
        }
      }
    }

    getParticleCountLabel() {
      return `${this.agentCount.toLocaleString()} 菌体`;
    }

    updateAndRender(ctx, dt, pointer, paletteKey) {
      if (this.lutPalette !== paletteKey) {
        this.lutPalette = paletteKey;
        this.lut = buildPhysarumLUT(paletteKey);
      }

      const sw = this.simW;
      const sh = this.simH;
      const trail = this.trail;
      const trailNext = this.trailNext;

      // Interactive pointer painting
      if (pointer.down || pointer.inside) {
        const sx = (pointer.x / this.w) * sw;
        const sy = (pointer.y / this.h) * sh;
        if (pointer.down) {
          this.paintPheromone(sx, sy, this.params.brush === 'food' ? 1.6 : 0, 15);
        } else if (this.params.brush === 'food') {
          this.paintPheromone(sx, sy, 0.35, 9);
        }
      }

      const sensorAngle = this.params.sensorAngle;
      const sensorDist = this.params.sensorDist;
      const turnSpeed = this.params.turnSpeed;
      const speed = this.params.speed * Math.min(dt * 60, 1.5);
      const ax = this.ax, ay = this.ay, aa = this.aa;
      const count = this.agentCount;

      // 1. Sense + Steer + Move + Deposit
      for (let i = 0; i < count; i++) {
        let x = ax[i];
        let y = ay[i];
        let a = aa[i];

        const fx = ((x + Math.cos(a) * sensorDist) | 0 + sw) % sw;
        const fy = ((y + Math.sin(a) * sensorDist) | 0 + sh) % sh;
        const lx = ((x + Math.cos(a - sensorAngle) * sensorDist) | 0 + sw) % sw;
        const ly = ((y + Math.sin(a - sensorAngle) * sensorDist) | 0 + sh) % sh;
        const rx = ((x + Math.cos(a + sensorAngle) * sensorDist) | 0 + sw) % sw;
        const ry = ((y + Math.sin(a + sensorAngle) * sensorDist) | 0 + sh) % sh;

        const wF = trail[fy * sw + fx];
        const wL = trail[ly * sw + lx];
        const wR = trail[ry * sw + rx];

        if (wF > wL && wF > wR) {
          // Keep straight
        } else if (wF < wL && wF < wR) {
          a += (Math.random() < 0.5 ? -1 : 1) * turnSpeed;
        } else if (wL > wR) {
          a -= turnSpeed;
        } else if (wR > wL) {
          a += turnSpeed;
        }

        x += Math.cos(a) * speed;
        y += Math.sin(a) * speed;

        if (x < 0) x += sw;
        else if (x >= sw) x -= sw;
        if (y < 0) y += sh;
        else if (y >= sh) y -= sh;

        ax[i] = x;
        ay[i] = y;
        aa[i] = a;

        const idx = (y | 0) * sw + (x | 0);
        const nv = trail[idx] + 0.115;
        trail[idx] = nv > 1.25 ? 1.25 : nv;
      }

      // 2. 3x3 Diffusion + Exponential Decay + LUT Color Blit
      const decay = this.params.decay;
      const lut = this.lut;
      const pixels32 = this.pixels32;

      for (let y = 0; y < sh; y++) {
        const yUp = (y === 0 ? sh - 1 : y - 1) * sw;
        const yMid = y * sw;
        const yDn = (y === sh - 1 ? 0 : y + 1) * sw;
        for (let x = 0; x < sw; x++) {
          const xL = x === 0 ? sw - 1 : x - 1;
          const xR = x === sw - 1 ? 0 : x + 1;
          const sum =
            trail[yUp + xL] + trail[yUp + x] + trail[yUp + xR] +
            trail[yMid + xL] + trail[yMid + x] * 4.0 + trail[yMid + xR] +
            trail[yDn + xL] + trail[yDn + x] + trail[yDn + xR];
          const diffused = (sum / 12.0) * decay;
          trailNext[yMid + x] = diffused;
          const cIdx = diffused >= 1 ? 255 : (diffused * 255) | 0;
          pixels32[yMid + x] = lut[cIdx];
        }
      }

      // Swap trail buffers
      this.trail = trailNext;
      this.trailNext = trail;

      this.offCtx.putImageData(this.imgData, 0, 0);

      // Upscale smoothly with subtle additive bloom
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.offCanvas, 0, 0, this.w, this.h);

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.24;
      ctx.drawImage(this.offCanvas, -4, -4, this.w + 8, this.h + 8);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* =========================================================================
   * 5. MODE 03: PARTICLE LIFE (Artificial Life + Interactive 5x5 Matrix)
   * ========================================================================= */
  const LIFE_PRESETS = {
    symbiosis: {
      name: '共生群落',
      matrix: [
        [ 0.65,  0.45, -0.35,  0.10, -0.20],
        [-0.30,  0.55,  0.55, -0.25,  0.15],
        [ 0.25, -0.35,  0.60,  0.50, -0.30],
        [-0.20,  0.30, -0.35,  0.55,  0.55],
        [ 0.55, -0.25,  0.20, -0.35,  0.50]
      ]
    },
    chains: {
      name: '蛇形游动',
      matrix: [
        [ 0.85,  0.65, -0.60, -0.20, -0.45],
        [-0.55,  0.85,  0.65, -0.60, -0.20],
        [-0.20, -0.55,  0.85,  0.65, -0.60],
        [-0.60, -0.20, -0.55,  0.85,  0.65],
        [ 0.65, -0.60, -0.20, -0.55,  0.85]
      ]
    },
    orbits: {
      name: '旋转星环',
      matrix: [
        [ 0.90,  0.40, -0.30, -0.65, -0.80],
        [ 0.35,  0.30,  0.45, -0.20, -0.40],
        [-0.25,  0.40,  0.20,  0.50, -0.15],
        [-0.55, -0.20,  0.45,  0.25,  0.45],
        [-0.75, -0.40, -0.15,  0.45,  0.35]
      ]
    },
    crystal: {
      name: '量子晶格',
      matrix: [
        [-0.45,  0.75, -0.35,  0.55, -0.50],
        [ 0.75, -0.45,  0.75, -0.35,  0.55],
        [-0.35,  0.75, -0.45,  0.75, -0.35],
        [ 0.55, -0.35,  0.75, -0.45,  0.75],
        [-0.50,  0.55, -0.35,  0.75, -0.45]
      ]
    }
  };

  class ParticleLifeEngine {
    constructor() {
      this.speciesCount = 5;
      this.count = 1650;
      this.params = {
        preset: 'symbiosis',
        radius: 95,
        friction: 0.84,
        forceGain: 1.15
      };
      this.matrix = LIFE_PRESETS.symbiosis.matrix.map((row) => row.slice());
      this.x = new Float32Array(this.count);
      this.y = new Float32Array(this.count);
      this.vx = new Float32Array(this.count);
      this.vy = new Float32Array(this.count);
      this.species = new Uint8Array(this.count);

      this.spritesPalette = null;
      this.sprites = [];
      this.w = 1;
      this.h = 1;

      // Spatial hash arrays
      this.gridHead = null;
      this.gridNext = new Int32Array(this.count);
      this.cols = 1;
      this.rows = 1;
    }

    buildSprites(paletteKey) {
      this.spritesPalette = paletteKey;
      const colors = PALETTES[paletteKey].species;
      this.sprites = colors.map((hex) => {
        const size = 28;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const g = c.getContext('2d');
        const half = size / 2;
        const grad = g.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.22, hex);
        grad.addColorStop(0.55, hex + '66');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        return c;
      });
    }

    applyPreset(key) {
      if (key === 'random') {
        this.params.preset = 'random';
        this.matrix = Array.from({ length: this.speciesCount }, () =>
          Array.from({ length: this.speciesCount }, () =>
            Math.round((Math.random() * 2 - 1) * 20) / 20
          )
        );
        return;
      }
      const p = LIFE_PRESETS[key];
      if (!p) return;
      this.params.preset = key;
      this.matrix = p.matrix.map((row) => row.slice());
    }

    cycleCell(row, col) {
      const steps = [-1.0, -0.5, 0.0, 0.5, 1.0];
      const cur = this.matrix[row][col];
      let nextIdx = 0;
      for (let i = 0; i < steps.length; i++) {
        if (steps[i] > cur + 0.05) {
          nextIdx = i;
          break;
        }
      }
      this.matrix[row][col] = steps[nextIdx];
      this.params.preset = 'custom';
      return steps[nextIdx];
    }

    resize(w, h, ctx) {
      this.w = Math.max(1, w);
      this.h = Math.max(1, h);
      this.seedParticles();
      if (ctx) {
        ctx.fillStyle = '#05060b';
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    seedParticles() {
      const cx = this.w * 0.5;
      const cy = this.h * 0.5;
      const spreadX = this.w * 0.42;
      const spreadY = this.h * 0.42;
      for (let i = 0; i < this.count; i++) {
        this.x[i] = clamp(cx + (Math.random() - 0.5) * 2 * spreadX, 20, this.w - 20);
        this.y[i] = clamp(cy + (Math.random() - 0.5) * 2 * spreadY, 20, this.h - 20);
        this.vx[i] = (Math.random() - 0.5) * 0.6;
        this.vy[i] = (Math.random() - 0.5) * 0.6;
        this.species[i] = i % this.speciesCount;
      }
    }

    reset(ctx) {
      this.seedParticles();
      if (ctx) {
        ctx.fillStyle = '#05060b';
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    onClick(x, y) {
      // Gentle radial pulse to perturb nearby organisms
      for (let i = 0; i < this.count; i++) {
        const dx = this.x[i] - x;
        const dy = this.y[i] - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 32000 && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / 180) * 6.5;
          this.vx[i] += (dx / d) * f;
          this.vy[i] += (dy / d) * f;
        }
      }
    }

    getParticleCountLabel() {
      return `${this.count.toLocaleString()} 生命体 · 5 物种`;
    }

    updateAndRender(ctx, dt, pointer, paletteKey) {
      if (this.spritesPalette !== paletteKey) {
        this.buildSprites(paletteKey);
      }

      const w = this.w;
      const h = this.h;
      const rMax = this.params.radius;
      const rMaxSq = rMax * rMax;
      const invRMax = 1 / rMax;
      const beta = 0.28;
      const invBeta = 1 / beta;
      const invOneMinusBeta = 1 / (1 - beta);
      const forceGain = this.params.forceGain * 0.42 * Math.min(dt * 60, 1.4);
      const friction = Math.pow(this.params.friction, Math.min(dt * 60, 1.4));

      // Build spatial hash grid
      const cols = Math.max(1, Math.ceil(w / rMax));
      const rows = Math.max(1, Math.ceil(h / rMax));
      const totalCells = cols * rows;
      if (!this.gridHead || this.gridHead.length < totalCells) {
        this.gridHead = new Int32Array(totalCells);
      }
      this.gridHead.fill(-1, 0, totalCells);

      const xArr = this.x, yArr = this.y, vxArr = this.vx, vyArr = this.vy;
      const spArr = this.species;
      const head = this.gridHead;
      const next = this.gridNext;
      const n = this.count;

      for (let i = 0; i < n; i++) {
        const cx = clamp((xArr[i] * invRMax) | 0, 0, cols - 1);
        const cy = clamp((yArr[i] * invRMax) | 0, 0, rows - 1);
        const cell = cy * cols + cx;
        next[i] = head[cell];
        head[cell] = i;
      }

      // Compute pairwise biological forces via 3x3 cell neighborhood
      const halfW = w * 0.5;
      const halfH = h * 0.5;
      const matrix = this.matrix;

      for (let i = 0; i < n; i++) {
        const xi = xArr[i];
        const yi = yArr[i];
        const rowMat = matrix[spArr[i]];
        const cx = clamp((xi * invRMax) | 0, 0, cols - 1);
        const cy = clamp((yi * invRMax) | 0, 0, rows - 1);

        let fx = 0;
        let fy = 0;

        for (let oy = -1; oy <= 1; oy++) {
          let ny = cy + oy;
          if (ny < 0) ny += rows;
          else if (ny >= rows) ny -= rows;
          const rowOff = ny * cols;

          for (let ox = -1; ox <= 1; ox++) {
            let nx = cx + ox;
            if (nx < 0) nx += cols;
            else if (nx >= cols) nx -= cols;

            let j = head[rowOff + nx];
            while (j !== -1) {
              if (j !== i) {
                let dx = xArr[j] - xi;
                let dy = yArr[j] - yi;
                if (dx > halfW) dx -= w;
                else if (dx < -halfW) dx += w;
                if (dy > halfH) dy -= h;
                else if (dy < -halfH) dy += h;

                const d2 = dx * dx + dy * dy;
                if (d2 > 0.25 && d2 < rMaxSq) {
                  const d = Math.sqrt(d2);
                  const rn = d * invRMax;
                  let f;
                  if (rn < beta) {
                    f = (rn * invBeta - 1) * 1.4;
                  } else {
                    const attr = rowMat[spArr[j]];
                    f = attr * (1 - Math.abs(2 * rn - 1 - beta) * invOneMinusBeta);
                  }
                  const invD = f / d;
                  fx += dx * invD;
                  fy += dy * invD;
                }
              }
              j = next[j];
            }
          }
        }

        // Pointer stir / attract
        if (pointer.down) {
          const dx = pointer.x - xi;
          const dy = pointer.y - yi;
          const d2 = dx * dx + dy * dy;
          if (d2 < 36000 && d2 > 4) {
            const d = Math.sqrt(d2);
            const dir = pointer.shift ? -1 : 1;
            const pf = (1 - d / 190) * 1.6 * dir;
            fx += (dx / d) * pf;
            fy += (dy / d) * pf;
          }
        }

        vxArr[i] = (vxArr[i] + fx * forceGain) * friction;
        vyArr[i] = (vyArr[i] + fy * forceGain) * friction;
      }

      // Integrate positions with toroidal wrap
      for (let i = 0; i < n; i++) {
        let x = xArr[i] + vxArr[i];
        let y = yArr[i] + vyArr[i];
        if (x < 0) x += w;
        else if (x >= w) x -= w;
        if (y < 0) y += h;
        else if (y >= h) y -= h;
        xArr[i] = x;
        yArr[i] = y;
      }

      // Soft dark trail + additive glowing organism sprites
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(5, 6, 11, 0.26)';
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      const sprites = this.sprites;
      const drawSize = 15;
      const half = drawSize * 0.5;
      for (let i = 0; i < n; i++) {
        ctx.drawImage(sprites[spArr[i]], xArr[i] - half, yArr[i] - half, drawSize, drawSize);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* =========================================================================
   * 6. MODE 04: 3D PARTICLE MORPHING (Pure WebGL 36,000 Particles + Bokeh DOF)
   * ========================================================================= */
  const MORPH_SHAPES = [
    { id: 'torus', name: '环面结' },
    { id: 'galaxy', name: '螺旋星系' },
    { id: 'helix', name: 'DNA 双螺旋' },
    { id: 'mobius', name: '莫比乌斯带' },
    { id: 'lorenz', name: '洛伦兹吸引子' }
  ];

  function generate3DShape(shapeId, count) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count);

    if (shapeId === 'torus') {
      const p = 3, q = 5;
      for (let i = 0; i < count; i++) {
        const u = (i / count) * Math.PI * 2 * 18 + Math.random() * 0.08;
        const r = Math.cos(q * u / p) * 0.48 + 1.05;
        const cx = r * Math.cos(u);
        const cy = r * Math.sin(u);
        const cz = Math.sin(q * u / p) * 0.55;
        // Tube cross-section volume
        const tubeAngle = Math.random() * Math.PI * 2;
        const tubeR = Math.pow(Math.random(), 0.65) * 0.22;
        pos[i * 3] = cx + Math.cos(tubeAngle) * tubeR;
        pos[i * 3 + 1] = cy + Math.sin(tubeAngle) * tubeR;
        pos[i * 3 + 2] = cz + Math.sin(tubeAngle * 1.3 + u) * tubeR;
        col[i] = (Math.sin(u * 2.0) * 0.5 + 0.5) * 0.8 + (tubeR / 0.22) * 0.2;
      }
    } else if (shapeId === 'galaxy') {
      const arms = 4;
      for (let i = 0; i < count; i++) {
        const arm = i % arms;
        const radius = Math.pow(Math.random(), 1.45) * 2.15;
        const spin = radius * 2.45;
        const armAngle = (arm / arms) * Math.PI * 2;
        const scatter = (Math.random() - 0.5) * (0.28 + radius * 0.14);
        const angle = armAngle + spin + scatter;
        const height = (Math.random() - 0.5) * Math.exp(-radius * 0.9) * 0.65 + (Math.random() - 0.5) * 0.06;
        pos[i * 3] = Math.cos(angle) * radius;
        pos[i * 3 + 1] = height;
        pos[i * 3 + 2] = Math.sin(angle) * radius;
        col[i] = clamp(1 - radius / 2.15, 0, 1);
      }
    } else if (shapeId === 'helix') {
      const turns = 3.6;
      const heightSpan = 3.2;
      for (let i = 0; i < count; i++) {
        const rType = Math.random();
        const t = Math.random();
        const y = (t - 0.5) * heightSpan;
        const theta = t * Math.PI * 2 * turns;
        if (rType < 0.66) {
          // Two helical backbones
          const strand = i % 2 === 0 ? 0 : Math.PI;
          const rad = 0.78 + (Math.random() - 0.5) * 0.14;
          const jitter = (Math.random() - 0.5) * 0.12;
          pos[i * 3] = Math.cos(theta + strand) * rad + jitter;
          pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.08;
          pos[i * 3 + 2] = Math.sin(theta + strand) * rad + jitter;
          col[i] = strand === 0 ? 0.25 + t * 0.45 : 0.55 + (1 - t) * 0.4;
        } else if (rType < 0.9) {
          // Base-pair rungs
          const rung = Math.floor(t * 24) / 24;
          const ry = (rung - 0.5) * heightSpan;
          const rTheta = rung * Math.PI * 2 * turns;
          const s = Math.random() * 2 - 1;
          pos[i * 3] = Math.cos(rTheta) * 0.78 * s;
          pos[i * 3 + 1] = ry + (Math.random() - 0.5) * 0.03;
          pos[i * 3 + 2] = Math.sin(rTheta) * 0.78 * s;
          col[i] = 0.78 + Math.abs(s) * 0.22;
        } else {
          // Ambient bio-luminescent dust
          const a = Math.random() * Math.PI * 2;
          const rad = 1.0 + Math.random() * 0.85;
          pos[i * 3] = Math.cos(a) * rad;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
          pos[i * 3 + 2] = Math.sin(a) * rad;
          col[i] = 0.15;
        }
      }
    } else if (shapeId === 'mobius') {
      for (let i = 0; i < count; i++) {
        const u = Math.random() * Math.PI * 2;
        const v = (Math.random() * 2 - 1) * 0.58;
        const halfU = u * 0.5;
        const r = 1.25 + v * Math.cos(halfU);
        pos[i * 3] = r * Math.cos(u);
        pos[i * 3 + 1] = v * Math.sin(halfU) * 1.15;
        pos[i * 3 + 2] = r * Math.sin(u);
        col[i] = clamp(Math.abs(v) / 0.58 * 0.65 + (Math.sin(u) * 0.5 + 0.5) * 0.35, 0, 1);
      }
    } else {
      // Lorenz Chaotic Attractor (RK4 integration)
      const sigma = 10, rho = 28, beta = 8 / 3;
      const dt = 0.0045;
      let lx = 0.1, ly = 0.0, lz = 0.0;
      // Warmup
      for (let k = 0; k < 1500; k++) {
        const dx = sigma * (ly - lx);
        const dy = lx * (rho - lz) - ly;
        const dz = lx * ly - beta * lz;
        lx += dx * dt;
        ly += dy * dt;
        lz += dz * dt;
      }
      for (let i = 0; i < count; i++) {
        const dx = sigma * (ly - lx);
        const dy = lx * (rho - lz) - ly;
        const dz = lx * ly - beta * lz;
        lx += dx * dt;
        ly += dy * dt;
        lz += dz * dt;
        const spread = 0.045;
        pos[i * 3] = lx * 0.068 + (Math.random() - 0.5) * spread;
        pos[i * 3 + 1] = (lz - 25) * 0.068 + (Math.random() - 0.5) * spread;
        pos[i * 3 + 2] = ly * 0.068 + (Math.random() - 0.5) * spread;
        col[i] = clamp((lz - 6) / 38, 0, 1);
      }
    }

    return { pos, col };
  }

  class Morph3DEngine {
    constructor(glCanvas) {
      this.canvas = glCanvas;
      this.count = 36000;
      this.params = {
        shape: 'torus',
        autoTour: true,
        turbulence: 0.72,
        pointSize: 1.0,
        orbitSpeed: 0.28
      };
      this.rotX = 0.28;
      this.rotY = 0;
      this.velRotX = 0;
      this.velRotY = 0;
      this.zoom = 4.6;
      this.morphProgress = 1;
      this.tourTimer = 0;
      this.time = 0;
      this.shapeIndex = 0;
      this.shapes = {};
      this.gl = null;
      this.ready = false;

      // Precompute all 5 sculptural point clouds
      for (const s of MORPH_SHAPES) {
        this.shapes[s.id] = generate3DShape(s.id, this.count);
      }
      this.currentShapeId = 'torus';
      this.targetShapeId = 'torus';

      this.initGL();
    }

    initGL() {
      const gl = this.canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: 'high-performance'
      });
      if (!gl) {
        this.ready = false;
        return;
      }
      this.gl = gl;

      const vsSrc = `
        attribute vec3 aFrom;
        attribute vec3 aTo;
        attribute float aColorFrom;
        attribute float aColorTo;
        attribute float aSeed;

        uniform float uProgress;
        uniform float uTime;
        uniform float uTurbulence;
        uniform float uPointSize;
        uniform float uAspect;
        uniform float uDpr;
        uniform float uZoom;
        uniform vec2 uRot;
        uniform vec2 uPointer;
        uniform float uPointerActive;

        varying float vColorT;
        varying float vAlpha;
        varying float vBlur;

        mat2 rot2(float a) {
          float s = sin(a), c = cos(a);
          return mat2(c, -s, s, c);
        }

        void main() {
          // Wave-staggered smooth morph progress
          float delay = aSeed * 0.28;
          float localP = clamp((uProgress - delay) / (1.0 - 0.28), 0.0, 1.0);
          float ease = localP * localP * (3.0 - 2.0 * localP);

          vec3 p = mix(aFrom, aTo, ease);

          // 3D Curl-like turbulence burst during morph transition
          float burst = sin(localP * 3.14159265);
          if (burst > 0.001) {
            float ph = aSeed * 6.28318 + uTime * 1.4;
            vec3 swirl = vec3(
              sin(p.y * 2.6 + ph) - cos(p.z * 2.3 - ph),
              sin(p.z * 2.6 - ph) - cos(p.x * 2.3 + ph),
              sin(p.x * 2.6 + ph) - cos(p.y * 2.3 - ph)
            );
            p += swirl * burst * uTurbulence * 0.72;
          }

          // Gentle organic breathing
          p += vec3(
            sin(uTime * 0.9 + aSeed * 19.0),
            cos(uTime * 0.8 + aSeed * 13.0),
            sin(uTime * 0.7 + aSeed * 23.0)
          ) * 0.018;

          // Camera orbit rotation
          p.xz = rot2(uRot.y) * p.xz;
          p.yz = rot2(uRot.x) * p.yz;

          // Perspective projection
          float camZ = p.z + uZoom;
          float invZ = 1.0 / max(0.35, camZ);
          float fov = 1.68;
          vec2 proj = vec2(p.x * fov * invZ / uAspect, p.y * fov * invZ);

          // Interactive pointer gentle parting in screen space
          if (uPointerActive > 0.5) {
            vec2 diff = proj - uPointer;
            diff.x *= uAspect;
            float dist = length(diff);
            if (dist < 0.38 && dist > 0.001) {
              float push = (1.0 - dist / 0.38);
              push = push * push * 0.16;
              proj += normalize(diff) * vec2(push / uAspect, push);
            }
          }

          gl_Position = vec4(proj, clamp(p.z * 0.1, -0.9, 0.9), 1.0);

          // Depth-of-field bokeh sizing
          float focalDist = abs(camZ - uZoom);
          float bokeh = clamp(focalDist * 0.55, 0.0, 1.0);
          float baseSize = (1.6 + aSeed * 2.4 + bokeh * 4.8) * uPointSize * uDpr * (4.4 * invZ);
          gl_PointSize = clamp(baseSize, 1.2, 26.0 * uDpr);

          vColorT = clamp(mix(aColorFrom, aColorTo, ease) + burst * 0.22, 0.0, 1.0);
          vAlpha = clamp((0.68 - bokeh * 0.38) * (0.45 + 0.55 * clamp(invZ * 4.2, 0.3, 1.2)), 0.08, 0.9);
          vBlur = bokeh;
        }
      `;

      const fsSrc = `
        precision mediump float;
        uniform vec3 uC0;
        uniform vec3 uC1;
        uniform vec3 uC2;
        uniform vec3 uC3;

        varying float vColorT;
        varying float vAlpha;
        varying float vBlur;

        vec3 samplePal(float t) {
          float u = clamp(t, 0.0, 1.0) * 3.0;
          if (u < 1.0) return mix(uC0, uC1, u);
          if (u < 2.0) return mix(uC1, uC2, u - 1.0);
          return mix(uC2, uC3, u - 2.0);
        }

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r2 = dot(uv, uv) * 4.0;
          if (r2 > 1.0) discard;

          // Sharp hot core + soft bokeh halo when out of focus
          float sharp = exp(-r2 * mix(6.5, 2.3, vBlur));
          float soft = pow(1.0 - r2, 1.6) * 0.55;
          float intensity = sharp + soft * vBlur;

          vec3 col = samplePal(vColorT);
          col = mix(col, vec3(1.0), sharp * 0.35);
          gl_FragColor = vec4(col, intensity * vAlpha);
        }
      `;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          console.error('Shader error:', gl.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      };

      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(prog));
        return;
      }

      this.program = prog;
      gl.useProgram(prog);

      this.loc = {
        aFrom: gl.getAttribLocation(prog, 'aFrom'),
        aTo: gl.getAttribLocation(prog, 'aTo'),
        aColorFrom: gl.getAttribLocation(prog, 'aColorFrom'),
        aColorTo: gl.getAttribLocation(prog, 'aColorTo'),
        aSeed: gl.getAttribLocation(prog, 'aSeed'),
        uProgress: gl.getUniformLocation(prog, 'uProgress'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uTurbulence: gl.getUniformLocation(prog, 'uTurbulence'),
        uPointSize: gl.getUniformLocation(prog, 'uPointSize'),
        uAspect: gl.getUniformLocation(prog, 'uAspect'),
        uDpr: gl.getUniformLocation(prog, 'uDpr'),
        uZoom: gl.getUniformLocation(prog, 'uZoom'),
        uRot: gl.getUniformLocation(prog, 'uRot'),
        uPointer: gl.getUniformLocation(prog, 'uPointer'),
        uPointerActive: gl.getUniformLocation(prog, 'uPointerActive'),
        uC0: gl.getUniformLocation(prog, 'uC0'),
        uC1: gl.getUniformLocation(prog, 'uC1'),
        uC2: gl.getUniformLocation(prog, 'uC2'),
        uC3: gl.getUniformLocation(prog, 'uC3')
      };

      // Create buffers
      this.bufFrom = gl.createBuffer();
      this.bufTo = gl.createBuffer();
      this.bufColFrom = gl.createBuffer();
      this.bufColTo = gl.createBuffer();
      this.bufSeed = gl.createBuffer();

      const seeds = new Float32Array(this.count);
      for (let i = 0; i < this.count; i++) seeds[i] = Math.random();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSeed);
      gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

      this.uploadShapePair('torus', 'torus');

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.clearColor(0.02, 0.024, 0.043, 1.0);
      this.ready = true;
    }

    uploadShapePair(fromId, toId) {
      if (!this.gl) return;
      const gl = this.gl;
      const a = this.shapes[fromId];
      const b = this.shapes[toId];

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFrom);
      gl.bufferData(gl.ARRAY_BUFFER, a.pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufTo);
      gl.bufferData(gl.ARRAY_BUFFER, b.pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColFrom);
      gl.bufferData(gl.ARRAY_BUFFER, a.col, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColTo);
      gl.bufferData(gl.ARRAY_BUFFER, b.col, gl.DYNAMIC_DRAW);
    }

    morphTo(shapeId) {
      if (!this.shapes[shapeId]) return;
      this.params.shape = shapeId;
      this.shapeIndex = MORPH_SHAPES.findIndex((s) => s.id === shapeId);
      if (shapeId === this.targetShapeId && this.morphProgress >= 0.99) {
        // Trigger a fresh curl-burst replay even on same shape
        this.morphProgress = 0;
        this.uploadShapePair(shapeId, shapeId);
        return;
      }
      this.currentShapeId = this.targetShapeId;
      this.targetShapeId = shapeId;
      this.morphProgress = 0;
      this.tourTimer = 0;
      this.uploadShapePair(this.currentShapeId, this.targetShapeId);
    }

    resize(w, h, dpr) {
      this.w = Math.max(1, w);
      this.h = Math.max(1, h);
      this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      if (this.gl) {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    reset() {
      this.rotX = 0.28;
      this.rotY = 0;
      this.velRotX = 0;
      this.velRotY = 0;
      this.zoom = 4.6;
      this.morphTo(this.targetShapeId);
    }

    onDrag(dx, dy) {
      this.velRotY += dx * 0.0042;
      this.velRotX += dy * 0.0042;
    }

    onWheel(deltaY) {
      this.zoom = clamp(this.zoom + deltaY * 0.0032, 2.3, 8.5);
    }

    getParticleCountLabel() {
      return `${this.count.toLocaleString()} WebGL 粒子`;
    }

    updateAndRender(dt, pointer, paletteKey, onAutoSwitch) {
      if (!this.ready || !this.gl) return;
      const gl = this.gl;

      this.time += dt;
      if (this.morphProgress < 1) {
        this.morphProgress = Math.min(1, this.morphProgress + dt * 0.58);
      } else if (this.params.autoTour) {
        this.tourTimer += dt;
        if (this.tourTimer > 5.2) {
          this.tourTimer = 0;
          const nextIdx = (this.shapeIndex + 1) % MORPH_SHAPES.length;
          const nextId = MORPH_SHAPES[nextIdx].id;
          this.morphTo(nextId);
          if (onAutoSwitch) onAutoSwitch(nextId);
        }
      }

      // Smooth orbit inertia
      this.rotY += this.params.orbitSpeed * dt + this.velRotY;
      this.rotX = clamp(this.rotX + this.velRotX, -1.35, 1.35);
      this.velRotX *= 0.88;
      this.velRotY *= 0.88;

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.program);

      const bindAttr = (buf, loc, size) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      bindAttr(this.bufFrom, this.loc.aFrom, 3);
      bindAttr(this.bufTo, this.loc.aTo, 3);
      bindAttr(this.bufColFrom, this.loc.aColorFrom, 1);
      bindAttr(this.bufColTo, this.loc.aColorTo, 1);
      bindAttr(this.bufSeed, this.loc.aSeed, 1);

      const stops = PALETTES[paletteKey].stops;
      gl.uniform3f(this.loc.uC0, stops[0][0] / 255, stops[0][1] / 255, stops[0][2] / 255);
      gl.uniform3f(this.loc.uC1, stops[1][0] / 255, stops[1][1] / 255, stops[1][2] / 255);
      gl.uniform3f(this.loc.uC2, stops[2][0] / 255, stops[2][1] / 255, stops[2][2] / 255);
      gl.uniform3f(this.loc.uC3, stops[3][0] / 255, stops[3][1] / 255, stops[3][2] / 255);

      gl.uniform1f(this.loc.uProgress, this.morphProgress);
      gl.uniform1f(this.loc.uTime, this.time);
      gl.uniform1f(this.loc.uTurbulence, this.params.turbulence);
      gl.uniform1f(this.loc.uPointSize, this.params.pointSize);
      gl.uniform1f(this.loc.uAspect, this.w / this.h);
      gl.uniform1f(this.loc.uDpr, this.dpr || 1);
      gl.uniform1f(this.loc.uZoom, this.zoom);
      gl.uniform2f(this.loc.uRot, this.rotX, this.rotY);

      const ndcX = (pointer.x / this.w) * 2 - 1;
      const ndcY = 1 - (pointer.y / this.h) * 2;
      gl.uniform2f(this.loc.uPointer, ndcX, ndcY);
      gl.uniform1f(this.loc.uPointerActive, pointer.inside && !pointer.down ? 1.0 : 0.0);

      gl.drawArrays(gl.POINTS, 0, this.count);
    }
  }

  /* =========================================================================
   * 7. MODE 05: AUDIO-REACTIVE NEBULA (Web Audio Synth + Live Mic FFT)
   * ========================================================================= */
  class GenerativeAudioHub {
    constructor() {
      this.ctx = null;
      this.analyser = null;
      this.freqData = null;
      this.mode = 'idle'; // 'idle' | 'synth' | 'mic'
      this.style = 'ambient'; // 'ambient' | 'pulse' | 'arp'
      this.stepTimer = null;
      this.stepIndex = 0;
      this.micStream = null;
      this.micNode = null;
      this.masterGain = null;
      this.delayNode = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.8;
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.42;

        // Lush ping-pong-like stereo echo
        this.delayNode = this.ctx.createDelay(1.0);
        this.delayNode.delayTime.value = 0.34;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.36;
        const delayFilter = this.ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 2400;

        this.delayNode.connect(delayFilter);
        delayFilter.connect(fb);
        fb.connect(this.delayNode);
        delayFilter.connect(this.masterGain);

        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    stopAll() {
      if (this.stepTimer) {
        clearInterval(this.stepTimer);
        this.stepTimer = null;
      }
      if (this.micNode) {
        try { this.micNode.disconnect(); } catch (_) {}
        this.micNode = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      this.mode = 'idle';
    }

    startSynth(style) {
      this.stopAll();
      this.style = style || this.style;
      this.ensureContext();
      this.mode = 'synth';
      this.stepIndex = 0;

      // Reconnect master to speaker when in synth mode
      try { this.analyser.connect(this.ctx.destination); } catch (_) {}

      const stepMs = this.style === 'pulse' ? 132 : this.style === 'arp' ? 145 : 175;
      this.triggerStep();
      this.stepTimer = setInterval(() => this.triggerStep(), stepMs);
    }

    async startMic() {
      this.stopAll();
      this.ensureContext();
      // Disconnect destination so mic doesn't cause feedback howl
      try { this.analyser.disconnect(this.ctx.destination); } catch (_) {}
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      this.micNode = this.ctx.createMediaStreamSource(stream);
      this.micNode.connect(this.analyser);
      this.mode = 'mic';
    }

    triggerStep() {
      if (!this.ctx || this.mode !== 'synth') return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex++;

      // D-minor / Dorian atmospheric scale frequencies
      const scale = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
      const bassRoots = [73.42, 65.41, 58.27, 65.41];
      const bar = Math.floor(step / 16) % bassRoots.length;

      // Kick drum
      const kickPattern = this.style === 'pulse'
        ? (step % 4 === 0 || step % 16 === 14)
        : (step % 4 === 0);
      if (kickPattern) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        gain.gain.setValueAtTime(0.95, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.36);
      }

      // Warm evolving bass pad on bar change
      if (step % 8 === 0) {
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassRoots[bar], now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(220, now);
        filt.frequency.exponentialRampToValueAtTime(760, now + 0.45);
        filt.frequency.exponentialRampToValueAtTime(200, now + 1.3);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 1.4);
      }

      // Shimmering arpeggio / pluck
      const arpActive = this.style === 'arp' || (step % 2 === 0) || (step % 7 === 0);
      if (arpActive) {
        const noteIdx = (step * (this.style === 'arp' ? 3 : 2) + bar * 2) % scale.length;
        const freq = scale[noteIdx] * (this.style === 'arp' && step % 4 === 3 ? 2 : 1);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = this.style === 'pulse' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const peak = this.style === 'ambient' ? 0.18 : 0.24;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.masterGain);
        gain.connect(this.delayNode);
        osc.start(now);
        osc.stop(now + 0.48);
      }

      // Crisp hi-hat shimmer in pulse/arp modes
      if (this.style !== 'ambient' && step % 2 === 1) {
        const bufSize = Math.floor(this.ctx.sampleRate * 0.04);
        const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const gain = this.ctx.createGain();
        gain.gain.value = 0.14;
        src.connect(hp);
        hp.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
      }
    }

    sampleBands(time) {
      if (this.mode !== 'idle' && this.analyser && this.freqData) {
        this.analyser.getByteFrequencyData(this.freqData);
        const d = this.freqData;
        let bass = 0, mid = 0, high = 0;
        for (let i = 0; i < 12; i++) bass += d[i];
        for (let i = 12; i < 64; i++) mid += d[i];
        for (let i = 64; i < 160; i++) high += d[i];
        return {
          bass: bass / (12 * 255),
          mid: mid / (52 * 255),
          high: high / (96 * 255),
          bins: d
        };
      }
      // Graceful simulated harmonic breath before audio starts
      const beat = Math.pow(Math.max(0, Math.sin(time * 3.1)), 6);
      const bass = 0.22 + beat * 0.46;
      const mid = 0.26 + Math.sin(time * 1.7) * 0.14 + Math.cos(time * 2.9) * 0.08;
      const high = 0.18 + Math.pow(Math.max(0, Math.sin(time * 5.2 + 1.1)), 4) * 0.35;
      return { bass, mid, high, bins: null };
    }
  }

  class AudioNebulaEngine {
    constructor() {
      this.audio = new GenerativeAudioHub();
      this.params = {
        reactivity: 1.25,
        synthStyle: 'ambient'
      };
      this.count = 2800;
      this.angle = new Float32Array(this.count);
      this.radius = new Float32Array(this.count);
      this.baseRadius = new Float32Array(this.count);
      this.speed = new Float32Array(this.count);
      this.band = new Uint8Array(this.count);
      this.size = new Float32Array(this.count);
      this.shockwaves = [];
      this.prevBass = 0;
      this.time = 0;
      this.w = 1;
      this.h = 1;
      this.latestBands = { bass: 0, mid: 0, high: 0 };
      this.seedParticles();
    }

    seedParticles() {
      for (let i = 0; i < this.count; i++) {
        this.angle[i] = Math.random() * Math.PI * 2;
        const r = 0.14 + Math.pow(Math.random(), 0.72) * 0.86;
        this.baseRadius[i] = r;
        this.radius[i] = r;
        this.speed[i] = (0.18 + (1 - r) * 0.55) * (Math.random() < 0.12 ? -1 : 1);
        this.band[i] = r < 0.38 ? 0 : r < 0.7 ? 1 : 2;
        this.size[i] = 0.9 + Math.random() * 2.1;
      }
    }

    resize(w, h, ctx) {
      this.w = Math.max(1, w);
      this.h = Math.max(1, h);
      if (ctx) {
        ctx.fillStyle = '#05060b';
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    reset(ctx) {
      this.shockwaves = [];
      this.seedParticles();
      if (ctx) {
        ctx.fillStyle = '#05060b';
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    onClick(x, y) {
      this.shockwaves.push({
        x,
        y,
        r: 16,
        maxR: Math.min(this.w, this.h) * 0.52,
        alpha: 0.75
      });
    }

    deactivate() {
      this.audio.stopAll();
    }

    getParticleCountLabel() {
      const src = this.audio.mode === 'synth' ? '合成音景' : this.audio.mode === 'mic' ? '麦克风 FFT' : '呼吸预览';
      return `${this.count.toLocaleString()} 声场粒子 · ${src}`;
    }

    updateAndRender(ctx, dt, pointer, paletteKey) {
      this.time += dt;
      const w = this.w;
      const h = this.h;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.44;
      const react = this.params.reactivity;

      const sample = this.audio.sampleBands(this.time);
      const bass = clamp(sample.bass * react, 0, 1.3);
      const mid = clamp(sample.mid * react, 0, 1.3);
      const high = clamp(sample.high * react, 0, 1.3);
      this.latestBands = { bass: Math.min(1, bass), mid: Math.min(1, mid), high: Math.min(1, high) };

      // Beat onset detector spawns luminous shockwave rings
      if (bass - this.prevBass > 0.16 && bass > 0.48 && this.shockwaves.length < 8) {
        this.shockwaves.push({ x: cx, y: cy, r: maxR * 0.22, maxR: maxR * 1.18, alpha: 0.65 });
      }
      this.prevBass = lerp(this.prevBass, bass, 0.28);

      // Soft feedback trails
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(5, 6, 11, ${(0.16 + bass * 0.08).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';

      // 1. Pulsing Energy Core Halo
      const coreR = maxR * (0.24 + bass * 0.14);
      const [cr, cg, cb] = samplePalette(paletteKey, 0.45);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 1.6);
      coreGrad.addColorStop(0, `rgba(${cr},${cg},${cb},${(0.22 + bass * 0.28).toFixed(3)})`);
      coreGrad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${(0.06 + mid * 0.08).toFixed(3)})`);
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // 2. Dual Mirrored Radial FFT Spectrum Ring
      const segs = 96;
      const ringBase = maxR * (0.27 + bass * 0.05);
      for (let layer = 0; layer < 2; layer++) {
        const [rr, rg, rb] = samplePalette(paletteKey, layer === 0 ? 0.55 : 0.9);
        ctx.strokeStyle = `rgba(${rr},${rg},${rb},${layer === 0 ? 0.62 : 0.32})`;
        ctx.lineWidth = layer === 0 ? 2.0 : 1.1;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const ang = t * Math.PI * 2 + this.time * (layer === 0 ? 0.16 : -0.1);
          const mirrorIdx = Math.floor(Math.abs(((i % segs) / segs) * 2 - 1) * 90);
          let mag;
          if (sample.bins) {
            mag = (sample.bins[mirrorIdx] / 255) * react;
          } else {
            mag = (Math.sin(t * Math.PI * 10 + this.time * 3.4) * 0.5 + 0.5) * (0.3 + bass * 0.55);
          }
          const r = ringBase + mag * maxR * (layer === 0 ? 0.28 : 0.42);
          const x = cx + Math.cos(ang) * r;
          const y = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // 3. Expanding Beat Shockwaves
      for (let k = this.shockwaves.length - 1; k >= 0; k--) {
        const sw = this.shockwaves[k];
        sw.r += dt * (260 + bass * 240);
        const progress = sw.r / sw.maxR;
        if (progress >= 1) {
          this.shockwaves.splice(k, 1);
          continue;
        }
        const [sr, sg, sb] = samplePalette(paletteKey, 0.72);
        ctx.strokeStyle = `rgba(${sr},${sg},${sb},${((1 - progress) * sw.alpha).toFixed(3)})`;
        ctx.lineWidth = 1.8 * (1 - progress) + 0.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. 2,800 Orbital Curl-Perturbed Audio Particles
      const ptrActive = pointer.inside || pointer.down;
      for (let bIdx = 0; bIdx < 3; bIdx++) {
        const energy = bIdx === 0 ? bass : bIdx === 1 ? mid : high;
        const [pr, pg, pb] = samplePalette(paletteKey, bIdx === 0 ? 0.35 : bIdx === 1 ? 0.68 : 0.96);
        ctx.fillStyle = `rgba(${pr},${pg},${pb},${clamp(0.4 + energy * 0.55, 0.3, 0.95).toFixed(3)})`;
        ctx.beginPath();

        for (let i = 0; i < this.count; i++) {
          if (this.band[i] !== bIdx) continue;
          this.angle[i] += this.speed[i] * dt * (0.45 + energy * 2.1);
          const targetR = this.baseRadius[i] * (0.92 + energy * 0.42);
          this.radius[i] = lerp(this.radius[i], targetR, 0.14);

          const ang = this.angle[i];
          const rad = this.radius[i] * maxR;
          const nWave = SimplexNoise.noise3D(Math.cos(ang) * 1.4, Math.sin(ang) * 1.4, this.time * 0.45 + bIdx);
          const rMod = rad + nWave * (26 + mid * 58);

          let x = cx + Math.cos(ang) * rMod;
          let y = cy + Math.sin(ang) * rMod;

          if (ptrActive) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 36000 && d2 > 1) {
              const d = Math.sqrt(d2);
              const f = (1 - d / 190) * (pointer.down ? 55 : 26);
              x += (dx / d) * f;
              y += (dy / d) * f;
            }
          }

          const sz = this.size[i] * (0.8 + energy * 1.15);
          ctx.moveTo(x + sz, y);
          ctx.arc(x, y, sz, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* =========================================================================
   * 8. MAIN LAB CONTROLLER & DYNAMIC UI
   * ========================================================================= */
  const MODE_META = {
    silk: {
      num: '01',
      kicker: '01 · CURL NOISE FLOW',
      tag: '01 / 05 · CURL NOISE',
      title: '丝绸流场',
      badge: 'CANVAS 2D',
      desc: '无散度旋度噪声驱动的丝绸光丝与帧反馈拖尾。移动指针制造旋涡，点击释放冲击波。'
    },
    physarum: {
      num: '02',
      kicker: '02 · PHYSARUM SLIME MOLD',
      tag: '02 / 05 · ARTIFICIAL LIFE',
      title: '黏菌生命',
      badge: '42K AGENTS',
      desc: '4.2 万个自主菌体持续探测并释放信息素，自发演化出神经网络与星系丝网。拖拽涂抹食物或屏障。'
    },
    life: {
      num: '03',
      kicker: '03 · PARTICLE LIFE',
      tag: '03 / 05 · EMERGENT RULES',
      title: '粒子生命',
      badge: 'SPATIAL HASH',
      desc: '仅凭一张 5×5 物种吸引/排斥矩阵，粒子自发涌现出捕食、共生与游动生命体。点按右侧矩阵实时改写生态规则。'
    },
    morph3d: {
      num: '04',
      kicker: '04 · 3D PARTICLE MORPHING',
      tag: '04 / 05 · WEBGL SHADERS',
      title: '3D 形态变形',
      badge: 'WEBGL · 36K',
      desc: '3.6 万颗 GPU 粒子在五种数学雕塑间螺旋爆发与重组，附带相机景深虚化。拖拽旋转视角，滚轮缩放。'
    },
    audio: {
      num: '05',
      kicker: '05 · AUDIO-REACTIVE NEBULA',
      tag: '05 / 05 · WEB AUDIO FFT',
      title: '声画联动',
      badge: 'WEB AUDIO',
      desc: '低、中、高频 FFT 能量实时驱动能量环、节拍冲击波与星云粒子。可一键播放内置合成音景或开启麦克风。'
    }
  };

  function init() {
    const stage = document.getElementById('pl-stage');
    const canvas2d = document.getElementById('pl-canvas-2d');
    const canvasGl = document.getElementById('pl-canvas-gl');
    const ctx2d = canvas2d.getContext('2d', { alpha: false });

    const tabBtns = Array.from(document.querySelectorAll('.pl-tab'));
    const btnPause = document.getElementById('pl-btn-pause');
    const btnReset = document.getElementById('pl-btn-reset');
    const btnPanel = document.getElementById('pl-btn-panel');
    const btnZen = document.getElementById('pl-btn-zen');
    const btnZenExit = document.getElementById('pl-zen-exit');
    const panelEl = document.getElementById('pl-panel');

    const panelKicker = document.getElementById('pl-panel-kicker');
    const panelTitle = document.getElementById('pl-panel-title');
    const engineBadge = document.getElementById('pl-engine-badge');
    const paletteGrid = document.getElementById('pl-palette-grid');
    const panelControls = document.getElementById('pl-panel-controls');

    const capTag = document.getElementById('pl-cap-tag');
    const capTitle = document.getElementById('pl-cap-title');
    const capDesc = document.getElementById('pl-cap-desc');
    const statCount = document.getElementById('pl-stat-count');
    const statFps = document.getElementById('pl-stat-fps');

    const engines = {
      silk: new SilkFlowEngine(),
      physarum: new PhysarumEngine(),
      life: new ParticleLifeEngine(),
      morph3d: new Morph3DEngine(canvasGl),
      audio: new AudioNebulaEngine()
    };

    const state = {
      mode: 'silk',
      palette: 'aurora',
      paused: false,
      panelOpen: true,
      zen: false,
      w: 1,
      h: 1,
      dpr: Math.min(window.devicePixelRatio || 1, 2)
    };

    const pointer = {
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      down: false,
      inside: false,
      shift: false
    };

    // Audio meter DOM refs when audio mode is mounted
    let audioMeterRefs = null;
    let audioStatusNote = null;

    /* ---- Palette Swatch Bar ---- */
    function renderPaletteBar() {
      paletteGrid.innerHTML = Object.entries(PALETTES).map(([key, pal]) => `
        <button type="button" class="pl-palette-btn ${state.palette === key ? 'is-active' : ''}" data-palette="${key}">
          <span class="pl-swatch" style="background:${paletteCssGradient(key)}"></span>
          <span>${pal.name}</span>
        </button>
      `).join('');

      paletteGrid.querySelectorAll('[data-palette]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.palette = btn.dataset.palette;
          renderPaletteBar();
          if (state.mode === 'life') renderControls(); // refresh species dot colors
        });
      });
    }

    /* ---- Slider Helper ---- */
    function makeSlider({ label, min, max, step, value, format, onChange }) {
      const wrap = document.createElement('div');
      wrap.className = 'pl-control';
      const valText = format ? format(value) : String(value);
      wrap.innerHTML = `
        <div class="pl-label-row">
          <span>${label}</span>
          <span class="pl-val">${valText}</span>
        </div>
        <input class="pl-range" type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
      `;
      const input = wrap.querySelector('input');
      const valEl = wrap.querySelector('.pl-val');
      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        valEl.textContent = format ? format(v) : String(v);
        onChange(v);
      });
      return wrap;
    }

    /* ---- Dynamic Mode Controls ---- */
    function renderControls() {
      panelControls.innerHTML = '';
      audioMeterRefs = null;
      audioStatusNote = null;

      if (state.mode === 'silk') {
        const eng = engines.silk;
        panelControls.appendChild(makeSlider({
          label: '粒子数量',
          min: 2000, max: 8000, step: 500, value: eng.params.count,
          format: (v) => `${Math.round(v).toLocaleString()}`,
          onChange: (v) => { eng.params.count = Math.round(v); }
        }));
        panelControls.appendChild(makeSlider({
          label: '涡旋细腻度 · Noise',
          min: 1.0, max: 5.5, step: 0.1, value: eng.params.noiseScale,
          format: (v) => v.toFixed(1),
          onChange: (v) => { eng.params.noiseScale = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '流动速度 · Speed',
          min: 0.4, max: 2.8, step: 0.05, value: eng.params.speed,
          format: (v) => `${v.toFixed(2)}×`,
          onChange: (v) => { eng.params.speed = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '拖尾留存 · Trails',
          min: 0.82, max: 0.985, step: 0.005, value: eng.params.persistence,
          format: (v) => `${Math.round(v * 100)}%`,
          onChange: (v) => { eng.params.persistence = v; }
        }));

        const brushBlock = document.createElement('div');
        brushBlock.className = 'pl-control';
        brushBlock.innerHTML = `
          <div class="pl-label-row"><span>鼠标力场</span></div>
          <div class="pl-pill-grid cols-3">
            <button type="button" class="pl-pill-btn ${eng.params.brush === 'vortex' ? 'is-active' : ''}" data-brush="vortex">旋涡</button>
            <button type="button" class="pl-pill-btn ${eng.params.brush === 'repel' ? 'is-active' : ''}" data-brush="repel">排斥</button>
            <button type="button" class="pl-pill-btn ${eng.params.brush === 'attract' ? 'is-active' : ''}" data-brush="attract">引力</button>
          </div>
        `;
        brushBlock.querySelectorAll('[data-brush]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.params.brush = b.dataset.brush;
            renderControls();
          });
        });
        panelControls.appendChild(brushBlock);

        const note = document.createElement('p');
        note.className = 'pl-note';
        note.textContent = '小技巧：调高「拖尾留存」至 97% 并在画面中轻划，能得到美术馆数据雕塑般的丝绸织物纹理。';
        panelControls.appendChild(note);
      }

      else if (state.mode === 'physarum') {
        const eng = engines.physarum;
        const presetBlock = document.createElement('div');
        presetBlock.className = 'pl-control';
        presetBlock.innerHTML = `
          <div class="pl-label-row"><span>生物预设 · Presets</span></div>
          <div class="pl-pill-grid">
            ${Object.entries(PHYSARUM_PRESETS).map(([k, p]) =>
              `<button type="button" class="pl-pill-btn ${eng.params.preset === k ? 'is-active' : ''}" data-preset="${k}">${p.name}</button>`
            ).join('')}
          </div>
        `;
        presetBlock.querySelectorAll('[data-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.applyPreset(b.dataset.preset);
            renderControls();
          });
        });
        panelControls.appendChild(presetBlock);

        panelControls.appendChild(makeSlider({
          label: '探测张角 · Sensor Angle',
          min: 0.15, max: 1.4, step: 0.01, value: eng.params.sensorAngle,
          format: (v) => `${Math.round((v * 180) / Math.PI)}°`,
          onChange: (v) => { eng.params.sensorAngle = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '探测距离 · Sensor Dist',
          min: 4, max: 28, step: 1, value: eng.params.sensorDist,
          format: (v) => `${Math.round(v)} px`,
          onChange: (v) => { eng.params.sensorDist = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '转向灵敏度 · Turn Speed',
          min: 0.12, max: 1.1, step: 0.02, value: eng.params.turnSpeed,
          format: (v) => v.toFixed(2),
          onChange: (v) => { eng.params.turnSpeed = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '信息素留存 · Decay',
          min: 0.88, max: 0.98, step: 0.002, value: eng.params.decay,
          format: (v) => `${(v * 100).toFixed(1)}%`,
          onChange: (v) => { eng.params.decay = v; }
        }));

        const brushBlock = document.createElement('div');
        brushBlock.className = 'pl-control';
        brushBlock.innerHTML = `
          <div class="pl-label-row"><span>画笔交互（按住拖拽）</span></div>
          <div class="pl-pill-grid">
            <button type="button" class="pl-pill-btn ${eng.params.brush === 'food' ? 'is-active' : ''}" data-brush="food">✨ 播撒信息素</button>
            <button type="button" class="pl-pill-btn ${eng.params.brush === 'void' ? 'is-active' : ''}" data-brush="void">✂ 擦除屏障</button>
          </div>
        `;
        brushBlock.querySelectorAll('[data-brush]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.params.brush = b.dataset.brush;
            renderControls();
          });
        });
        panelControls.appendChild(brushBlock);

        const actions = document.createElement('div');
        actions.className = 'pl-action-row';
        actions.innerHTML = `
          <button type="button" class="pl-action-btn" data-seed="ring">环形菌群</button>
          <button type="button" class="pl-action-btn" data-seed="scatter">全屏散播</button>
        `;
        actions.querySelectorAll('[data-seed]').forEach((b) => {
          b.addEventListener('click', () => eng.seedColony(b.dataset.seed));
        });
        panelControls.appendChild(actions);
      }

      else if (state.mode === 'life') {
        const eng = engines.life;
        const presetBlock = document.createElement('div');
        presetBlock.className = 'pl-control';
        presetBlock.innerHTML = `
          <div class="pl-label-row"><span>生态法则 · Ecosystems</span></div>
          <div class="pl-pill-grid">
            ${Object.entries(LIFE_PRESETS).map(([k, p]) =>
              `<button type="button" class="pl-pill-btn ${eng.params.preset === k ? 'is-active' : ''}" data-preset="${k}">${p.name}</button>`
            ).join('')}
          </div>
        `;
        presetBlock.querySelectorAll('[data-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.applyPreset(b.dataset.preset);
            renderControls();
          });
        });
        panelControls.appendChild(presetBlock);

        const randRow = document.createElement('div');
        randRow.className = 'pl-action-row';
        randRow.innerHTML = `<button type="button" class="pl-action-btn is-primary" id="pl-life-rand">🎲 随机生成全新生态矩阵</button>`;
        randRow.querySelector('#pl-life-rand').addEventListener('click', () => {
          eng.applyPreset('random');
          renderControls();
        });
        panelControls.appendChild(randRow);

        // Interactive 5x5 Force Matrix
        const speciesColors = PALETTES[state.palette].species;
        const matWrap = document.createElement('div');
        matWrap.className = 'pl-matrix-wrap';
        let cellsHtml = '<span></span>';
        for (let c = 0; c < 5; c++) {
          cellsHtml += `<span class="pl-matrix-dot" style="background:${speciesColors[c]};color:${speciesColors[c]}"></span>`;
        }
        for (let r = 0; r < 5; r++) {
          cellsHtml += `<span class="pl-matrix-dot" style="background:${speciesColors[r]};color:${speciesColors[r]}"></span>`;
          for (let c = 0; c < 5; c++) {
            const val = eng.matrix[r][c];
            const bg = val > 0.05
              ? `rgba(16, 185, 129, ${(0.18 + val * 0.55).toFixed(2)})`
              : val < -0.05
                ? `rgba(244, 63, 94, ${(0.18 + Math.abs(val) * 0.55).toFixed(2)})`
                : 'rgba(255,255,255,0.04)';
            const label = val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1);
            cellsHtml += `<button type="button" class="pl-matrix-cell" data-r="${r}" data-c="${c}" style="background:${bg}">${label}</button>`;
          }
        }
        matWrap.innerHTML = `
          <div class="pl-label-row">
            <span>5×5 亲和力矩阵</span>
            <span class="pl-val">绿吸 / 红斥</span>
          </div>
          <div class="pl-matrix-grid">${cellsHtml}</div>
          <p class="pl-matrix-hint">点击任意格子实时切换物种间引力与斥力；按住画布可聚集粒子（Shift 推散）。</p>
        `;
        matWrap.querySelectorAll('.pl-matrix-cell').forEach((cell) => {
          cell.addEventListener('click', () => {
            eng.cycleCell(Number(cell.dataset.r), Number(cell.dataset.c));
            renderControls();
          });
        });
        panelControls.appendChild(matWrap);

        panelControls.appendChild(makeSlider({
          label: '感知半径 · Radius',
          min: 55, max: 145, step: 5, value: eng.params.radius,
          format: (v) => `${Math.round(v)} px`,
          onChange: (v) => { eng.params.radius = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '力场强度 · Force',
          min: 0.4, max: 2.2, step: 0.05, value: eng.params.forceGain,
          format: (v) => `${v.toFixed(2)}×`,
          onChange: (v) => { eng.params.forceGain = v; }
        }));
      }

      else if (state.mode === 'morph3d') {
        const eng = engines.morph3d;
        const shapeBlock = document.createElement('div');
        shapeBlock.className = 'pl-control';
        shapeBlock.innerHTML = `
          <div class="pl-label-row"><span>3D 雕塑形态 · Morph Target</span></div>
          <div class="pl-pill-grid">
            ${MORPH_SHAPES.map((s) =>
              `<button type="button" class="pl-pill-btn ${eng.params.shape === s.id ? 'is-active' : ''}" data-shape="${s.id}">${s.name}</button>`
            ).join('')}
          </div>
        `;
        shapeBlock.querySelectorAll('[data-shape]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.morphTo(b.dataset.shape);
            renderControls();
          });
        });
        panelControls.appendChild(shapeBlock);

        const tourRow = document.createElement('div');
        tourRow.className = 'pl-action-row';
        tourRow.innerHTML = `
          <button type="button" class="pl-action-btn ${eng.params.autoTour ? 'is-primary' : ''}" id="pl-morph-tour">
            ${eng.params.autoTour ? '● 自动轮播 开' : '○ 自动轮播 关'}
          </button>
          <button type="button" class="pl-action-btn" id="pl-morph-burst">⚡ 爆裂重组</button>
        `;
        tourRow.querySelector('#pl-morph-tour').addEventListener('click', () => {
          eng.params.autoTour = !eng.params.autoTour;
          renderControls();
        });
        tourRow.querySelector('#pl-morph-burst').addEventListener('click', () => {
          eng.morphTo(eng.targetShapeId);
        });
        panelControls.appendChild(tourRow);

        panelControls.appendChild(makeSlider({
          label: '过渡紊流 · Curl Burst',
          min: 0.1, max: 1.6, step: 0.05, value: eng.params.turbulence,
          format: (v) => v.toFixed(2),
          onChange: (v) => { eng.params.turbulence = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '光斑尺寸 · Bokeh Size',
          min: 0.55, max: 1.85, step: 0.05, value: eng.params.pointSize,
          format: (v) => `${v.toFixed(2)}×`,
          onChange: (v) => { eng.params.pointSize = v; }
        }));
        panelControls.appendChild(makeSlider({
          label: '自转速度 · Orbit',
          min: 0, max: 1.0, step: 0.02, value: eng.params.orbitSpeed,
          format: (v) => v.toFixed(2),
          onChange: (v) => { eng.params.orbitSpeed = v; }
        }));

        const note = document.createElement('p');
        note.className = 'pl-note';
        note.textContent = '36,000 颗粒子由原生 WebGL GLSL 着色器并行驱动。拖拽自由旋转，滚轮推进景深，悬停可轻拨星尘。';
        panelControls.appendChild(note);
      }

      else if (state.mode === 'audio') {
        const eng = engines.audio;
        const mode = eng.audio.mode;

        const srcRow = document.createElement('div');
        srcRow.className = 'pl-action-row';
        srcRow.innerHTML = `
          <button type="button" class="pl-action-btn ${mode === 'synth' ? 'is-live' : 'is-primary'}" id="pl-audio-synth">
            ${mode === 'synth' ? '■ 停止合成音景' : '▶ 播放合成音景'}
          </button>
          <button type="button" class="pl-action-btn ${mode === 'mic' ? 'is-live' : ''}" id="pl-audio-mic">
            ${mode === 'mic' ? '■ 关闭麦克风' : '🎙 麦克风'}
          </button>
        `;
        srcRow.querySelector('#pl-audio-synth').addEventListener('click', () => {
          if (eng.audio.mode === 'synth') {
            eng.audio.stopAll();
          } else {
            eng.audio.startSynth(eng.params.synthStyle);
          }
          renderControls();
        });
        srcRow.querySelector('#pl-audio-mic').addEventListener('click', async () => {
          if (eng.audio.mode === 'mic') {
            eng.audio.stopAll();
            renderControls();
            return;
          }
          try {
            await eng.audio.startMic();
            renderControls();
          } catch (err) {
            if (audioStatusNote) {
              audioStatusNote.textContent = '未能获取麦克风权限，你可以直接点击「播放合成音景」体验真实 FFT 声画联动。';
            }
          }
        });
        panelControls.appendChild(srcRow);

        const styleBlock = document.createElement('div');
        styleBlock.className = 'pl-control';
        styleBlock.innerHTML = `
          <div class="pl-label-row"><span>合成音景风格</span></div>
          <div class="pl-pill-grid cols-3">
            <button type="button" class="pl-pill-btn ${eng.params.synthStyle === 'ambient' ? 'is-active' : ''}" data-style="ambient">深空氛围</button>
            <button type="button" class="pl-pill-btn ${eng.params.synthStyle === 'pulse' ? 'is-active' : ''}" data-style="pulse">律动脉冲</button>
            <button type="button" class="pl-pill-btn ${eng.params.synthStyle === 'arp' ? 'is-active' : ''}" data-style="arp">星际琶音</button>
          </div>
        `;
        styleBlock.querySelectorAll('[data-style]').forEach((b) => {
          b.addEventListener('click', () => {
            eng.params.synthStyle = b.dataset.style;
            if (eng.audio.mode === 'synth') {
              eng.audio.startSynth(eng.params.synthStyle);
            }
            renderControls();
          });
        });
        panelControls.appendChild(styleBlock);

        // Real-time FFT Energy Meters
        const meters = document.createElement('div');
        meters.className = 'pl-audio-meters';
        meters.innerHTML = `
          <div class="pl-meter-col">
            <div class="pl-meter-label"><span>BASS</span><span data-m="bass-v">0%</span></div>
            <div class="pl-meter-track"><div class="pl-meter-fill bass" data-m="bass"></div></div>
          </div>
          <div class="pl-meter-col">
            <div class="pl-meter-label"><span>MID</span><span data-m="mid-v">0%</span></div>
            <div class="pl-meter-track"><div class="pl-meter-fill mid" data-m="mid"></div></div>
          </div>
          <div class="pl-meter-col">
            <div class="pl-meter-label"><span>HIGH</span><span data-m="high-v">0%</span></div>
            <div class="pl-meter-track"><div class="pl-meter-fill high" data-m="high"></div></div>
          </div>
        `;
        panelControls.appendChild(meters);
        audioMeterRefs = {
          bass: meters.querySelector('[data-m="bass"]'),
          bassV: meters.querySelector('[data-m="bass-v"]'),
          mid: meters.querySelector('[data-m="mid"]'),
          midV: meters.querySelector('[data-m="mid-v"]'),
          high: meters.querySelector('[data-m="high"]'),
          highV: meters.querySelector('[data-m="high-v"]')
        };

        panelControls.appendChild(makeSlider({
          label: '频谱灵敏度 · Reactivity',
          min: 0.5, max: 2.4, step: 0.05, value: eng.params.reactivity,
          format: (v) => `${v.toFixed(2)}×`,
          onChange: (v) => { eng.params.reactivity = v; }
        }));

        const note = document.createElement('p');
        note.className = 'pl-note';
        note.textContent = mode === 'idle'
          ? '当前处于静音呼吸预览。点击「播放合成音景」可实时用 Web Audio 合成电子乐驱动 FFT 粒子，或切至麦克风跟音乐共振。'
          : mode === 'synth'
            ? 'Web Audio 实时合成器运行中：底鼓触发冲击波，和弦调制星云波纹，琶音点亮外环高频微光。'
            : '麦克风实时收音中：播放音乐或轻拍手掌，观察频谱与星云瞬态爆发。';
        audioStatusNote = note;
        panelControls.appendChild(note);
      }
    }

    /* ---- Switch Active Mode ---- */
    function switchMode(nextMode) {
      if (!engines[nextMode]) return;
      if (state.mode === 'audio' && nextMode !== 'audio') {
        engines.audio.deactivate();
      }
      state.mode = nextMode;
      const meta = MODE_META[nextMode];

      tabBtns.forEach((btn) => {
        const active = btn.dataset.mode === nextMode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      const isGL = nextMode === 'morph3d' && engines.morph3d.ready;
      canvas2d.classList.toggle('is-hidden', isGL);
      canvasGl.classList.toggle('is-hidden', !isGL);
      canvasGl.classList.toggle('is-grab', isGL);

      panelKicker.textContent = meta.kicker;
      panelTitle.textContent = meta.title;
      engineBadge.textContent = meta.badge;
      capTag.textContent = meta.tag;
      capTitle.textContent = meta.title;
      capDesc.textContent = meta.desc;
      statCount.textContent = engines[nextMode].getParticleCountLabel();

      if (nextMode === 'silk') {
        engines.silk.clear(ctx2d);
      } else if (nextMode === 'life' || nextMode === 'audio') {
        ctx2d.globalCompositeOperation = 'source-over';
        ctx2d.fillStyle = '#05060b';
        ctx2d.fillRect(0, 0, state.w, state.h);
      } else if (nextMode === 'morph3d') {
        engines.morph3d.resize(state.w, state.h, state.dpr);
      }

      renderControls();
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', `#${nextMode}`);
      }
    }

    /* ---- Resize Handling ---- */
    function handleResize() {
      const rect = stage.getBoundingClientRect();
      state.w = Math.max(1, Math.floor(rect.width));
      state.h = Math.max(1, Math.floor(rect.height));
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas2d.width = Math.round(state.w * state.dpr);
      canvas2d.height = Math.round(state.h * state.dpr);
      ctx2d.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

      engines.silk.resize(state.w, state.h, ctx2d);
      engines.physarum.resize(state.w, state.h);
      engines.life.resize(state.w, state.h, ctx2d);
      engines.morph3d.resize(state.w, state.h, state.dpr);
      engines.audio.resize(state.w, state.h, ctx2d);
    }

    /* ---- Pointer & Keyboard Events ---- */
    function bindCanvasEvents(el) {
      el.addEventListener('pointerdown', (e) => {
        const rect = el.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.lastX = pointer.x;
        pointer.lastY = pointer.y;
        pointer.down = true;
        pointer.inside = true;
        pointer.shift = e.shiftKey;
        el.setPointerCapture(e.pointerId);

        const eng = engines[state.mode];
        if (eng && eng.onClick) eng.onClick(pointer.x, pointer.y);
      });

      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const nx = e.clientX - rect.left;
        const ny = e.clientY - rect.top;
        const dx = nx - pointer.lastX;
        const dy = ny - pointer.lastY;
        pointer.x = nx;
        pointer.y = ny;
        pointer.lastX = nx;
        pointer.lastY = ny;
        pointer.inside = true;
        pointer.shift = e.shiftKey;

        if (pointer.down && state.mode === 'morph3d') {
          engines.morph3d.onDrag(dx, dy);
        }
      });

      const endPtr = () => { pointer.down = false; };
      el.addEventListener('pointerup', endPtr);
      el.addEventListener('pointercancel', endPtr);
      el.addEventListener('pointerleave', () => {
        pointer.down = false;
        pointer.inside = false;
      });

      el.addEventListener('wheel', (e) => {
        if (state.mode === 'morph3d') {
          e.preventDefault();
          engines.morph3d.onWheel(e.deltaY);
        }
      }, { passive: false });
    }

    bindCanvasEvents(canvas2d);
    bindCanvasEvents(canvasGl);

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    function togglePause() {
      state.paused = !state.paused;
      btnPause.classList.toggle('is-active', state.paused);
      btnPause.querySelector('.pl-ico-pause').hidden = state.paused;
      btnPause.querySelector('.pl-ico-play').hidden = !state.paused;
      btnPause.querySelector('span').textContent = state.paused ? '继续' : '暂停';
    }

    function togglePanel() {
      state.panelOpen = !state.panelOpen;
      panelEl.classList.toggle('is-collapsed', !state.panelOpen);
      btnPanel.classList.toggle('is-active', state.panelOpen);
      btnPanel.setAttribute('aria-expanded', state.panelOpen ? 'true' : 'false');
    }

    function toggleZen() {
      state.zen = !state.zen;
      document.body.classList.toggle('is-zen', state.zen);
      btnZenExit.hidden = !state.zen;
    }

    btnPause.addEventListener('click', togglePause);
    btnReset.addEventListener('click', () => {
      const eng = engines[state.mode];
      if (eng && eng.reset) eng.reset(ctx2d);
    });
    btnPanel.addEventListener('click', togglePanel);
    btnZen.addEventListener('click', toggleZen);
    btnZenExit.addEventListener('click', toggleZen);

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') { e.preventDefault(); togglePause(); }
      else if (e.key === 'r' || e.key === 'R') { engines[state.mode].reset(ctx2d); }
      else if (e.key === 'c' || e.key === 'C') { togglePanel(); }
      else if (e.key === 'h' || e.key === 'H' || (e.key === 'Escape' && state.zen)) { toggleZen(); }
      else if (e.key >= '1' && e.key <= '5') {
        const order = ['silk', 'physarum', 'life', 'morph3d', 'audio'];
        switchMode(order[Number(e.key) - 1]);
      }
    });

    window.addEventListener('resize', handleResize);

    /* ---- Animation Loop ---- */
    let lastTs = performance.now();
    let fpsFrames = 0;
    let fpsAccum = 0;

    function tick(now) {
      requestAnimationFrame(tick);
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(rawDt, 0.05);

      fpsFrames++;
      fpsAccum += rawDt;
      if (fpsAccum >= 0.45) {
        const fps = Math.round(fpsFrames / fpsAccum);
        statFps.textContent = `${fps} FPS`;
        statCount.textContent = engines[state.mode].getParticleCountLabel();
        fpsFrames = 0;
        fpsAccum = 0;
      }

      if (state.paused) return;

      if (state.mode === 'silk') {
        engines.silk.updateAndRender(ctx2d, dt, pointer, state.palette);
      } else if (state.mode === 'physarum') {
        engines.physarum.updateAndRender(ctx2d, dt, pointer, state.palette);
      } else if (state.mode === 'life') {
        engines.life.updateAndRender(ctx2d, dt, pointer, state.palette);
      } else if (state.mode === 'morph3d') {
        engines.morph3d.updateAndRender(dt, pointer, state.palette, () => {
          if (state.mode === 'morph3d') renderControls();
        });
      } else if (state.mode === 'audio') {
        engines.audio.updateAndRender(ctx2d, dt, pointer, state.palette);
        if (audioMeterRefs) {
          const b = engines.audio.latestBands;
          const bp = Math.round(b.bass * 100);
          const mp = Math.round(b.mid * 100);
          const hp = Math.round(b.high * 100);
          audioMeterRefs.bass.style.width = `${bp}%`;
          audioMeterRefs.bassV.textContent = `${bp}%`;
          audioMeterRefs.mid.style.width = `${mp}%`;
          audioMeterRefs.midV.textContent = `${mp}%`;
          audioMeterRefs.high.style.width = `${hp}%`;
          audioMeterRefs.highV.textContent = `${hp}%`;
        }
      }
    }

    // Boot
    handleResize();
    renderPaletteBar();
    const initialHash = (window.location.hash || '').replace('#', '');
    switchMode(engines[initialHash] ? initialHash : 'silk');
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
