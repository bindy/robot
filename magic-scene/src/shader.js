const ShaderRender = (() => {
  const names = {
    liquidMetal: '液态金属',
    fluidGradient: '流体渐变',
    silk: '动态丝绸',
    starTunnel: '星空隧道',
    energyVortex: '能量漩涡',
  };
  const preset = (colors, scale, octaves, distortion, metallic, speed, grain, seed = 0) => ({
    colors,
    noise: { scale, octaves },
    distortion,
    metallic,
    speed,
    grain,
    seed,
    interaction: 'pointer',
  });
  const defaults = {
    liquidMetal: preset(
      ['#030C33', '#154CFA', '#8FD9FF', '#FFFFFF'],
      2.8,
      5,
      0.35,
      0.95,
      0.25,
      0.014,
    ),
    fluidGradient: preset(
      ['#3322C4', '#915CF9', '#FE7394', '#FFDE87'],
      1.85,
      4,
      0.63,
      0.32,
      0.28,
      0.062,
    ),
    silk: preset(['#26041C', '#9B0632', '#F64346', '#FFCCA2'], 2.25, 4, 0.75, 0.85, 0.26, 0.03),
    starTunnel: preset(
      ['#030622', '#4331E5', '#36D6FF', '#FFEAFF'],
      2.65,
      5,
      0.46,
      0.93,
      0.6,
      0.022,
    ),
    energyVortex: preset(
      ['#08041C', '#991A28', '#FF8616', '#FFED94'],
      2.62,
      5,
      0.71,
      0.89,
      0.4,
      0.034,
    ),
  };
  const ranges = {
    scale: [0.5, 6, 0.05],
    octaves: [1, 6, 1],
    distortion: [0, 1, 0.01],
    metallic: [0, 1, 0.01],
    speed: [0, 2, 0.01],
    grain: [0, 0.2, 0.005],
    seed: [0, 999, 1],
  };
  const editable = [
    'colors',
    'noise',
    'distortion',
    'metallic',
    'speed',
    'grain',
    'seed',
    'interaction',
  ];
  function validate(n) {
    const check = (ok, key) => {
      if (!ok) throw Error('特效配置无效 · ' + n.id + '.' + key);
    };
    check(typeof n.effect === 'string' && Object.hasOwn(names, n.effect), 'effect');
    const range = (k, v) => {
      const [lo, hi, step] = ranges[k];
      check(Number.isFinite(v) && v >= lo && v <= hi && (step !== 1 || Number.isInteger(v)), k);
    };
    if ('noise' in n) {
      check(n.noise && typeof n.noise === 'object' && !Array.isArray(n.noise), 'noise');
      for (const [k, v] of Object.entries(n.noise)) {
        check(['scale', 'octaves'].includes(k), 'noise.' + k);
        range(k, v);
      }
    }
    if ('colors' in n)
      check(
        Array.isArray(n.colors) &&
          n.colors.length === 4 &&
          n.colors.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)),
        'colors',
      );
    for (const k of ['distortion', 'metallic', 'speed', 'grain', 'seed'])
      if (k in n) range(k, n[k]);
    if ('interaction' in n) check(['none', 'pointer'].includes(n.interaction), 'interaction');
  }
  function resolve(n) {
    const base = defaults[n.effect];
    return { ...base, ...n, noise: { ...base.noise, ...n.noise } };
  }
  function patch(scene, id, changes) {
    const n = Scene.find(Scene.validate(scene), id);
    if (
      n.component !== 'shaderRender' ||
      !changes ||
      typeof changes !== 'object' ||
      Array.isArray(changes)
    )
      throw Error('请指定特效图层和参数');
    const next = { ...changes };
    for (const k of Object.keys(next))
      if (![...editable, 'effect'].includes(k)) throw Error('不可修改的特效字段 ' + k);
    if ('noise' in next && next.noise !== null) {
      validate({ id, effect: n.effect, noise: next.noise });
      next.noise = { ...n.noise, ...next.noise };
    }
    return Scene.patch(scene, id, next);
  }
  // One context per document, even when the library contains many visible thumbnails.
  let device;
  function gpu() {
    if (device !== undefined) return device;
    const surface = document.createElement('canvas');
    const gl = surface.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return (device = null);
    const programs = new Map();
    surface.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      device = null;
    });
    surface.addEventListener('webglcontextrestored', () => {
      device = undefined;
    });
    function compile(type, src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const vertex = compile(gl.VERTEX_SHADER, ShaderCode.vertex);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DITHER);
    function programFor(effect) {
      if (programs.has(effect)) return programs.get(effect);
      const program = gl.createProgram(),
        fragment = compile(gl.FRAGMENT_SHADER, ShaderCode.fragment(effect));
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.bindAttribLocation(program, 0, 'pos');
      gl.linkProgram(program);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program));
      const locations = {};
      for (const k of [
        'res',
        'time',
        'frequency',
        'warp',
        'shine',
        'grain',
        'seed',
        'octaves',
        'c0',
        'c1',
        'c2',
        'c3',
        'pointer',
      ])
        locations[k] = gl.getUniformLocation(program, k);
      const item = { program, locations };
      programs.set(effect, item);
      return item;
    }
    return (device = (w, h, n, rgb, time, pointer) => {
      if (gl.isContextLost()) return null;
      if (surface.width !== w) surface.width = w;
      if (surface.height !== h) surface.height = h;
      const { program, locations: u } = programFor(n.effect);
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.frequency, n.noise.scale);
      gl.uniform1i(u.octaves, n.noise.octaves);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.seed, n.seed * 0.137);
      gl.uniform1f(u.warp, n.distortion);
      gl.uniform1f(u.shine, n.metallic);
      gl.uniform1f(u.grain, n.grain);
      gl.uniform3fv(u.pointer, pointer);
      rgb.forEach((v, i) => gl.uniform3fv(u['c' + i], v));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return gl.isContextLost() ? null : surface;
    });
  }
  // Lower-resolution CPU approximation keeps all five styles usable without WebGL.
  let cpu;
  function fallback(w, h, n, rgb, t, pointer) {
    const k = Math.min(1, Math.sqrt(65000 / (w * h)));
    if (!cpu) cpu = document.createElement('canvas');
    w = cpu.width = Math.max(1, Math.round(w * k));
    h = cpu.height = Math.max(1, Math.round(h * k));
    const c = cpu.getContext('2d'),
      pixels = c.createImageData(w, h),
      data = pixels.data;
    const { sin, cos, atan2, sqrt, exp, abs, floor } = Math,
      scale = n.noise.scale / Math.min(w, h),
      d = n.distortion;
    t += n.seed * 0.822;
    for (let j = 0, i = 0; j < h; j++)
      for (let x = 0; x < w; x++, i += 4) {
        let u = (x - w * 0.5) * scale,
          v = (h * 0.5 - j) * scale;
        const dx = (x - w * pointer[0]) * scale,
          dy = (h * (1 - pointer[1]) - j) * scale;
        const touch = pointer[2] * exp(-3 * (dx * dx + dy * dy));
        u += dy * touch;
        v -= dx * touch;
        const r = sqrt(u * u + v * v),
          a = atan2(v, u);
        const f = v + d * (0.4 * sin(u * 2 + t) + 0.23 * cos(3 * u + v - t));
        let l;
        switch (n.effect) {
          case 'liquidMetal':
            l =
              0.33 +
              0.34 * sin(5 * f + cos(2 * u + t) * 2) +
              n.metallic * 0.44 * cos(f * 11 + 3 * sin(u + t));
            break;
          case 'fluidGradient':
            l = 0.5 + 0.29 * sin(u * 2 + f + t) + 0.27 * cos(3 * f - t);
            break;
          case 'silk':
            l = 0.18 + 0.37 * (1 + sin(8 * (f - u * 0.7) + t)) ** 2 * 0.47;
            break;
          case 'starTunnel': {
            const lane = floor((a + r * d * 0.16) * 77),
              hue = sin(lane * 19.19);
            const phase = r * 2 - t * 4 + hue * 9;
            l =
              0.06 +
              0.12 * sin(a * 4 + t) +
              0.84 * exp(-abs(phase - Math.round(phase)) * 34) * Math.max(0, hue) +
              0.8 * exp(-8 * r);
            break;
          }
          default:
            l =
              r < 0.33
                ? 0.01
                : exp(-1.53 * (r - 0.34)) *
                  (0.82 +
                    0.35 * sin(3 * a - 8 * Math.log(r) - t * 4 + d * sin(17 * a + 5 * r)) +
                    0.12 * sin(61 * r + a * 7));
            break;
        }
        l += n.grain * (sin(x * 27.1 + j * 83.3) * 0.5) + 0.13 * touch;
        const p = Math.min(2.999, Math.max(0, l * 3)),
          m = floor(p);
        for (let s = 0; s < 3; s++)
          data[i + s] = 255 * (rgb[m][s] + (rgb[m + 1][s] - rgb[m][s]) * (p - m));
        data[i + 3] = 255;
      }
    c.putImageData(pixels, 0, 0);
    return cpu;
  }
  function mount(canvas, node) {
    const ctx = canvas.getContext('2d', { alpha: false });
    let n,
      rgb,
      last = 0,
      drawWidth = 0,
      drawHeight = 0,
      lowRes = false,
      pointer = [0.5, 0.5, 0];
    const draw = (seconds, live = false) => {
      last = seconds;
      lowRes = live;
      const w = canvas.width,
        h = canvas.height;
      const k = live ? Math.min(1, Math.sqrt(480000 / (w * h))) : 1;
      const time = seconds * n.speed;
      let src;
      try {
        src = gpu()?.(
          Math.max(1, Math.round(w * k)),
          Math.max(1, Math.round(h * k)),
          n,
          rgb,
          time,
          pointer,
        );
      } catch (e) {
        console.warn('WebGL 特效降级', e.message);
        device = null;
      }
      canvas.dataset.backend = src ? 'webgl' : 'canvas';
      ctx.drawImage(src || fallback(w, h, n, rgb, time, pointer), 0, 0, w, h);
      drawWidth = w;
      drawHeight = h;
    };
    canvas.drawGraphics = (t, live = false) => {
      if (
        drawWidth !== canvas.width ||
        drawHeight !== canvas.height ||
        last !== t ||
        (lowRes && !live)
      )
        draw(t, live);
    };
    canvas.shaderPointer = (x, y, active) => {
      if (n.interaction !== 'pointer') return;
      if (!active && !pointer[2]) return;
      pointer = [x, 1 - y, active ? 1 : 0];
      draw(last, active);
    };
    canvas.previewShader = (values) => {
      validate(values);
      n = resolve(values);
      rgb = n.colors.map((hex) =>
        hex
          .slice(1)
          .match(/../g)
          .map((k) => parseInt(k, 16) / 255),
      );
      canvas.dataset.interaction = n.interaction;
      canvas.graphicAnimated = n.speed > 0;
      if (n.interaction !== 'pointer') pointer = [0.5, 0.5, 0];
      draw(last);
    };
    canvas.previewShader(node);
  }
  function wire(root) {
    const surfaces = [...root.querySelectorAll('canvas')].filter((c) => c.shaderPointer);
    if (!surfaces.length) return;
    let pending, frame;
    const update = (e) => {
      pending = e;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        if (!root.isConnected) return;
        for (const canvas of surfaces) {
          if (canvas.dataset.interaction !== 'pointer') continue;
          const b = canvas.getBoundingClientRect();
          const x = (pending.clientX - b.left) / b.width,
            y = (pending.clientY - b.top) / b.height;
          canvas.shaderPointer(
            x || 0,
            y || 0,
            pending.type !== 'pointerleave' &&
              pending.type !== 'pointercancel' &&
              pending.type !== 'pointerup' &&
              x >= 0 &&
              x <= 1 &&
              y >= 0 &&
              y <= 1,
          );
        }
      });
    };
    for (const event of [
      'pointermove',
      'pointerdown',
      'pointerleave',
      'pointercancel',
      'pointerup',
    ])
      root.addEventListener(event, update, { passive: true, capture: event !== 'pointerleave' });
  }
  return { names, defaults, ranges, editable, validate, resolve, patch, mount, wire };
})();
