// Text is measured as graphemes. The editor, standalone documents and MCP share this renderer.
const CreativeText = (() => {
  const materials = {
    gold: { name: '鎏金', color: '#FFB632', accent: '#FFF7C4' },
    silver: { name: '银铬', color: '#6EBBFF', accent: '#FCFFFF' },
    neon: { name: '霓虹', color: '#DF35FF', accent: '#FFF2FD' },
    ink: { name: '墨印', color: '#124E3B', accent: '#ECF2B2' },
    pop: { name: '撞色', color: '#FFE443', accent: '#FE4931' },
  };
  const shapes = { line: '平直', arc: '弧形', path: '曲线' };
  const motions = {
    none: '静止',
    shine: '流光扫字',
    wave: '逐字波浪',
    lift: '依次跃起',
    pulse: '逐字缩放',
  };
  const ranges = {
    bend: [-150, 150, 1],
    depth: [0, 16, 1],
    outline: [0, 5, 0.1],
    slant: [-24, 24, 1],
    speed: [0.1, 3, 0.05],
    stagger: [0, 0.5, 0.01],
    maxLines: [1, 4, 1],
  };
  const defaults = {
    text: '流金岁月',
    shape: 'arc',
    material: 'gold',
    size: 164,
    weight: 900,
    font: 'serif',
    tracking: 5,
    bend: 36,
    depth: 6,
    outline: 1.25,
    slant: 0,
    autoFit: true,
    maxLines: 1,
    path: [
      [0.02, 0.62],
      [0.31, 0.04],
      [0.66, 0.99],
      [0.98, 0.33],
    ],
    motion: 'shine',
    speed: 1,
    stagger: 0.14,
  };
  const fields = [...Object.keys(defaults), 'accent'];
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
      : null;
  const split = (s) =>
    segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s);
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
  const tau = Math.PI * 2;
  const resolve = (node) => {
    const m = materials[node.material || 'gold'];
    return { ...defaults, ...node, color: node.color ?? m.color, accent: node.accent ?? m.accent };
  };
  function validate(n) {
    const test = (v, key) => {
      if (!v) throw Error('艺术字配置无效 · ' + n.id + '.' + key);
    };
    test(
      typeof n.text === 'string' &&
        n.text.length <= 300 &&
        n.text.trim() &&
        split(n.text).length <= 100,
      'text 需 1–100 个字符',
    );
    test(n.text.trim().split(/\r\n?|\n/).length <= 4, '最多 4 行');
    for (const [k, choices] of Object.entries({
      shape: shapes,
      material: materials,
      motion: motions,
    })) {
      if (k in n) test(typeof n[k] === 'string' && Object.hasOwn(choices, n[k]), k);
    }
    if ('autoFit' in n) test(typeof n.autoFit === 'boolean', 'autoFit');
    for (const [k, [min, max, step]] of Object.entries(ranges)) {
      if (k in n)
        test(
          Number.isFinite(n[k]) &&
            n[k] >= min &&
            n[k] <= max &&
            (step !== 1 || Number.isInteger(n[k])),
          k,
        );
    }
    if ('path' in n) {
      test(
        Array.isArray(n.path) &&
          n.path.length === 4 &&
          n.path.every(
            (p) =>
              Array.isArray(p) &&
              p.length === 2 &&
              p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1),
          ),
        'path 需要四个归一化坐标',
      );
      test(
        n.path[3][0] - n.path[0][0] >= 0.1 &&
          n.path.every((p, i) => !i || p[0] >= n.path[i - 1][0]),
        '控制点需从左到右排列',
      );
    }
    return split(n.text).length;
  }
  function patch(scene, id, changes) {
    const layer = Scene.find(Scene.validate(scene), id);
    if (
      layer.component !== 'creativeText' ||
      !changes ||
      Array.isArray(changes) ||
      typeof changes !== 'object'
    )
      throw Error('请指定艺术字图层和参数');
    for (const k of Object.keys(changes))
      if (![...fields, 'color'].includes(k)) throw Error('不可修改的艺术字参数 ' + k);
    const update = { ...changes };
    if ('material' in changes) {
      if (!('color' in changes)) update.color = null;
      if (!('accent' in changes)) update.accent = null;
    }
    return Scene.patch(scene, id, update);
  }
  // Sample a cubic once, then find glyph centres by arc length, not by parameter t.
  function curve(path, w, h) {
    const points = [];
    let length = 0;
    for (let i = 0; i <= 240; i++) {
      const t = i / 240,
        u = 1 - t;
      const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const pos = (k) => path.reduce((s, p, j) => s + p[k] * weights[j], 0);
      const x = pos(0) * w,
        y = pos(1) * h;
      if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      points.push({ x, y, length });
    }
    return {
      length,
      at(f) {
        const d = clamp(f, 0, 1) * length;
        const i = Math.max(
          1,
          points.findIndex((p) => p.length >= d),
        );
        const p = points[i - 1],
          q = points[i],
          k = (d - p.length) / (q.length - p.length || 1);
        return {
          x: p.x + (q.x - p.x) * k,
          y: p.y + (q.y - p.y) * k,
          angle: Math.atan2(q.y - p.y, q.x - p.x),
        };
      },
    };
  }
  function font(n, px) {
    return (
      n.weight +
      ' ' +
      px +
      'px ' +
      (n.font === 'serif'
        ? 'Georgia,"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif'
        : 'Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif')
    );
  }
  // Layout coordinates are in em units until the final uniform fit.
  function layout(c, n, w, h) {
    c.font = font(n, 160);
    const text = n.text.trim().replace(/\r\n?/g, '\n'),
      straight = n.shape === 'line';
    const gap = clamp(n.tracking / n.size, -0.14, 0.8),
      shear = Math.tan((n.slant * Math.PI) / 180);
    const metrics = new Map();
    const measure = (ch) => {
      if (!metrics.has(ch)) {
        const m = c.measureText(ch),
          width = m.width / 160;
        metrics.set(ch, {
          ch,
          width,
          left: -m.actualBoundingBoxLeft / 160 - width / 2,
          right: m.actualBoundingBoxRight / 160 - width / 2,
          top: -m.actualBoundingBoxAscent / 160,
          bottom: m.actualBoundingBoxDescent / 160,
        });
      }
      return metrics.get(ch);
    };
    const lines = (straight ? text.split('\n') : [text.replace(/\n/g, ' ')]).map((s) =>
      split(s).map(measure),
    );
    const widthOf = (row) => row.reduce((x, m, i) => x + m.width + (i ? gap : 0), 0);
    const rows = [lines];
    if (straight && lines.length === 1) {
      const glyphs = lines[0];
      for (let count = 2; count <= n.maxLines && count <= glyphs.length; count++) {
        let rest = glyphs,
          part = [];
        for (let num = count; num > 1; num--) {
          const target = widthOf(rest) / num;
          let best = 1,
            score = Infinity,
            advance = 0;
          for (let i = 1; i <= rest.length - num + 1; i++) {
            advance += rest[i - 1].width + (i > 1 ? gap : 0);
            const before = rest[i - 1].ch,
              after = rest[i].ch;
            const splitWord = /[a-z\d]/i.test(before) && /[a-z\d]/i.test(after);
            const splitPunctuation =
              /[（【《“‘(]/.test(before) || /[、，。！？：；）】》”’!?,.)]/.test(after);
            const penalty = splitPunctuation ? 2 : splitWord ? 0.7 : 0;
            const cost = Math.abs(advance - target) + penalty;
            if (cost < score) {
              score = cost;
              best = i;
            }
          }
          part.push(rest.slice(0, best));
          rest = rest.slice(best);
        }
        rows.push([...part, rest]);
      }
    }
    const spline = n.shape === 'path' ? curve(n.path, w, h) : null;
    const totalAngle = n.shape === 'arc' ? (n.bend * Math.PI) / 180 : 0;
    function arrange(lines) {
      let l = Infinity,
        r = -Infinity,
        t = Infinity,
        b = -Infinity;
      const glyphs = [];
      const depth = n.depth / 100,
        edge = n.outline / 100 + 0.018;
      const wave =
        n.motion === 'wave' || n.motion === 'lift' ? 0.11 : n.motion === 'pulse' ? 0.04 : 0;
      lines.forEach((row, j) => {
        const advance = widthOf(row) || 1,
          center = advance / 2;
        const top = Math.min(0, ...row.map((m) => m.top)),
          bottom = Math.max(0, ...row.map((m) => m.bottom));
        const baseline = -(top + bottom) * 0.5;
        let offset = 0;
        for (const m of row) {
          const distance = offset + m.width / 2 - center;
          offset += m.width + gap;
          if (!m.ch.trim()) continue;
          let x = distance,
            y = j * (1.17 + depth),
            angle = 0;
          if (totalAngle) {
            const radius = advance / totalAngle;
            angle = distance / radius;
            x = radius * Math.sin(angle);
            y = radius * (1 - Math.cos(angle));
          } else if (spline) {
            const p = spline.at(0.5 + distance / advance);
            x = (p.x * advance) / spline.length;
            y = (p.y * advance) / spline.length;
            angle = p.angle;
          }
          const cs = Math.cos(angle),
            sn = Math.sin(angle);
          for (const ix of [m.left - edge - depth * 0.3, m.right + edge])
            for (const iy of [m.top + baseline - edge, m.bottom + baseline + edge + depth]) {
              const xx = x + (ix - shear * iy) * cs - iy * sn,
                yy = y + (ix - shear * iy) * sn + iy * cs;
              l = Math.min(l, xx);
              r = Math.max(r, xx);
              t = Math.min(t, yy);
              b = Math.max(b, yy);
            }
          glyphs.push({ ...m, x, y, angle, baseline });
        }
      });
      const margin = n.material === 'neon' ? 0.14 : 0.03;
      l -= margin + wave * 0.4;
      r += margin + wave * 0.4;
      t -= margin + wave;
      b += margin + wave;
      const scale = Math.min(n.size, w / (r - l), h / (b - t));
      const size = n.autoFit ? scale : n.size;
      const cx = w / 2 - ((r + l) * size) / 2,
        cy = h / 2 - ((t + b) * size) / 2;
      const bounds = {
        x: cx + l * size,
        y: cy + t * size,
        width: (r - l) * size,
        height: (b - t) * size,
      };
      for (const g of glyphs) {
        g.x = cx + g.x * size;
        g.y = cy + g.y * size;
      }
      return { glyphs, size, bounds, shear, lines: lines.length, clipped: scale + 1e-4 < size };
    }
    return rows.map(arrange).sort((a, b) => b.size - a.size || a.lines - b.lines)[0];
  }
  function mix(a, b, k) {
    const parts = [1, 3, 5].map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k),
    );
    return '#' + parts.map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  // Bake the bevel and extrusion once per distinct glyph. Animated frames reuse the glyph bitmaps.
  function sprite(g, n, px) {
    const cell = document.createElement('canvas'),
      p = Math.max(12, Math.min(640, px));
    const half = Math.max(0.92, Math.abs(g.left) + 0.45, Math.abs(g.right) + 0.45);
    cell.width = Math.ceil(p * half * 2);
    cell.height = Math.ceil(p * 2.08);
    const c = cell.getContext('2d');
    c.translate(cell.width / 2, cell.height / 2);
    c.scale(p / 160, p / 160);
    c.font = font(n, 160);
    c.lineJoin = 'round';
    c.miterLimit = 2;
    const x = -g.width * 80,
      y = g.baseline * 160;
    const A = n.color,
      B = n.accent,
      metal = ['gold', 'silver'].includes(n.material);
    const gradient = (stops) => {
      const brush = c.createLinearGradient(-16, -76, 13, 75);
      for (const [at, col] of stops) brush.addColorStop(at, col);
      return brush;
    };
    const stroke = (color, width, dx = 0, dy = 0) => {
      if (width <= 0) return;
      c.lineWidth = width;
      c.strokeStyle = color;
      c.strokeText(g.ch, x + dx, y + dy);
    };
    const fill = (color, dx = 0, dy = 0) => {
      c.fillStyle = color;
      c.fillText(g.ch, x + dx, y + dy);
    };
    const edge = n.outline * 3.2;
    const dark = mix(A, n.material === 'gold' ? '#4A0D00' : '#050733', 0.85);
    const wall = metal
      ? gradient([
          [0, dark],
          [0.3, A],
          [0.46, dark],
          [0.7, mix(A, '#291017', 0.64)],
          [0.82, A],
          [1, dark],
        ])
      : B;
    if (n.material === 'neon') {
      c.shadowBlur = 0.16 * p;
      c.shadowColor = A;
      stroke(A, edge + 3);
      fill(A);
      c.shadowBlur = 0.055 * p;
      stroke(A, edge + 1);
      fill(B);
      c.shadowBlur = 0;
    } else {
      if (n.depth) {
        const d = n.depth * 1.6;
        c.shadowColor = '#0800207D';
        c.shadowBlur = p * 0.047;
        c.shadowOffsetY = p * 0.046;
        fill(dark, -d * 0.3, d);
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        for (let i = Math.ceil(d); i >= 1; i--) {
          const dy = Math.min(i, d);
          stroke(i >= Math.ceil(d) ? dark : wall, edge + 1, -dy * 0.3, dy);
          fill(wall, -dy * 0.3, dy);
        }
      }
      if (metal) {
        const bevel = gradient([
          [0, '#FFFFFF'],
          [0.25, A],
          [0.43, B],
          [0.48, dark],
          [0.53, A],
          [0.75, B],
          [1, A],
        ]);
        stroke(bevel, edge + 1);
        stroke(B, edge * 0.58, 0, -0.52);
        const face = gradient([
          [0, B],
          [0.08, '#FFFFFF'],
          [0.18, B],
          [0.4, mix(A, B, 0.5)],
          [0.48, A],
          [0.505, mix(A, dark, 0.32)],
          [0.63, A],
          [0.8, B],
          [0.91, '#FFFFFF'],
          [1, A],
        ]);
        fill(face);
      } else {
        stroke(n.material === 'ink' ? B : '#19153B', edge);
        fill(A);
      }
    }
    return { cell, width: cell.width / p, height: cell.height / p };
  }
  function mount(canvas, node, w, h) {
    const c = canvas.getContext('2d');
    let n,
      plan,
      time = 0,
      sprites;
    function draw(seconds) {
      time = seconds;
      const { size, shear, glyphs } = plan;
      c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      c.clearRect(0, 0, w, h);
      const t = time * n.speed;
      glyphs.forEach((g, i) => {
        const phase = t - i * n.stagger,
          cycle = Math.sin((phase * tau) / 2.6);
        let dy = 0,
          scale = size;
        if (n.motion === 'wave') dy = cycle * 0.093 * size;
        if (n.motion === 'lift') dy = -Math.pow(Math.max(0, cycle), 6) * 0.105 * size;
        if (n.motion === 'pulse') scale *= 1 + cycle * 0.052;
        const s = sprites.get(g.ch + '|' + g.baseline);
        c.save();
        c.translate(g.x, g.y + dy);
        c.rotate(g.angle);
        c.transform(scale, 0, -shear * scale, scale, 0, 0);
        c.drawImage(s.cell, -s.width / 2, -s.height / 2, s.width, s.height);
        c.restore();
      });
      if (n.motion === 'shine') {
        const mid = ((t / 3.6 + 0.24) % 1) * 1.85 - 0.45;
        const brush = c.createLinearGradient((mid - 0.12) * w, h, (mid + 0.12) * w, h * 0.5);
        for (const [pos, alpha] of [
          [0, 0],
          [0.35, 0.12],
          [0.52, 0.88],
          [0.8, 0.2],
          [1, 0],
        ])
          brush.addColorStop(pos, 'rgba(255,255,255,' + alpha + ')');
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = brush;
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'source-over';
      }
    }
    function update(values) {
      validate(values);
      n = resolve(values);
      plan = layout(c, n, w, h);
      sprites = new Map();
      const px = Math.min(
        640,
        Math.max(18, (plan.size * canvas.width) / w),
        Math.sqrt(3000000 / Math.max(1, plan.glyphs.length)),
      );
      for (const g of plan.glyphs) {
        const key = g.ch + '|' + g.baseline;
        if (!sprites.has(key)) sprites.set(key, sprite(g, n, px));
      }
      const round = (x) => Math.round(x * 100) / 100;
      canvas.typeInfo = {
        fontSize: round(plan.size),
        weight: n.weight,
        shape: n.shape,
        glyphCount: plan.glyphs.length,
        lineCount: plan.lines,
        clipped: plan.clipped,
        bounds: Object.fromEntries(Object.entries(plan.bounds).map(([k, v]) => [k, round(v)])),
      };
      canvas.graphicAnimated = n.motion !== 'none';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', n.text);
      canvas.textContent = n.text;
      draw(time);
    }
    canvas.previewText = update;

    canvas.drawGraphics = draw;
    update(node);
  }
  return { defaults, materials, shapes, motions, ranges, fields, validate, resolve, patch, mount };
})();
