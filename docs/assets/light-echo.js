/* Light Echo · woven surfaces and drifting light, rendered in WebGL 1. */
(function () {
  window.MotionEffects = window.MotionEffects || {
    _entries: new Map(),
    register(name, def) { this._entries.set(name, def); },
    get(name) { return this._entries.get(name); },
    has(name) { return this._entries.has(name); }
  };

  const PROMPT_TEXT = '深墨色展厅里的四幕光场。第一幕是一道卷起的靛蓝海浪，月牙形浪腔上方透出珍珠白，指针划过时浪尖泛金。滚动让浪脊压低成鲸背，再舒展成重瓣光花。最后一瓣落到水上，椭圆涟漪把金色倒影切成细片，点击从触点传出一圈回光。经线、光尘和四幕轮廓连续变形。';

  const CHAPTERS = [
    { index: '01', id: 'river-in', title: '初潮', en: 'First tide', accent: '#efb799',
      deep: [0.055,0.16,0.46], mid: [0.22,0.63,0.82], warm: [0.93,0.94,1.0], bg: [0.049,0.049,0.074] },
    { index: '02', id: 'creature', title: '潜游', en: 'Pelagic', accent: '#96d9dc',
      deep: [0.035,0.14,0.36], mid: [0.14,0.59,0.68], warm: [0.67,0.93,0.85], bg: [0.034,0.058,0.077] },
    { index: '03', id: 'bloom', title: '花信', en: 'Night bloom', accent: '#e7a5b2',
      deep: [0.18,0.07,0.38], mid: [0.66,0.26,0.51], warm: [1.0,0.65,0.34], bg: [0.070,0.040,0.068] },
    { index: '04', id: 'river-out', title: '余晖', en: 'Afterglow', accent: '#e3ca8c',
      deep: [0.10,0.14,0.28], mid: [0.50,0.35,0.39], warm: [1.0,0.66,0.33], bg: [0.056,0.044,0.058] }
  ];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function sampleChapterState(scrollNorm) {
    const scaled = clamp(scrollNorm, 0, 1) * (CHAPTERS.length - 1);
    const i0 = Math.min(CHAPTERS.length - 2, Math.floor(scaled));
    const i1 = i0 + 1;
    const t = smooth(scaled - i0);
    const c0 = CHAPTERS[i0];
    const c1 = CHAPTERS[i1];
    const mix3 = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    return {
      deep: mix3(c0.deep, c1.deep),
      mid:  mix3(c0.mid,  c1.mid),
      warm: mix3(c0.warm, c1.warm),
      bg:   mix3(c0.bg,   c1.bg),
      chapterIndex: Math.round(scaled)
    };
  }

  // One stroke climbs the back of the swell, hooks over the lip and sweeps
  // through the trough. The static 2D renderer follows the same Bézier path.
  const waveProfile = [
    [-2.72,-0.83], [-1.77,-0.81], [-1.62,0.24], [-0.91,0.94],
    [-0.32,1.55], [0.53,1.54], [0.74,0.61],
    [0.20,1.27], [-1.05,0.70], [-0.62,-0.10],
    [-0.14,-1.12], [1.41,-0.95], [2.67,-0.49]
  ];
  const waveSegmentsGLSL = [0,1,2,3].map(i => {
    const points = waveProfile.slice(i*3,i*3+4).map(([x,y]) => `vec2(${x.toFixed(2)},${y.toFixed(2)})`);
    const curve = `cubicArc(${points.join(', ')}, t*4.0-${i}.0)`;
    return i === 3 ? `return ${curve};` : `if (t < ${((i+1)/4).toFixed(2)}) return ${curve};`;
  }).join('\n');

  // Each of the 24 patches is a band of silk, part of a whale, or a whole petal.
  // Threads and motes use the same deformation, including during a transition.
  const SCULPTURE_VERT = `
    precision highp float;
    attribute vec4 aSample; // longitudinal position, transverse position, patch, light seed
    uniform float uTime, uScroll, uAspect, uDpr, uMotes, uGallery;
    uniform vec3 uTrail[6];
    uniform vec2 uPointerVel, uPulseOrigin;
    uniform float uPulseAge;
    varying vec3 vEye;
    varying vec4 vSilk;
    varying float vLight;

    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;
    mat2 rot2(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

    vec2 cubicArc(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
      float k = 1.0-t;
      return k*k*k*a + 3.0*k*t*(k*b+t*c) + t*t*t*d;
    }

    vec2 waveSection(float t) {
      ${waveSegmentsGLSL}
    }

    vec3 breakingWave(float u, float across, float time) {
      float surge = sin(time*0.50 - across*1.27);
      float lip = exp(-pow(abs(u-0.50)*8.0,2.0));
      float t = clamp(u + 0.024*sin(PI*u)*(surge + 0.45*sin(3.4*across)),0.0,1.0);
      vec2 section = waveSection(t);
      float peak = exp(-1.45*(across+0.26)*(across+0.26));
      float spread = pow(max(0.0,sin(u*PI)),0.69);
      section.y = -0.77 + (section.y+0.77)*(0.61+0.46*peak+0.045*surge);
      section.x += across*spread*(0.48+0.13*sin(t*TAU)) + lip*(0.22*across + 0.14*surge);
      section.y += across*spread*0.22 + lip*(0.078*cos(across*12.9-time*0.63)+0.033*sin(across*25.1));
      section.y += 0.073*sin(10.2*u+3.3*across-time*0.63)*smoothstep(0.62,0.9,u);
      return vec3(section, -0.91*across*spread + 0.16*cos(t*TAU) - 0.08);
    }

    vec3 whale(float u, float v, float patch, float time) {
      float beat = time * 1.05;
      vec3 p;
      if (patch < 16.0) {
        float theta = (patch + v) / 16.0 * TAU;
        float profile = pow(max(0.0, sin(pow(u, 0.64) * PI)), 0.51);
        float girth = profile * (0.65 - 0.54*smoothstep(0.28, 0.86, u));
        float dorsal = 0.17 * exp(-pow(abs(u-0.58)/0.049, 2.0)) * pow(max(0.0, cos(theta)), 9.0);
        p = vec3(-2.14+3.78*u, cos(theta)*girth + dorsal, sin(theta)*girth*0.89);
        p.y += 0.19*sin(u*PI) + 0.26*u*u*sin(5.0*u-beat);
      } else if (patch < 22.0) {
        float side = patch < 19.0 ? -1.0 : 1.0;
        float chord = (mod(patch-16.0,3.0)+v)/3.0*2.0-1.0;
        p = vec3(-0.96 + u*0.98 + chord*(0.13+0.19*sin(u*PI))*(1.0-u*u),
          -0.12 - 0.70*u + 0.12*u*sin(beat-u*2.0) + 0.14*chord*(1.0-u),
          side*(0.45 + 1.14*u));
      } else {
        float side = patch < 23.0 ? -1.0 : 1.0;
        float chord = (v-0.5)*(0.28+0.30*sin(PI*u))*(1.0-u);
        p = vec3(1.47 + 0.64*u*u + chord, 0.12*u*u + 0.26*sin(5.0-beat) + 0.5*chord,
          side * u * 0.97);
      }
      p.yz = rot2(0.68) * p.yz;
      p.xy = rot2(0.22 + 0.04*sin(beat*0.47)) * p.xy;
      return p;
    }

    vec3 flower(float u, float v, float patch, float time) {
      float tier = patch < 6.0 ? 0.0 : (patch < 14.0 ? 1.0 : 2.0);
      float slot = tier < 0.5 ? patch : (tier < 1.5 ? patch-6.0 : patch-14.0);
      float count = 6.0 + 2.0*tier;
      float azimuth = slot/count*TAU + (tier == 1.0 ? 0.39 : 0.08*tier) + time*0.055;
      float elevation = mix(1.05,0.17,tier*0.5) + 0.075*sin(time*0.51 + tier*0.6);
      float width = sin(pow(u,0.82)*PI)*(1.0-0.22*u);
      float len = (0.10 + u*(0.78 + 0.38*tier))*(1.0+0.035*sin(time*0.51));
      float side = (v*2.0-1.0)*(0.28+0.085*tier)*width;
      float height = len*sin(elevation) + sin(u*PI*0.82)*(0.64-0.18*tier)
        - 0.16*pow(u,2.6)*(0.4+0.3*tier) + pow(abs(2.0*v-1.0),1.85)*0.15*width - 0.34;
      float radial = len*cos(elevation);
      vec3 p = vec3(cos(azimuth)*radial - sin(azimuth)*side, height,
        sin(azimuth)*radial + cos(azimuth)*side);
      p.yz = rot2(-0.62 + 0.05*sin(time*0.3))*p.yz;
      p.xy = rot2(-0.08)*p.xy;
      return (p - vec3(0.0,-0.06,0.0))*1.29;
    }

    vec3 floatingPetal(float u, float v, float time) {
      float across = 2.0*v-1.0;
      float width = 0.61*pow(max(0.0,sin(pow(u,1.22)*PI)),0.77);
      float bend = sin(u*PI);
      vec3 petal = vec3(0.79*u*u - 0.54*bend, 1.34*u + 0.21*bend,
        0.32*bend + width*across*across*0.54);
      petal.xy += vec2(0.94,-0.31)*width*across;
      petal.y += (0.21*across*across - 0.09*u*across)*width;
      petal.z += (0.66-1.55*u)*across*width;
      petal.xy = rot2(0.055*sin(time*0.56))*petal.xy;
      petal.xy *= 1.0 + 0.16*(1.0-smoothstep(0.6,1.15,uAspect));
      return petal + vec3(0.10, -0.30 + 0.018*sin(time*0.72), 0.0);
    }

    vec3 afterglow(float u, float v, float patch, float time) {
      if (patch >= 23.0) return floatingPetal(u,v,time);
      float radius = (patch+v)/23.0;
      float angle = u*TAU;
      float r = 2.85*radius*(1.0+0.011*sin(3.0*angle+radius*7.2-time*0.27));
      float z = r*sin(angle);
      float wave = sin(radius*TAU*3.2 - time*0.81);
      return vec3(0.10 + r*cos(angle), -0.30 - 0.32*z + 0.037*wave*(1.0-radius), z*0.35);
    }

    vec3 formation(float index, float u, float v, float patch, float fiber) {
      float across = (patch+v)/24.0*2.0-1.0;
      if (fiber > 0.0) {
        float side = patch < 1.0 ? -1.0 : 1.0;
        float spread = 0.043 + 0.12*(0.5+0.5*sin(u*TAU + fiber*0.11 + uTime*0.18));
        across = side*(1.0 + spread*fiber + (v-0.5)*0.017);
      }
      if (index < 0.5) return breakingWave(u, across, uTime);
      if (index < 1.5) return whale(u, v, patch, uTime);
      if (index < 2.5) return flower(u, v, patch, uTime);
      return afterglow(u, v, patch, uTime);
    }

    void main() {
      float seed = aSample.w;
      float u = aSample.x;
      float v = aSample.y;
      float patch = aSample.z;
      float lane = (patch+v)/24.0;
      float tide = 1.0-smoothstep(0.0,0.96,uScroll);
      float dusk = smoothstep(2.24,2.97,uScroll);
      if (uMotes > 0.5) {
        u = fract(u + uTime*(0.014 + seed*0.009));
        float toLip = 2.0*u-1.0;
        u = mix(u,0.50 + 0.5*toLip*abs(toLip),0.92*tide);
      }
      float chapter = min(2.0, floor(uScroll));
      float delay = 0.10*u + 0.08*lane;
      float morph = smoothstep(delay, 0.82+delay, uScroll-chapter);
      float fiber = max(0.0, -seed);
      if (fiber > 0.0 && uScroll >= 0.68) {
        gl_Position = vec4(2.0,2.0,0.0,1.0);
        return;
      }
      vec3 p;
      if (chapter == 2.0 && morph > 0.0 && morph < 1.0) {
        vec3 origin = flower(u,v,patch,uTime);
        vec3 rest = afterglow(u,v,patch,uTime);
        if (patch >= 23.0) {
          float fall = smoothstep(0.0,0.76,morph);
          p = mix(origin,rest,fall);
          p.xy += vec2(-0.41,0.87)*sin(fall*PI);
        } else {
          vec3 contact = vec3(0.10,-0.30,0.0);
          float fold = smoothstep(0.01,0.77,morph);
          float spread = smoothstep(0.51,1.0,morph);
          p = contact + (origin-contact)*(1.0-fold) + (rest-contact)*spread;
        }
      } else if (chapter == 0.0 && morph > 0.0 && morph < 1.0) {
        float back = sin(u*PI);
        vec3 ridge = vec3(-2.13+4.18*u, (0.62+0.18*cos(lane*TAU))*back - 0.18*u,
          0.48*back*sin(lane*TAU));
        p = mix(formation(0.0,u,v,patch,fiber),ridge,smoothstep(0.0,0.76,morph));
        p = mix(p,whale(u,v,patch,uTime),smoothstep(0.33,1.0,morph));
      } else if (morph >= 1.0) p = formation(chapter+1.0, u, v, patch, fiber);
      else {
        p = formation(chapter, u, v, patch, fiber);
        if (morph > 0.0) {
          p = mix(p, formation(chapter+1.0, u, v, patch, fiber), morph);
          float lift = sin(morph*PI);
          p.y += lift*0.38*sin(u*PI+lane*2.3);
          p.xz = rot2(lift*(lane-0.5)*0.67)*p.xz;
        }
      }
      if (uMotes > 0.5) {
        // A few motes detach from the weave. Most skim its surface.
        float orbit = 0.008 + pow(seed, 4.0)*0.82;
        orbit *= mix(1.0,0.08 + 0.68*exp(-pow(abs(u-0.48)*8.0,2.0)),tide);
        orbit *= mix(1.0,0.065,dusk);
        float phase = aSample.x*113.7 + patch*5.47 + seed*17.9 + uTime*0.16;
        p += orbit * vec3(cos(phase), sin(phase*1.13), cos(phase*0.81));
      }
      float portrait = 1.0-smoothstep(0.62,1.27,uAspect);
      p.xy = rot2(-portrait*mix(0.71,0.18,tide)*(1.0-dusk) + 0.043*sin(uTime*0.19)*(1.0-dusk)) * p.xy;
      p.xz = rot2(0.10*sin(uTime*0.21) + 0.095*uTrail[0].x*uTrail[0].z) * p.xz;
      p.yz = rot2(0.06*cos(uTime*0.17) - 0.085*uTrail[0].y*uTrail[0].z) * p.yz;
      vEye = p;
      float heightFit = mix(0.389, 0.346, smoothstep(1.86,2.28,uAspect));
      float widthFit = mix(0.398,0.316,max(tide,dusk));
      float scale = min(heightFit, uAspect * mix(0.327,widthFit,portrait));
      vec2 offset = uGallery * vec2(0.15*(1.0-portrait), mix(0.085,0.06,portrait));
      vec2 metric = vec2(uAspect,1.0);
      vec2 pos = p.xy * scale * (5.6 / (5.6-p.z)) + offset*metric;
      float glow = 0.0;
      if (uTrail[0].z > 0.002) {
        for (int i=0; i<6; i++) {
          vec2 delta = pos - uTrail[i].xy*metric;
          float falloff = exp(-dot(delta,delta)*23.0)*uTrail[i].z;
          pos += (delta*0.06 + uPointerVel*0.009)*falloff;
          glow += falloff*0.16;
        }
      }
      float crestGlint = 0.5+0.5*cos(13.0*lane-1.8*uTime);
      glow += tide*uTrail[0].z*0.58*crestGlint*crestGlint*exp(-pow(abs(u-0.46)*6.8,2.0));
      if (uPulseAge >= 0.0) {
        vec2 delta = pos - uPulseOrigin*metric;
        float dist = length(delta*vec2(1.0,1.0+1.75*dusk));
        float wave = (dist-uPulseAge*0.80)*11.0;
        float crest = exp(-wave*wave)*(1.0-smoothstep(0.1,2.1,uPulseAge));
        pos += delta/max(0.002,dist)*crest*0.032;
        glow += crest*0.88;
      }
      gl_Position = vec4(pos/metric, clamp(-p.z*0.22,-0.9,0.9), 1.0);
      vSilk = vec4(u, lane, patch + v, glow);
      vLight = seed;
      gl_PointSize = clamp(uDpr*(0.82 + 1.32*seed + 3.0*pow(max(seed,0.0),18.0))*(1.0+glow*0.23),1.0,15.0);
    }
  `;

  const SCULPTURE_FRAG = `
    #ifdef GL_OES_standard_derivatives
    #extension GL_OES_standard_derivatives : enable
    #endif
    precision highp float;
    uniform vec3 uColDeep, uColMid, uColWarm;
    uniform float uMotes, uTime, uScroll;
    varying vec3 vEye;
    varying vec4 vSilk;
    varying float vLight;

    float thread(float phase, float width) {
      float d = abs(fract(phase+0.5)-0.5);
      #ifdef GL_OES_standard_derivatives
        float footprint = max(0.001,fwidth(phase));
      #else
        float footprint = 0.14;
      #endif
      float line = 1.0-smoothstep(width, width+footprint*0.72, d);
      return mix(line, 2.0*width, smoothstep(0.20,0.56,footprint));
    }

    vec3 waterLight(float u, float radius, float glow, float time) {
      float angle = u*6.2831853;
      vec2 q = 2.85*radius*vec2(cos(angle), sin(angle));
      float phase = radius*3.2 - time*0.129 + 0.012*sin(5.0*angle+radius*11.0-time*0.34);
      float breakUp = 0.5+0.5*sin(6.1*q.x+1.2*sin(angle*4.0)+radius*6.5+time*0.29);
      float ring = thread(phase,0.016);
      float wake = thread(phase+0.085,0.010);
      float facing = 0.5+0.5*sin(angle+0.85 + 0.19*sin(radius*17.0-time*0.37));
      float shimmer = 0.70+0.30*sin(9.0*q.x + 3.5*q.y + time*0.67);
      float edge = (1.0-smoothstep(0.75,1.0,radius))*smoothstep(0.004,0.065,radius);
      float glintX = q.x - 0.21*q.y - 0.075*sin(q.y*6.3-time*0.45);
      float streak = exp(-glintX*glintX/(0.022 + 0.07*radius));
      float flecks = pow(0.5+0.5*cos(q.y*39.0+1.7*sin(q.x*12.0+q.y*4.1)-time*0.81),6.0);
      vec3 silver = mix(vec3(0.10,0.23,0.38), vec3(0.83,0.54,0.29), pow(facing,3.0));
      vec3 water = silver*(ring+0.27*wake)*(0.036+0.59*facing*facing)*(0.26+0.74*breakUp)*shimmer;
      float farSide = max(0.0,-sin(angle));
      water += vec3(0.18,0.27,0.39)*wake*0.12*farSide;
      water += vec3(1.0,0.52,0.21)*streak*(0.05+0.84*flecks)*(0.72+0.28*breakUp)*exp(-1.8*radius);
      water += vec3(1.0,0.67,0.34)*glow*glow*(0.12 + 0.69*ring + 0.19*flecks);
      return water*edge;
    }

    void main() {
      float u = vSilk.x, lane = vSilk.y;
      float depth = smoothstep(-0.95, 0.95, vEye.z);
      float bank = 0.5+0.5*sin(u*8.9 + lane*2.4 + 0.12*sin(uTime*0.23));
      float tint = clamp(0.76*bank + 0.31*depth,0.0,1.0);
      vec3 col = mix(uColDeep, uColMid, smoothstep(0.08,0.66,tint));
      col = mix(col, uColWarm, smoothstep(0.54,0.93,tint));
      float tide = 1.0-smoothstep(0.0,0.96,uScroll);
      float dusk = smoothstep(2.33,2.98,uScroll);
      float lip = exp(-pow(abs(u-0.45)*6.6,2.0));
      vec3 sea = mix(vec3(0.034,0.09,0.39), vec3(0.11,0.45,0.82), depth*0.68+0.24*bank);
      sea = mix(sea,vec3(0.85,0.94,1.0), lip*(0.48+0.44*depth));
      sea = mix(sea,vec3(1.0,0.67,0.33), clamp(vSilk.w*1.6,0.0,1.0)*(0.25+0.75*lip));
      col = mix(col,sea,tide);
      if (uMotes > 0.5) {
        vec2 q = gl_PointCoord*2.0-1.0;
        float r = dot(q,q);
        float core = exp(-r*5.0);
        float flare = pow(vLight,24.0) * (exp(-abs(q.x)*15.0)+exp(-abs(q.y)*15.0))*0.16;
        float fade = smoothstep(0.0,0.05,u)*(1.0-smoothstep(0.95,1.0,u));
        float shine = 0.27 + 0.22*sin(uTime*0.69 + vLight*86.0) + 0.54*vLight*vLight;
        shine *= mix(1.0,0.16 + 1.55*lip,tide);
        shine *= mix(1.0,vSilk.z < 23.0 ? 0.040 : 0.35,dusk);
        vec3 mote = mix(col, vec3(1.0,0.86,0.68), 0.16+0.34*vLight);
        gl_FragColor = vec4(mote*(core+flare)*shine*fade*(1.0-smoothstep(0.65,1.0,r))*(0.52+vSilk.w),1.0);
        return;
      }
      if (vLight < 0.0) {
        float show = (1.0-smoothstep(0.0,0.68,uScroll))*exp(-pow(abs(u-0.45)*9.0,2.0))*0.43;
        float ends = sin(u*3.14159);
        gl_FragColor = vec4(mix(col,vec3(1.0,0.85,0.79),0.24) * ends*ends * show *
          (0.16 + depth*0.33) * (1.0 + 0.45*sin(u*16.0-uTime*0.8)),1.0);
        return;
      }
      #ifdef GL_OES_standard_derivatives
        vec3 normal = normalize(cross(dFdx(vEye),dFdy(vEye)));
        float grazing = 1.0 - abs(normal.z);
        float sheen = pow(abs(dot(normal, normalize(vec3(-0.37,0.67,0.64)))), 4.0);
      #else
        float grazing = 0.32;
        float sheen = bank*0.56;
      #endif
      float flower = 1.0-smoothstep(0.0,1.0,abs(uScroll-2.0));
      float phase = vSilk.z*mix(2.75,14.0,flower) + 0.09*sin(u*18.0 + lane*9.0);
      phase += tide*(0.53*sin(8.0*u+5.0*lane-uTime*0.44)+0.21*sin(19.0*u-8.0*lane+uTime*0.28));
      float warp = thread(phase, 0.072);
      float selvedge = pow(abs(2.0*lane-1.0),16.0);
      float rim = grazing*grazing;
      float slowLight = 0.5+0.5*cos(9.0*u-0.43*uTime + 2.0*lane);
      float current = pow(slowLight,5.0);
      float intensity = 0.055 + 0.23*sheen + 0.24*rim;
      intensity += warp*(0.30+0.95*sheen+0.56*current+0.63*rim+0.65*selvedge);
      col = mix(col, vec3(1.0,0.87,0.74), 0.19*sheen + 0.19*rim + 0.24*vSilk.w);
      float specular = pow(sheen,3.0) * (0.20+0.80*current);
      col += vec3(0.58,0.47,0.38) * specular;
      float cetacean = 1.0-smoothstep(0.0,0.32,abs(uScroll-1.0));
      float cheek = abs(abs(vSilk.z-8.0)-3.53);
      float eye = exp(-pow(abs(u-0.245)*126.0,2.0) - cheek*cheek*62.0);
      float jaw = exp(-pow(abs(cheek-0.10 - (0.24-u)*2.9)*16.0,2.0))
        * (1.0-smoothstep(0.17,0.245,u));
      col += vec3(0.72,0.89,0.81) * cetacean * (3.8*eye + 0.30*jaw);
      float opacity = smoothstep(0.0,0.042,u)*(1.0-smoothstep(0.955,1.0,u));
      float caustic = pow(0.5+0.5*cos(16.0*u-9.0*lane+2.4*sin(6.0*lane+4.0*u)-uTime*0.46),5.0);
      col += tide*vec3(0.02,0.22,0.24)*caustic;
      float crest = exp(-pow(abs(u-0.436)*11.0,2.0));
      intensity += tide*((0.09+0.43*warp)*crest + 0.10*caustic);
      vec3 light = col * intensity * (1.0-0.19*flower) * (0.45+0.72*depth) * (1.0+vSilk.w) * opacity;
      if (dusk > 0.0) {
        if (vSilk.z < 23.0) {
          light = mix(light,waterLight(u,vSilk.z/23.0,vSilk.w,uTime),smoothstep(2.40,2.83,uScroll));
        } else {
          float side = 2.0*(vSilk.z-23.0)-1.0;
          float vein = thread(15.0*u - 4.8*abs(side) + 2.1*side*side*sin(3.1*u),0.040);
          float silkThread = thread(side*18.0 + 0.75*sin(5.2*u+1.3*side),0.046);
          float midrib = exp(-abs(side-0.09*sin(5.0*u))*51.0);
          float hem = smoothstep(0.80,1.0,abs(side));
          vec3 silk = mix(vec3(0.38,0.15,0.29),vec3(0.94,0.39,0.24),smoothstep(-0.52,0.46,side+0.43*u));
          silk = mix(silk,vec3(1.0,0.76,0.44),0.57*hem + 0.35*u);
          float petalLight = 0.15+0.28*sheen+0.15*vein+0.50*silkThread+0.33*midrib+0.66*hem+0.15*current;
          light = mix(light,silk*petalLight*(0.70+0.45*depth)*(1.0+vSilk.w),dusk);
        }
      }
      gl_FragColor = vec4(light,1.0);
    }
  `;

  const QUAD_VERT = `
    precision highp float;
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const BLUR_FRAG = `
    precision highp float;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    uniform float uExtract;
    varying vec2 vUv;

    vec3 sampleC(vec2 uv) {
      vec3 c = texture2D(uTex, uv).rgb;
      if (uExtract > 0.5) {
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float keep = smoothstep(0.12, 0.68, lum);
        return c * keep * 1.38;
      }
      return c;
    }

    void main() {
      vec3 sum = sampleC(vUv) * 0.227027;
      sum += sampleC(vUv + uDir * 1.384615) * 0.316216;
      sum += sampleC(vUv - uDir * 1.384615) * 0.316216;
      sum += sampleC(vUv + uDir * 3.230769) * 0.070270;
      sum += sampleC(vUv - uDir * 3.230769) * 0.070270;
      gl_FragColor = vec4(sum, 1.0);
    }
  `;

  const COMPOSITE_FRAG = `
    precision highp float;
    uniform sampler2D uScene;
    uniform sampler2D uBloomTight;
    uniform sampler2D uBloomWide;
    uniform vec3  uBgTint;
    uniform float uScrollVel;
    varying vec2 vUv;

    vec3 acesFilm(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float radial = length(centered);

      // Deep velvety midnight cosmos subtly tinted by active palette
      vec3 bg = mix(uBgTint, vec3(0.019, 0.022, 0.035), smoothstep(0.0, 0.88, radial));

      // Subtle optical prismatic dispersion on lens edges & during scroll
      float ca = (0.0014 + clamp(abs(uScrollVel) * 0.0032, 0.0, 0.006)) * radial;
      vec2 caOff = centered * ca;

      vec3 sharp;
      sharp.r = texture2D(uScene, vUv + caOff).r;
      sharp.g = texture2D(uScene, vUv).g;
      sharp.b = texture2D(uScene, vUv - caOff).b;

      vec3 tight;
      tight.r = texture2D(uBloomTight, vUv + caOff * 1.5).r;
      tight.g = texture2D(uBloomTight, vUv).g;
      tight.b = texture2D(uBloomTight, vUv - caOff * 1.5).b;

      vec3 wide = texture2D(uBloomWide, vUv).rgb;

      vec3 hdr = bg + sharp * 0.92 + tight * 0.24 + wide * 0.21;
      vec3 mapped = acesFilm(hdr * 1.14);

      float vig = 1.0 - smoothstep(0.46, 1.12, radial) * 0.34;
      mapped *= vig;

      // Dither the dark gradients at display resolution.
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))));
      gl_FragColor = vec4(mapped + (grain-0.5)*0.007, 1.0);
    }
  `;

  function buildSculpture(quality) {
    const segments = quality === 'card' ? 60 : 174;
    const across = quality === 'card' ? 4 : 9;
    const vertices = [];
    const triangles = [];
    for (let patch = 0; patch < 24; patch++) {
      const start = vertices.length / 4;
      for (let row = 0; row <= across; row++) {
        for (let col = 0; col <= segments; col++) {
          vertices.push(col / segments, row / across, patch, 0);
          if (row === across || col === segments) continue;
          const a = start + row * (segments + 1) + col;
          const b = a + segments + 1;
          triangles.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
    // Fine detached selvedges catch the light beyond the main membrane.
    for (const patch of [0, 23]) {
      for (let fiber = 1; fiber <= 3; fiber++) {
        const start = vertices.length / 4;
        for (let col = 0; col <= segments; col++) {
          vertices.push(col/segments, 0, patch, -fiber, col/segments, 1, patch, -fiber);
          const a = start + 2*col;
          if (col < segments) triangles.push(a, a+1, a+2, a+2, a+1, a+3);
        }
      }
    }
    const moteStart = vertices.length / 4;
    const moteCount = quality === 'card' ? 1200 : (quality === 'medium' ? 4800 : 9600);
    let seed = 712943;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < moteCount; i++) vertices.push(rand(), rand(), i % 24, rand());
    return { vertices: new Float32Array(vertices), triangles: new Uint16Array(triangles), moteStart, moteCount };
  }

  // ============================================================
  // WebGL Helpers
  // ============================================================
  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('Shader compile failed: ' + info);
    }
    return s;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error('Program link failed: ' + info);
    }
    return prog;
  }

  function createRenderTarget(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { fbo, tex, w, h };
  }

  function destroyRenderTarget(gl, rt) {
    if (!rt) return;
    gl.deleteFramebuffer(rt.fbo);
    gl.deleteTexture(rt.tex);
  }

  function createFallback2D(canvas, opts) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    let scrollTarget = opts.initialScroll || 0;
    let scrollCur = scrollTarget;
    let running = false, raf = 0, time = 0, last = 0;

    const strandCount = opts.quality === 'card' ? 20 : 44;
    const steps = 76;
    const tau = 2 * Math.PI;
    const petalRows = Math.floor(strandCount*0.42);
    let pointer = null;
    let pulse = null;

    function wavePoint(u, lane) {
      const segment = Math.min(3,Math.floor(4*u));
      const t = 4*u-segment, k = 1-t;
      const [a,b,c,d] = waveProfile.slice(segment*3,segment*3+4);
      const point = a.map((value,j) => k*k*k*value + 3*k*t*(k*b[j]+t*c[j]) + t*t*t*d[j]);
      const across = 2*lane-1;
      const spread = Math.sin(Math.PI*u)**0.69;
      point[0] += across*spread*(0.48+0.13*Math.sin(u*tau));
      point[1] = -0.77 + (point[1]+0.77)*(0.61+0.46*Math.exp(-1.45*(across+0.26)**2)) + across*spread*0.22;
      return point;
    }

    // Precompute four line drawings so an unavailable GPU still leaves a scrollable work.
    const plates = CHAPTERS.map((_, chapter) => {
      const vertices = new Float32Array(strandCount * (steps + 1) * 2);
      let offset = 0;
      for (let row = 0; row < strandCount; row++) {
        const lane = row / (strandCount - 1);
        for (let col = 0; col <= steps; col++) {
          const u = col / steps;
          let x, y;
          if (chapter === 0) {
            [x,y] = wavePoint(u,lane);
          } else if (chapter === 1) {
            if (lane < 0.74) {
              x = -2.14 + 3.73*u;
              y = Math.sin(lane/0.74*tau)*Math.sin(Math.PI*u**0.62)**0.65*(0.67-0.52*u) + 0.18*Math.sin(u*Math.PI);
            } else if (lane < 0.90) {
              x = -0.9 + u + (lane-0.82)*3.5*Math.sin(u*Math.PI);
              y = -0.22-0.7*u;
            } else {
              x = 1.53 + 0.50*u + (lane-0.95)*5*Math.sin(u*Math.PI);
              y = (lane < 0.95 ? -0.5 : 0.6)*u;
            }
            y -= x*0.17;
          } else if (chapter === 2) {
            const angle = (row % 11)/11*tau;
            const side = (Math.floor(row/11)/Math.ceil(strandCount/11)-0.5)*Math.sin(u*Math.PI);
            x = 1.85*u*Math.cos(angle) - side*Math.sin(angle);
            y = 1.3*u*Math.sin(angle) + side*Math.cos(angle) + 0.40*Math.sin(u*Math.PI);
          } else {
            if (row < petalRows) {
              const side = 2*row/(petalRows-1)-1;
              const width = 0.61*Math.sin(Math.PI*u**1.22)**0.77;
              x = 0.10 + 0.79*u*u - 0.54*Math.sin(Math.PI*u) + 0.94*width*side;
              y = -0.30 + 1.34*u + 0.21*Math.sin(Math.PI*u) + width*(0.21*side*side-0.31*side);
            } else {
              const band = (row-petalRows)/(strandCount-petalRows)*3;
              const r = 0.59 + Math.floor(band)*0.81 + (band%1)*0.056;
              x = 0.10 + r*Math.cos(tau*u);
              y = -0.30 - 0.32*r*Math.sin(tau*u);
            }
          }
          vertices[offset++] = x;
          vertices[offset++] = y;
        }
      }
      return vertices;
    });
    let width, height, dpr;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      ctx.fillStyle = '#090a11';
      ctx.fillRect(0, 0, width, height);
      const st = sampleChapterState(scrollCur);
      const scaled = scrollCur * (plates.length - 1);
      const index = Math.min(plates.length - 2, Math.floor(scaled));
      const fraction = smooth(scaled - index);
      const scale = Math.min(width*0.158, height*0.21);
      const cssColor = rgb => 'rgb(' + rgb.map(v => Math.round(v*255)).join(',') + ')';
      ctx.save();
      ctx.translate(width*(opts.quality === 'high' && width > height ? 0.565 : 0.5), height*0.46);
      const dusk = index === 2 ? fraction : 0;
      ctx.rotate((width < height ? -0.38 : -0.08)*(1-dusk));
      ctx.scale(scale,-scale);
      const ink = ctx.createLinearGradient(-1.6,0.8,1.6,-0.8);
      ink.addColorStop(0,cssColor(st.warm));
      ink.addColorStop(0.46,cssColor(st.mid));
      ink.addColorStop(1,cssColor(st.warm));
      const waterInk = ctx.createLinearGradient(-1.8,0,1.6,-0.3);
      waterInk.addColorStop(0,'#253242');
      waterInk.addColorStop(0.52,'#f5c68e');
      waterInk.addColorStop(0.72,'#79778a');
      waterInk.addColorStop(1,'#393d53');
      ctx.lineWidth = 0.9/scale;
      let offset = 0;
      for (let row = 0; row < strandCount; row++) {
        ctx.beginPath();
        const water = row >= petalRows ? dusk : 0;
        ctx.strokeStyle = water > 0.55 ? waterInk : ink;
        ctx.globalAlpha = (0.38+0.25*Math.cos(row*0.17-time*0.36))*(1-0.66*water);
        for (let col = 0; col <= steps; col++) {
          const x = lerp(plates[index][offset], plates[index+1][offset], fraction);
          let y = lerp(plates[index][offset+1], plates[index+1][offset+1], fraction)
            + (0.042-0.036*water)*Math.sin(time*0.65+x*1.8+row*0.04);
          if (index === 2 && row < petalRows) y += 0.62*Math.sin(fraction*Math.PI);
          if (col === 0) ctx.moveTo(x,y);
          else ctx.lineTo(x,y);
          offset += 2;
        }
        ctx.stroke();
      }
      ctx.restore();
      if (pointer && scaled < 0.8) {
        const x = (0.5+pointer.x*0.5)*width, y = (0.5-pointer.y*0.5)*height;
        const glint = ctx.createRadialGradient(x,y,0,x,y,scale*0.55);
        glint.addColorStop(0,'rgba(255,196,111,0.22)');
        glint.addColorStop(1,'rgba(255,196,111,0)');
        ctx.fillStyle = glint;
        ctx.fillRect(x-scale,y-scale,scale*2,scale*2);
      }
      if (pulse && dusk > 0) {
        const age = time-pulse.at;
        if (age >= 1.7) pulse = null;
        else {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,209,139,' + 0.62*dusk*(1-age/1.7)**2 + ')';
          ctx.beginPath();
          const radius = scale*(0.04+age*1.65);
          ctx.ellipse((0.5+0.5*pulse.x)*width,(0.5-0.5*pulse.y)*height,radius,0.34*radius,0,0,tau);
          ctx.stroke();
          ctx.restore();
        }
      }
      opts.onFrame?.(scrollCur, st, 0, null);
    }

    function loop(now) {
      if (!running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      time += dt;
      scrollCur = lerp(scrollCur, scrollTarget, 1 - Math.exp(-dt*8.6));
      draw();
      raf = requestAnimationFrame(loop);
    }

    resize();
    draw();
    return {
      isWebGL: false,
      setScroll(v) { scrollTarget = clamp(v, 0, 1); if (!running) { scrollCur = scrollTarget; draw(); } },
      setPointer(x,y,active) { pointer = active ? { x,y } : null; },
      triggerPulse(x=0,y=0) { pulse = { x,y,at:time }; },
      renderOnce() { scrollCur = scrollTarget; draw(); },
      start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
      stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      resize() { resize(); draw(); },
      destroy() { running = false; if (raf) cancelAnimationFrame(raf); }
    };
  }

  // ============================================================
  // Core WebGL Engine
  // ============================================================
  function createEngine(canvas, options = {}) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance'
    });
    if (!gl) return createFallback2D(canvas, options);

    const quality = options.quality || 'high';
    gl.getExtension('OES_standard_derivatives');
    let particleProg, blurProg, compositeProg;
    try {
      particleProg = createProgram(gl, SCULPTURE_VERT, SCULPTURE_FRAG);
      blurProg = createProgram(gl, QUAD_VERT, BLUR_FRAG);
      compositeProg = createProgram(gl, QUAD_VERT, COMPOSITE_FRAG);
    } catch (err) {
      console.warn('[light-echo] WebGL shader fallback:', err);
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      return createFallback2D(replacement, options);
    }
    const mesh = buildSculpture(quality);
    const sampleVBO = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sampleVBO);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);

    const quadVBO = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const sampleAttr = gl.getAttribLocation(particleProg, 'aSample');
    const pU = {
      motes: gl.getUniformLocation(particleProg, 'uMotes'),
      gallery: gl.getUniformLocation(particleProg, 'uGallery'),
      time: gl.getUniformLocation(particleProg, 'uTime'),
      scroll: gl.getUniformLocation(particleProg, 'uScroll'),
      aspect: gl.getUniformLocation(particleProg, 'uAspect'),
      dpr: gl.getUniformLocation(particleProg, 'uDpr'),
      trail: gl.getUniformLocation(particleProg, 'uTrail[0]'),
      pointerVel: gl.getUniformLocation(particleProg, 'uPointerVel'),
      pulseAge: gl.getUniformLocation(particleProg, 'uPulseAge'),
      pulseOrigin: gl.getUniformLocation(particleProg, 'uPulseOrigin'),
      colDeep: gl.getUniformLocation(particleProg, 'uColDeep'),
      colMid: gl.getUniformLocation(particleProg, 'uColMid'),
      colWarm: gl.getUniformLocation(particleProg, 'uColWarm')
    };

    const bAttrPos = gl.getAttribLocation(blurProg, 'aPos');
    const bU = {
      tex: gl.getUniformLocation(blurProg, 'uTex'),
      dir: gl.getUniformLocation(blurProg, 'uDir'),
      extract: gl.getUniformLocation(blurProg, 'uExtract')
    };

    const cAttrPos = gl.getAttribLocation(compositeProg, 'aPos');
    const cU = {
      scene: gl.getUniformLocation(compositeProg, 'uScene'),
      bloomTight: gl.getUniformLocation(compositeProg, 'uBloomTight'),
      bloomWide: gl.getUniformLocation(compositeProg, 'uBloomWide'),
      bgTint: gl.getUniformLocation(compositeProg, 'uBgTint'),
      scrollVel: gl.getUniformLocation(compositeProg, 'uScrollVel')
    };

    let rtScene = null, rtTightA = null, rtTightB = null, rtWideA = null, rtWideB = null;
    let curW = 0, curH = 0, aspect = 1.6, dpr = 1;
    let visibleMotes = mesh.moteCount;

    function ensureRenderTargets(w, h) {
      if (w === curW && h === curH && rtScene) return;
      curW = w; curH = h;
      destroyRenderTarget(gl, rtScene);
      destroyRenderTarget(gl, rtTightA);
      destroyRenderTarget(gl, rtTightB);
      destroyRenderTarget(gl, rtWideA);
      destroyRenderTarget(gl, rtWideB);

      const hw = Math.max(2, Math.floor(w / 2));
      const hh = Math.max(2, Math.floor(h / 2));
      const qw = Math.max(2, Math.floor(w / 4));
      const qh = Math.max(2, Math.floor(h / 4));

      rtScene  = createRenderTarget(gl, w, h);
      rtTightA = createRenderTarget(gl, hw, hh);
      rtTightB = createRenderTarget(gl, hw, hh);
      rtWideA  = createRenderTarget(gl, qw, qh);
      rtWideB  = createRenderTarget(gl, qw, qh);
    }

    let running = false, disposed = false, rafId = 0, lastNow = 0;
    let simTime = options.initialTime ?? 2.4;
    let scrollTarget = clamp(options.initialScroll || 0, 0, 1);
    let scrollMid = scrollTarget;
    let scrollCur = scrollTarget;
    let scrollVel = 0;

    let targetPx = 0.25, targetPy = 0.05;
    let curPx = 0.25, curPy = 0.05;
    let velX = 0, velY = 0;
    let targetActive = 0, curActive = 0;
    let pulseAge = -1, pulseOriginX = 0, pulseOriginY = 0;

    const TRAIL_COUNT = 6;
    const trailNodes = Array.from({ length: TRAIL_COUNT }, () => ({ x: 0.25, y: 0.05, e: 0 }));
    const trailFlat = new Float32Array(TRAIL_COUNT * 3);
    function packTrail() {
      for (let i = 0; i < TRAIL_COUNT; i++) {
        trailFlat[i * 3]     = trailNodes[i].x;
        trailFlat[i * 3 + 1] = trailNodes[i].y;
        trailFlat[i * 3 + 2] = trailNodes[i].e;
      }
    }
    packTrail();

    gl.disable(gl.DEPTH_TEST);

    function resize() {
      if (disposed) return;
      const cw = Math.max(2, canvas.clientWidth);
      const ch = Math.max(2, canvas.clientHeight);
      const pixelBudget = quality === 'card' ? 420000 : 3200000;
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / (cw * ch)));
      const w = Math.max(2, Math.round(cw * dpr));
      const h = Math.max(2, Math.round(ch * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      aspect = cw / ch;
      visibleMotes = cw < 700 ? Math.min(4800, mesh.moteCount) : mesh.moteCount;
      ensureRenderTargets(w, h);
    }

    function runBlurPass(srcTex, dstRT, dirX, dirY, extract) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstRT.fbo);
      gl.viewport(0, 0, dstRT.w, dstRT.h);
      gl.disable(gl.BLEND);
      gl.useProgram(blurProg);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
      gl.enableVertexAttribArray(bAttrPos);
      gl.vertexAttribPointer(bAttrPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(bU.tex, 0);
      gl.uniform2f(bU.dir, dirX, dirY);
      gl.uniform1f(bU.extract, extract ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(bAttrPos);
    }

    function drawFrame() {
      if (disposed) return;
      if (!rtScene) return;

      const scrollVal = scrollCur * (CHAPTERS.length - 1);
      const st = sampleChapterState(scrollCur);

      gl.bindFramebuffer(gl.FRAMEBUFFER, rtScene.fbo);
      gl.viewport(0, 0, rtScene.w, rtScene.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      gl.useProgram(particleProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, sampleVBO);
      gl.enableVertexAttribArray(sampleAttr);
      gl.vertexAttribPointer(sampleAttr, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(pU.gallery, quality === 'high' ? 1 : 0);
      gl.uniform1f(pU.time, simTime);
      gl.uniform1f(pU.scroll, scrollVal);
      gl.uniform1f(pU.aspect, aspect);
      gl.uniform1f(pU.dpr, dpr);
      gl.uniform3fv(pU.trail, trailFlat);
      gl.uniform2f(pU.pointerVel, velX, velY);
      gl.uniform1f(pU.pulseAge, pulseAge);
      gl.uniform2f(pU.pulseOrigin, pulseOriginX, pulseOriginY);
      gl.uniform3fv(pU.colDeep, st.deep);
      gl.uniform3fv(pU.colMid, st.mid);
      gl.uniform3fv(pU.colWarm, st.warm);

      gl.uniform1f(pU.motes, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.drawElements(gl.TRIANGLES, mesh.triangles.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(pU.motes, 1);
      gl.drawArrays(gl.POINTS, mesh.moteStart, visibleMotes);
      gl.disableVertexAttribArray(sampleAttr);

      // ---- PASS 2..5: Dual-Scale Optical Bloom ----
      runBlurPass(rtScene.tex,  rtTightA, 1.45 / rtTightA.w, 0.0, true);
      runBlurPass(rtTightA.tex, rtTightB, 0.0, 1.45 / rtTightB.h, false);
      runBlurPass(rtTightB.tex, rtWideA,  2.35 / rtWideA.w,  0.0, false);
      runBlurPass(rtWideA.tex,  rtWideB,  0.0, 2.35 / rtWideB.h, false);

      // ---- PASS 6: ACES Filmic Composite ----
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, curW, curH);
      gl.disable(gl.BLEND);
      gl.useProgram(compositeProg);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadVBO);
      gl.enableVertexAttribArray(cAttrPos);
      gl.vertexAttribPointer(cAttrPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
      gl.uniform1i(cU.scene, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, rtTightB.tex);
      gl.uniform1i(cU.bloomTight, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, rtWideB.tex);
      gl.uniform1i(cU.bloomWide, 2);

      gl.uniform3fv(cU.bgTint, st.bg);
      gl.uniform1f(cU.scrollVel, scrollVel);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(cAttrPos);

      if (typeof options.onFrame === 'function') {
        options.onFrame(scrollCur, st, scrollVel, { x: curPx, y: curPy, vx: velX, vy: velY, active: curActive });
      }
    }

    function step(now) {
      if (!running || disposed) return;
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
      lastNow = now;
      simTime += dt;

      // Dual-stage velvet scroll smoothing
      const prevScroll = scrollCur;
      scrollMid = lerp(scrollMid, scrollTarget, 1 - Math.exp(-dt * 14.0));
      scrollCur = lerp(scrollCur, scrollMid,    1 - Math.exp(-dt * 8.6));
      const instantVel = clamp((scrollCur - prevScroll) / Math.max(dt, 0.008) * 1.2, -1.4, 1.4);
      scrollVel = lerp(scrollVel, instantVel, 1 - Math.exp(-dt * 6.0));

      // Smooth pointer + 6-node liquid brush trail
      const ptrLerp = 1 - Math.exp(-dt * 11.5);
      const prevPx = curPx, prevPy = curPy;
      curPx = lerp(curPx, targetPx, ptrLerp);
      curPy = lerp(curPy, targetPy, ptrLerp);
      const rawVx = clamp((curPx - prevPx) / Math.max(dt, 0.008) * 0.22, -1.5, 1.5);
      const rawVy = clamp((curPy - prevPy) / Math.max(dt, 0.008) * 0.22, -1.5, 1.5);
      velX = lerp(velX, rawVx, 1 - Math.exp(-dt * 10.0));
      velY = lerp(velY, rawVy, 1 - Math.exp(-dt * 10.0));
      curActive = lerp(curActive, targetActive, 1 - Math.exp(-dt * 5.2));

      const moveSpeed = Math.min(1.4, Math.hypot(velX, velY) * 1.6);
      trailNodes[0].x = curPx;
      trailNodes[0].y = curPy;
      trailNodes[0].e = lerp(trailNodes[0].e, curActive * (0.25 + moveSpeed * 0.85), 1 - Math.exp(-dt * 9.0));

      const followK = 1 - Math.exp(-dt * 13.0);
      const decayK  = 1 - Math.exp(-dt * 7.0);
      for (let i = 1; i < TRAIL_COUNT; i++) {
        trailNodes[i].x = lerp(trailNodes[i].x, trailNodes[i - 1].x, followK);
        trailNodes[i].y = lerp(trailNodes[i].y, trailNodes[i - 1].y, followK);
        trailNodes[i].e = lerp(trailNodes[i].e, trailNodes[i - 1].e * 0.84, decayK);
      }
      packTrail();

      if (pulseAge >= 0) {
        pulseAge += dt;
        if (pulseAge > 2.45) pulseAge = -1;
      }

      drawFrame();
      rafId = requestAnimationFrame(step);
    }

    const onContextLost = (e) => {
      e.preventDefault();
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    resize();
    drawFrame();

    return {
      isWebGL: true,
      getScroll() { return scrollCur; },
      setScroll(v, instant = false) {
        scrollTarget = clamp(v, 0, 1);
        if (instant || !running) {
          scrollMid = scrollTarget;
          scrollCur = scrollTarget;
          scrollVel = 0;
          drawFrame();
        }
      },
      setPointer(nx, ny, active) {
        const wasInactive = targetActive < 0.5 && curActive < 0.08;
        targetPx = clamp(nx, -1.15, 1.15);
        targetPy = clamp(ny, -1.15, 1.15);
        targetActive = active ? 1 : 0;
        if (active && wasInactive) {
          curPx = targetPx; curPy = targetPy;
          for (let i = 0; i < TRAIL_COUNT; i++) {
            trailNodes[i].x = targetPx; trailNodes[i].y = targetPy; trailNodes[i].e = 0;
          }
          packTrail();
        }
        if (!running) {
          curPx = targetPx; curPy = targetPy;
          curActive = targetActive * 0.65;
          trailNodes[0].x = curPx; trailNodes[0].y = curPy; trailNodes[0].e = curActive * 0.5;
          packTrail();
          drawFrame();
        }
      },
      triggerPulse(nx, ny) {
        if (typeof nx === 'number' && typeof ny === 'number') {
          pulseOriginX = clamp(nx, -1.15, 1.15);
          pulseOriginY = clamp(ny, -1.15, 1.15);
        } else {
          pulseOriginX = curPx; pulseOriginY = curPy;
        }
        pulseAge = 0;
        if (!running) drawFrame();
      },
      renderOnce() { scrollMid = scrollTarget; scrollCur = scrollTarget; scrollVel = 0; drawFrame(); },
      start() { if (running || disposed) return; running = true; lastNow = 0; rafId = requestAnimationFrame(step); },
      stop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; lastNow = 0; },
      resize() { resize(); drawFrame(); },
      destroy() {
        if (disposed) return;
        disposed = true;
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        destroyRenderTarget(gl, rtScene);
        destroyRenderTarget(gl, rtTightA);
        destroyRenderTarget(gl, rtTightB);
        destroyRenderTarget(gl, rtWideA);
        destroyRenderTarget(gl, rtWideB);
        gl.deleteBuffer(sampleVBO);
        gl.deleteBuffer(indexBuffer);
        gl.deleteBuffer(quadVBO);
        gl.deleteProgram(particleProg);
        gl.deleteProgram(blurProg);
        gl.deleteProgram(compositeProg);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }

  window.LightEchoEngine = {
    CHAPTERS,
    PROMPT: PROMPT_TEXT,
    sampleChapterState,
    create: createEngine
  };

  // ============================================================
  // Motion Lab Registry Integration ('light_echo')
  // ============================================================
  function buildMarkup(isModal) {
    if (!isModal) {
      return `
        <div class="le-stage is-card">
          <canvas class="le-canvas" aria-hidden="true"></canvas>
          <div class="le-halo" aria-hidden="true"></div>
        </div>`;
    }

    const pills = CHAPTERS.map((c, idx) =>
      `<button type="button" class="le-pill" data-chapter="${idx}" aria-pressed="${idx === 0}">${c.index}</button>`
    ).join('');

    return `
      <div class="le-stage is-embedded">
        <canvas class="le-canvas" aria-hidden="true"></canvas>
        <div class="le-halo" aria-hidden="true"></div>
        <div class="le-top-hud">
          <div class="le-badge"><span class="le-badge-dot"></span><span data-le-label>01 / 04</span></div>
          <a class="le-fullscreen-link" href="./light-echo.html">全屏体验 ↗</a>
        </div>
        <div class="le-dock">
          <div class="le-dock-row">
            <div class="le-pills" role="group" aria-label="切换阶段">${pills}</div>
            <button type="button" class="le-toggle-btn" data-le-sync aria-pressed="true">随页滚动</button>
          </div>
          <label class="le-range-wrap">
            <input type="range" class="le-range" min="0" max="100" value="0" aria-label="流变进度" />
            <output class="le-range-val">0%</output>
          </label>
        </div>
      </div>`;
  }

  window.MotionEffects.register('light_echo', {
    card() { return buildMarkup(false); },
    modal() { return buildMarkup(true); },
    init(stageEl, { prefersReducedMotion, isModal }) {
      const root = stageEl.querySelector('.le-stage');
      const canvas = root?.querySelector('.le-canvas');
      if (!root || !canvas) return {};

      const halo = root.querySelector('.le-halo');
      const labelEl = root.querySelector('[data-le-label]');
      const dotEl = root.querySelector('.le-badge-dot');
      const rangeEl = root.querySelector('.le-range');
      const rangeOut = root.querySelector('.le-range-val');
      const syncBtn = root.querySelector('[data-le-sync]');
      const pills = Array.from(root.querySelectorAll('.le-pill'));
      const ac = new AbortController();
      const { signal } = ac;

      let syncWithPageScroll = isModal && !stageEl.closest('.modal-preview');
      let progress = 0;
      let lastChapter = -1;
      let isVisible = false;

      function updateHud(val, st) {
        const pct = Math.round(val * 100);
        if (rangeEl && document.activeElement !== rangeEl) rangeEl.value = String(pct);
        if (rangeOut) rangeOut.textContent = pct + '%';
        const chIdx = st ? st.chapterIndex : Math.round(val * (CHAPTERS.length - 1));
        if (chIdx !== lastChapter) {
          lastChapter = chIdx;
          const ch = CHAPTERS[chIdx];
          if (labelEl) labelEl.textContent = `${ch.index} / 0${CHAPTERS.length}`;
          if (dotEl) dotEl.style.backgroundColor = ch.accent;
          root.style.setProperty('--le-accent', ch.accent);
          pills.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === chIdx)));
        }
      }

      function syncHalo(el, container, ps) {
        if (!el || !ps) return;
        if (ps.active < 0.015) { el.style.opacity = '0'; return; }
        const px = (ps.x * 0.5 + 0.5) * (container.clientWidth || 1);
        const py = (0.5 - ps.y * 0.5) * (container.clientHeight || 1);
        const spd = Math.min(1, Math.hypot(ps.vx, ps.vy) * 1.15);
        const ang = Math.atan2(-ps.vy, ps.vx);
        el.style.opacity = (ps.active * 0.72).toFixed(3);
        el.style.transform = spd > 0.06
          ? `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${ang.toFixed(3)}rad) scale(${(1 + spd * 0.22).toFixed(3)}, ${(1 - spd * 0.1).toFixed(3)})`
          : `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }

      function spawnClickRing(container, lx, ly) {
        if (prefersReducedMotion?.matches) return;
        const ring = document.createElement('div');
        ring.className = lastChapter === 3 ? 'le-click-ring is-water' : 'le-click-ring';
        ring.style.setProperty('--rx', lx.toFixed(1) + 'px');
        ring.style.setProperty('--ry', ly.toFixed(1) + 'px');
        container.appendChild(ring);
        window.setTimeout(() => ring.remove(), 980);
      }

      const engine = createEngine(canvas, {
        quality: isModal ? 'medium' : 'card',
        initialScroll: 0,
        onFrame(curScroll, st, _vel, ps) {
          updateHud(curScroll, st);
          syncHalo(halo, root, ps);
        }
      });

      function setProgress(v, disableSync = false) {
        if (disableSync && syncWithPageScroll) {
          syncWithPageScroll = false;
          if (syncBtn) syncBtn.setAttribute('aria-pressed', 'false');
        }
        progress = clamp(v, 0, 1);
        engine?.setScroll(progress, prefersReducedMotion?.matches);
        updateHud(progress);
      }

      function updateFromPageScroll() {
        if (!syncWithPageScroll || !isVisible) return;
        const rect = root.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const raw = (vh * 0.78 - rect.top) / (vh * 0.72 + rect.height * 0.45);
        setProgress(clamp(raw, 0, 1), false);
      }

      if (syncBtn) {
        syncBtn.setAttribute('aria-pressed', String(syncWithPageScroll));
        syncBtn.addEventListener('click', () => {
          syncWithPageScroll = !syncWithPageScroll;
          syncBtn.setAttribute('aria-pressed', String(syncWithPageScroll));
          if (syncWithPageScroll) updateFromPageScroll();
        }, { signal });
      }

      if (rangeEl) {
        rangeEl.addEventListener('input', () => setProgress(Number(rangeEl.value) / 100, true), { signal });
      }

      pills.forEach((btn, i) => {
        btn.addEventListener('click', () => {
          setProgress(i / (CHAPTERS.length - 1), true);
          engine?.triggerPulse(0, 0);
        }, { signal });
      });

      if (isModal && stageEl.closest('.modal-preview')) {
        root.addEventListener('wheel', (e) => {
          e.preventDefault();
          setProgress(progress + Math.sign(e.deltaY) * 0.055, true);
        }, { passive: false, signal });
      }

      function pointerCoords(e) {
        const r = root.getBoundingClientRect();
        const lx = e.clientX - r.left;
        const ly = e.clientY - r.top;
        return { lx, ly, nx: (lx / Math.max(1, r.width)) * 2 - 1, ny: -((ly / Math.max(1, r.height)) * 2 - 1) };
      }

      root.addEventListener('pointermove', (e) => {
        if (e.target.closest('.le-dock, .le-top-hud')) { engine?.setPointer(0, 0, false); return; }
        const { nx, ny } = pointerCoords(e);
        engine?.setPointer(nx, ny, true);
      }, { signal });

      root.addEventListener('pointerleave', () => engine?.setPointer(0, 0, false), { signal });

      root.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.le-dock, .le-top-hud')) return;
        const { lx, ly, nx, ny } = pointerCoords(e);
        engine?.triggerPulse(nx, ny);
        spawnClickRing(root, lx, ly);
      }, { signal });

      window.addEventListener('scroll', updateFromPageScroll, { passive: true, signal });
      const ro = 'ResizeObserver' in window ? new ResizeObserver(() => engine?.resize()) : null;
      ro?.observe(root);

      const onReduceChange = () => {
        if (prefersReducedMotion?.matches) engine?.stop();
        else if (isVisible) engine?.start();
      };
      prefersReducedMotion?.addEventListener?.('change', onReduceChange, { signal });

      updateHud(0);

      return {
        start() {
          isVisible = true;
          engine?.resize();
          if (syncWithPageScroll) updateFromPageScroll();
          if (!prefersReducedMotion?.matches) engine?.start();
          else engine?.renderOnce();
        },
        stop() { isVisible = false; engine?.stop(); },
        destroy() { isVisible = false; ac.abort(); ro?.disconnect(); engine?.destroy(); }
      };
    }
  });
})();
