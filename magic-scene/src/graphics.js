// Local v2 drawing protocol. Every paint operation comes from the registry below.
const Graphics = (() => {
  const tau = Math.PI * 2;
  const names = {
    rect: '矩形',
    circle: '圆形',
    bezier: '贝塞尔路径',
    gradient: '渐变填充',
    lightRibbon: '发光光带',
    starburst: '星芒',
    particles: '粒子',
    sweep: '扫光',
    starfield: '星空',
    mountains: '山峦',
    techGrid: '科技网格',
    energyPlanet: '能量星球',
  };
  const path = [
    [0, 180],
    [150, 240],
    [300, 120],
    [390, 60],
  ];
  const defaults = {
    rect: { x: 110, y: 87, width: 170, height: 96, radius: 15, colors: ['#675DF2', '#77DEFF'] },
    circle: { x: 195, y: 135, radius: 45, colors: ['#FFE29A', '#E65050'] },
    bezier: { path, width: 2, colors: ['#62EDFF', '#C184FF'] },
    gradient: { angle: 90, colors: ['#09082E', '#2D3693', '#E067AB'] },
    lightRibbon: {
      path,
      width: 12,
      glow: 28,
      strands: 36,
      particles: 120,
      fadeIn: 0,
      colors: ['#FF7300', '#FFD86B', '#FFFFFF'],
      animation: { type: 'flow', speed: 0.6 },
    },
    starburst: { x: 195, y: 135, radius: 18, rays: 4, glow: 28, colors: ['#73DEFF', '#FFFFFF'] },
    particles: {
      path,
      count: 150,
      spread: 22,
      size: 1.6,
      colors: ['#FFE8B9', '#FFFFFF'],
      animation: { type: 'flow', speed: 0.3 },
    },
    sweep: {
      angle: -18,
      width: 46,
      position: 0.42,
      colors: ['#91EEFF', '#FFFFFF'],
      opacity: 0.5,
      animation: { type: 'flow', speed: 0.25 },
    },
    starfield: {
      count: 300,
      size: 1.2,
      colors: ['#ADCEFF', '#FFFFFF'],
      animation: { type: 'flow', speed: 0.32 },
    },
    mountains: {
      y: 180,
      height: 65,
      layers: 4,
      roughness: 0.55,
      colors: ['#BB8CB3', '#1A3573', '#061231'],
    },
    techGrid: {
      y: 130,
      spacing: 24,
      perspective: 0.65,
      width: 0.65,
      colors: ['#4279E9', '#78FFF9'],
      animation: { type: 'flow', speed: 0.35 },
    },
    energyPlanet: {
      x: 195,
      y: 135,
      radius: 84,
      glow: 40,
      angle: -40,
      colors: ['#101145', '#6663FF', '#88EDFF', '#FFFFFF'],
      animation: { type: 'flow', speed: 0.15 },
    },
  };
  const ranges = {
    x: [-780, 1170],
    y: [-540, 810],
    angle: [-360, 360],
    radius: [0, 540],
    size: [0.1, 10],
    glow: [0, 180],
    fadeIn: [0, 0.75],
    width: [0.1, 780],
    height: [0.1, 540],
    rays: [2, 16, 1],
    count: [0, 2000, 1],
    strands: [0, 96, 1],
    particles: [0, 1000, 1],
    spread: [0, 160],
    layers: [1, 10, 1],
    spacing: [4, 160],
    roughness: [0, 1],
    perspective: [0, 1],
    position: [0, 1],
    opacity: [0, 1],
    seed: [0, 2147483647, 1],
    speed: [-4, 4],
  };
  const animate = Object.keys(defaults).filter((t) => defaults[t].animation);
  const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const inRange = (v, [lo, hi, int]) =>
    Number.isFinite(v) && v >= lo && v <= hi && (!int || Number.isInteger(v));
  const allowedColor = (v) =>
    typeof v === 'string' && (/^#[a-f0-9]{6}$/i.test(v) || ['@primary', '@accent'].includes(v));
  const common = ['id', 'name', 'type', 'hidden', 'opacity', 'blend', 'seed'];
  function validate(nodes, layerId) {
    const ids = new Set();
    function require(ok, key) {
      if (!ok) throw Error('图形配置无效 · ' + layerId + '.nodes' + key);
    }
    require(Array.isArray(nodes) && nodes.length >= 1 && nodes.length <= 48, ' 数量应为 1–48');
    let cost = 0;
    nodes.forEach((n, i) => {
      const field = '[' + i + ']';
      require(object(n) && typeof n.type === 'string' && Object.hasOwn(names, n.type), field +
        '.type');
      require(typeof n.id === 'string' && /^[\w-]{1,48}$/.test(n.id) && !ids.has(n.id), field +
        ' 需要唯一 id');
      ids.add(n.id);
      const def = defaults[n.type];
      for (const [k, v] of Object.entries(n)) {
        const key = field + '.' + k;
        require(common.includes(k) || Object.hasOwn(def, k), key);
        if (Object.hasOwn(ranges, k)) require(inRange(v, ranges[k]), key);
        if (k === 'name') require(typeof v === 'string' && v.length <= 64, key);
        if (k === 'hidden') require(typeof v === 'boolean', key);
        if (k === 'blend') require(['normal', 'screen', 'lighter', 'multiply'].includes(v), key);
        if (k === 'colors')
          require(Array.isArray(v) && v.length > 0 && v.length <= 8 && v.every(allowedColor), key);
        if (k === 'path')
          require(Array.isArray(v) &&
            v.length === 4 &&
            v.every(
              (p) =>
                Array.isArray(p) && p.length === 2 && p.every((q) => inRange(q, [-2048, 2048])),
            ), key);
        if (k === 'animation')
          require(v === null ||
            (object(v) &&
              v.type === 'flow' &&
              inRange(v.speed, ranges.speed) &&
              Object.keys(v).length === 2), key);
      }
      cost +=
        1 +
        (n.count ?? def.count ?? 0) / 200 +
        (n.strands ?? def.strands ?? 0) / 12 +
        (n.particles ?? def.particles ?? 0) / 200 +
        (n.layers ?? def.layers ?? 0);
    });
    return cost;
  }
  function patch(scene, layerId, nodeId, changes) {
    const node = Scene.find(Scene.validate(scene), layerId);
    if (node.component !== 'graphicsRender' || !node.nodes.some((n) => n.id === nodeId))
      throw Error('找不到图形节点 ' + nodeId);
    if (!object(changes) || ['id', 'type'].some((k) => Object.hasOwn(changes, k)))
      throw Error('只能修改节点参数');
    return Scene.patch(scene, layerId, {
      nodes: node.nodes.map((n) => (n.id === nodeId ? { ...n, ...changes } : n)),
    });
  }
  function resolve(n, layer) {
    const node = { ...defaults[n.type], ...n };
    node.colors = node.colors.map((color) =>
      color === '@primary'
        ? layer.color || '#716AFF'
        : color === '@accent'
          ? layer.accent || '#7FFAFF'
          : color,
    );
    return node;
  }
  const mix = (a, b, f) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  function ramp(gradient, colors) {
    colors.forEach((col, i) => gradient.addColorStop(i / Math.max(1, colors.length - 1), col));
    return gradient;
  }
  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function halo(c, x, y, r, color, alpha = 1) {
    if (!r) return;
    c.save();
    c.globalAlpha *= alpha;
    const g = ramp(c.createRadialGradient(x, y, 0, x, y, r), [
      color,
      color + '42',
      color + '0c',
      color + '00',
    ]);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  const fract = (x) => x - Math.floor(x);
  function cubic([s, a, b, e], t) {
    const u = 1 - t;
    return [0, 1].map(
      (i) => s[i] * u * u * u + 3 * a[i] * u * u * t + 3 * b[i] * t * t * u + e[i] * t * t * t,
    );
  }
  function dust(c, n, rand, phase) {
    const { count, spread, size, path, colors } = n;
    const alpha = c.globalAlpha;
    for (let j = 0; j < count; j++) {
      const t = fract(rand() + phase * (0.35 + rand() * 0.65)),
        [px, py] = cubic(path, t),
        r = (0.16 + rand() ** 5) * size;
      const x = px + (rand() - 0.5) * spread,
        y = py + (rand() - 0.5) * spread * 2 * rand();
      c.globalAlpha = alpha * (0.35 + rand() * 0.65) * Math.min(1, t * 12, (1 - t) * 12);
      const color = colors[j % colors.length];
      if (j % 13 === 0) halo(c, x, y, 5 * r, color, 0.7);
      dot(c, x, y, r, color);
    }
    c.globalAlpha = alpha;
  }
  function ribbon(c, n, rand, phase) {
    const { width: w, colors, path, glow, strands } = n;
    const [start, a, b, end] = path;
    const alpha = c.globalAlpha;
    const gradient = (palette) => {
      const g = c.createLinearGradient(...start, ...end);
      if (!n.fadeIn) return ramp(g, palette);
      g.addColorStop(0, palette[0] + '00');
      palette.forEach((color, i) =>
        g.addColorStop(n.fadeIn + ((1 - n.fadeIn) * i) / Math.max(1, palette.length - 1), color),
      );
      return g;
    };
    const stroke = (p, width, ink, opacity) => {
      c.strokeStyle = ink;
      c.globalAlpha = alpha * opacity;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(...p[0]);
      c.bezierCurveTo(...p[1], ...p[2], ...p[3]);
      c.stroke();
    };
    const main = gradient(colors);
    if (glow) {
      for (let i = 12; i >= 1; i--)
        stroke(path, w + (glow * i) / 6, main, 0.018 + 0.044 * (1 - i / 12));
    }
    const size = w * 0.8 + glow * 0.22;
    for (let i = 0; i < strands; i++) {
      const f = i / Math.max(1, strands - 1) - 0.5,
        wave = Math.sin(phase * tau + i * 0.45) * size * 0.32;
      const p = [
        [start[0], start[1] + size * f * 1.6],
        [a[0] + wave, a[1] + size * f * 3 + wave],
        [b[0] - wave, b[1] - size * f * 3 + wave],
        [end[0], end[1] + size * f * 1.85],
      ];
      stroke(p, 0.2 + rand() * 0.9, main, 0.22 + rand() * 0.58);
    }
    for (let i = 7; i > 0; i--) stroke(path, (w * i) / 7, main, 0.073);
    stroke(
      path,
      Math.max(0.32, w * 0.07),
      gradient([colors[0], colors.at(-1), '#FFFFFF', colors.at(-1)]),
      0.92,
    );
    c.globalAlpha = alpha;
    if (n.animation && n.animation.speed) {
      const pos = fract(phase + 0.37),
        [x, y] = cubic(path, pos);
      halo(
        c,
        x,
        y,
        Math.max(w, glow * 0.6),
        colors.at(-1),
        0.95 * Math.min(1, pos / (n.fadeIn || 0.03), (1 - pos) * 25),
      );
    }
    if (n.particles)
      dust(
        c,
        {
          path,
          count: n.particles,
          spread: Math.min(135, w * 1.6 + glow * 0.45),
          size: 1.1,
          colors,
        },
        rand,
        phase,
      );
  }
  function mountains(c, n, rand) {
    const { layers, y, height, roughness, colors } = n;
    for (let l = 0; l < layers; l++) {
      const f = l / Math.max(layers - 1, 1),
        base = y + f * height * 0.97;
      const q = f * (colors.length - 1),
        idx = Math.floor(q);
      const col = mix(colors[idx], colors[Math.min(idx + 1, colors.length - 1)], q - idx);
      c.fillStyle = ramp(c.createLinearGradient(0, base - height * 0.45, 0, base + height), [
        col,
        mix(col, colors.at(-1), 0.45),
      ]);
      const noise = Array.from({ length: 8 }, () => rand() * tau);
      c.beginPath();
      c.moveTo(0, 271);
      for (let x = 0; x <= 390; x++) {
        let v = 0.45 * Math.sin(x * 0.019 + noise[0]);
        for (let j = 1; j < 8; j++)
          v += Math.sin(noise[j] + x * 0.032 * 2 ** j) * roughness * 0.55 ** j * 0.58;
        c.lineTo(x, base - height * (v + 0.31) * (1 - f * 0.35));
      }
      c.lineTo(390, 271);
      c.fill();
    }
  }
  function planet(c, n, phase) {
    const { x, y, radius: r, glow: g, angle, colors } = n;
    if (!r) return;
    const dark = colors[0],
      mid = colors[1] || dark,
      rim = colors[2] || colors.at(-1),
      light = colors.at(-1);
    c.save();
    c.translate(x, y);
    c.rotate((angle * Math.PI) / 180);
    if (g) {
      const h = ramp(c.createRadialGradient(0, 0, r * 0.985, 0, 0, r + g), [
        rim + 'd9',
        mid + '94',
        mid + '3d',
        mid + '13',
        mid + '00',
      ]);
      dot(c, 0, 0, r + g, h);
      halo(c, r, 0, g * 1.8, rim, 0.7);
    }
    const surface = c.createRadialGradient(-r * 0.24, 0, r * 0.19, 0, 0, r);
    for (const [p, col] of [
      [0, dark],
      [0.61, mix(dark, mid, 0.16)],
      [0.91, mid],
      [0.985, rim],
      [1, light],
    ])
      surface.addColorStop(p, col);
    dot(c, 0, 0, r, surface);
    dot(
      c,
      0,
      0,
      r,
      ramp(c.createLinearGradient(-r, 0, r, 0), [dark + 'fa', dark + 'c0', dark + '00']),
    );
    c.lineWidth = 0.88;
    c.strokeStyle = ramp(c.createLinearGradient(-r, 0, r, 0), [mid + '22', rim + '91', light]);
    c.stroke();
    if (g) {
      const base = c.globalAlpha;
      for (let i = 0; i < 10; i++) {
        c.beginPath();
        c.lineWidth = 0.23 + i * 0.015;
        c.strokeStyle = i % 2 ? rim : light;
        c.globalAlpha = base * (0.13 + i * 0.017);
        for (let j = 0; j <= 96; j++) {
          const a = (j / 96 - 0.5) * 3.45 + phase * tau;
          const radius =
            r +
            g *
              (0.06 + 0.05 * Math.sin(7 * a + i * 0.4 + phase * tau) + 0.03 * Math.sin(a * 12 + i));
          c.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        }
        c.stroke();
      }
    }
    c.restore();
  }
  function paint(c, n, t) {
    if (n.hidden) return;
    c.save();
    c.globalAlpha = n.opacity ?? 1;
    c.globalCompositeOperation = n.blend && n.blend !== 'normal' ? n.blend : 'source-over';
    let seed = n.seed ?? 117;
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const { type, colors, x, y, width, height, radius } = n,
      phase = t * (n.animation?.speed ?? 0);
    const linear = (x, y, u, v) => ramp(c.createLinearGradient(x, y, u, v), colors);
    switch (type) {
      case 'rect':
        c.beginPath();
        c.roundRect(x, y, width, height, radius);
        c.fillStyle = linear(x, y, x + width, y + height);
        c.fill();
        break;
      case 'circle':
        if (radius)
          dot(
            c,
            x,
            y,
            radius,
            ramp(
              c.createRadialGradient(x - radius * 0.25, y - radius * 0.25, 0, x, y, radius),
              colors,
            ),
          );
        break;
      case 'bezier':
        c.beginPath();
        c.moveTo(...n.path[0]);
        c.bezierCurveTo(...n.path.slice(1).flat());
        c.strokeStyle = linear(...n.path[0], ...n.path[3]);
        c.lineWidth = width;
        c.stroke();
        break;
      case 'gradient': {
        const dx = Math.cos((n.angle * Math.PI) / 180),
          dy = Math.sin((n.angle * Math.PI) / 180),
          r = 195 * Math.abs(dx) + 135 * Math.abs(dy);
        c.fillStyle = linear(195 - dx * r, 135 - dy * r, 195 + dx * r, 135 + dy * r);
        c.fillRect(0, 0, 390, 270);
        break;
      }
      case 'lightRibbon':
        ribbon(c, n, rand, phase);
        break;
      case 'particles':
        dust(c, n, rand, phase);
        break;
      case 'starburst':
        c.translate(x, y);
        halo(c, 0, 0, n.glow, colors[0]);
        c.fillStyle = colors.at(-1);
        for (let j = 0; j < n.rays; j++) {
          const r = radius * (j % 2 ? 0.77 : 1);
          c.beginPath();
          c.moveTo(-r * 0.1, 0);
          c.quadraticCurveTo(0, -r * 0.14, 0, -r);
          c.quadraticCurveTo(0, -r * 0.14, r * 0.1, 0);
          c.fill();
          c.rotate(tau / n.rays);
        }
        dot(c, 0, 0, radius * 0.09, colors.at(-1));
        break;
      case 'sweep': {
        const p = fract(n.position + phase);
        c.translate(-width * 2 + p * (390 + width * 4), 135);
        c.rotate((n.angle * Math.PI) / 180);
        c.fillStyle = ramp(c.createLinearGradient(-width, 0, width, 0), [
          colors[0] + '00',
          ...colors,
          colors.at(-1) + '00',
        ]);
        c.fillRect(-width, -410, width * 2, 820);
        break;
      }
      case 'starfield':
        for (let j = 0; j < n.count; j++) {
          const x = rand() * 390,
            y = rand() * 270,
            r = (0.12 + rand() ** 6) * n.size;
          const col = colors[j % colors.length];
          c.globalAlpha = (n.opacity ?? 1) * (0.62 + 0.36 * Math.sin(rand() * tau + phase * tau));
          if (r > n.size * 0.85) halo(c, x, y, r * 4, col, 0.56);
          dot(c, x, y, r, col);
        }
        break;
      case 'mountains':
        mountains(c, n, rand);
        break;
      case 'techGrid': {
        const h = 270 - y;
        c.lineWidth = width;
        c.strokeStyle = linear(0, y, 0, 270);
        for (let i = -Math.ceil(390 / n.spacing); i <= Math.ceil(390 / n.spacing); i++) {
          c.beginPath();
          c.moveTo(195 + i * n.spacing * (1 - n.perspective), y);
          c.lineTo(195 + i * n.spacing * 2, 270);
          c.stroke();
        }
        const rows = Math.ceil(Math.abs(h) / n.spacing) + 2;
        for (let j = 0; j < rows; j++) {
          const v = (j + fract(phase)) / rows,
            cy = y + h * v ** (1 + 2 * n.perspective);
          c.beginPath();
          c.moveTo(0, cy);
          c.lineTo(390, cy);
          c.stroke();
        }
        break;
      }
      case 'energyPlanet':
        planet(c, n, phase);
        break;
    }
    c.restore();
  }
  // A single clock per preview surface. A fixed time renders exactly one frame.
  const clocks = new WeakMap();
  function mount(c, layer) {
    let nodes = layer.nodes.map((n) => resolve(n, layer));
    c.canvas.previewNodes = (values, t) => {
      nodes = values.map((n) => resolve(n, layer));
      c.canvas.drawGraphics(t);
    };
    c.canvas.drawGraphics = (t) => {
      c.save();
      c.resetTransform();
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.restore();
      for (const n of nodes) paint(c, n, t);
    };
    c.canvas.graphicAnimated = nodes.some((n) => !n.hidden && n.animation?.speed);
    c.canvas.drawGraphics(0);
  }
  function play(host, seconds = 0, running = false, onTick) {
    const old = clocks.get(host);
    if (old) cancelAnimationFrame(old.frame);
    const surfaces = Array.from(host.querySelectorAll('canvas')).filter((c) => c.graphicAnimated);
    if (!surfaces.length) {
      clocks.delete(host);
      return false;
    }
    const state = { start: performance.now(), last: 0 };
    clocks.set(host, state);
    function draw(t) {
      for (const c of surfaces) c.drawGraphics(t, running);
      onTick?.(t);
    }
    function tick(now) {
      if (!host.isConnected || clocks.get(host) !== state) return;
      if (!document.hidden && now - state.last >= 33) {
        state.last = now;
        draw(seconds + (now - state.start) / 1000);
      }
      state.frame = requestAnimationFrame(tick);
    }
    draw(seconds);
    if (running) state.frame = requestAnimationFrame(tick);
    return true;
  }
  return { names, ranges, defaults, animate, validate, patch, resolve, mount, play };
})();
