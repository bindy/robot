// Two original, seeded Canvas presets. No external images, fonts or scripts.
function renderArt(el, n, pixelBudget) {
  const canvas = document.createElement('canvas');
  const w = el.clientWidth,
    h = el.clientHeight;
  if (!w || !h) return;
  const resolution = Math.min(2, 1600 / w, 1600 / h, Math.sqrt(pixelBudget / (w * h)));
  canvas.width = Math.max(1, Math.round(w * resolution));
  canvas.height = Math.max(1, Math.round(h * resolution));
  Object.assign(canvas.style, {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  });
  el.append(canvas);
  if (n.component === 'creativeText') return CreativeText.mount(canvas, n, w, h);
  if (n.component === 'shaderRender') return ShaderRender.mount(canvas, n);
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (n.component === 'imageComposer') return Composer.render(canvas, n);
  c.scale(canvas.width / w, canvas.height / h);
  c.scale(w / 390, h / 270);
  if (n.fit === 'cover' || n.fit === 'contain') {
    const k = (n.fit === 'contain' ? Math.min : Math.max)(w / 390, h / 270);
    c.translate(195, 135);
    c.scale((k * 390) / w, (k * 270) / h);
    c.translate(-195, -135);
  }
  if (n.component === 'graphicsRender') return Graphics.mount(c, n);
  let seed = 327;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  if (visualPresets.has(n.preset)) return visualPresets.draw(c, n, rand);
  const path = (pts, col) => {
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    c.fillStyle = col;
    c.fill();
  };
  const grad = (y1, y2, ...stops) => {
    const g = c.createLinearGradient(0, y1, 0, y2);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  if (n.preset === 'contours') {
    c.lineWidth = 1.25;
    c.strokeStyle = n.color || '#ffffff';
    for (let i = 0; i < 27; i++) {
      c.beginPath();
      c.moveTo(430, 10 * i);
      c.bezierCurveTo(
        115 + i * 13,
        16 + i * 6,
        350 + i * 9,
        165 + i * 14,
        115 + i * 9,
        173 + i * 11,
      );
      c.bezierCurveTo(24 + i * 8, 177 + i * 13, 38 + i * 14, 278, 0 + i * 11, 300);
      c.stroke();
    }
    return;
  }
  const accent = n.accent || '#ff693c',
    ink = n.color || '#0c2338';
  c.fillStyle = grad(0, 158, accent + '00', accent + '30', accent + 'a0');
  c.fillRect(0, 0, 390, 200);
  c.fillStyle = grad(14, 150, accent, accent, accent + '44');
  c.beginPath();
  c.arc(284, 83, 69, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 54; i++) {
    const x = rand() * 450 - 40,
      y = 30 + rand() * 100,
      d = rand() * 92;
    path(
      [
        [x - d, y],
        [x, y - rand() * 2],
        [x + d, y],
        [x - 5, y + 1],
      ],
      '#fff1cf55',
    );
  }
  function ridge(pts, rough) {
    const out = [];
    function split(x, y, u, v) {
      if (u - x < 0.55) {
        out.push([x, y]);
        return;
      }
      const m = (x + u) / 2,
        f = (y + v) / 2 + (rand() - 0.5) * Math.pow(u - x, 0.73) * rough;
      split(x, y, m, f);
      split(m, f, u, v);
    }
    for (let i = 1; i < pts.length; i++) split(...pts[i - 1], ...pts[i]);
    out.push(pts.at(-1));
    return out;
  }
  function layer(pts, rough, col) {
    const top = ridge(pts, rough);
    path([...top, [395, 275], [-5, 275]], col);
    return top;
  }
  layer(
    [
      [-3, 84],
      [38, 66],
      [124, 109],
      [171, 47],
      [183, 56],
      [194, 53],
      [251, 110],
      [283, 98],
      [348, 63],
      [394, 84],
    ],
    1.25,
    grad(50, 147, '#e79665', '#ffdeb0'),
  );
  layer(
    [
      [-3, 70],
      [52, 95],
      [107, 71],
      [148, 89],
      [194, 68],
      [235, 97],
      [268, 86],
      [319, 108],
      [394, 59],
    ],
    0.88,
    grad(64, 154, '#a67e75', '#ffd7a4'),
  );
  function peak(points, top, bottom, light) {
    const edge = layer(points, 1, grad(60, 166, top, bottom));
    for (let i = 0; i < edge.length - 2; i++) {
      const [x, y] = edge[i],
        [u, v] = edge[i + 2];
      if (v < y && rand() < 0.45) continue;
      const length = (0.15 + rand() * 0.85) * Math.max(0, 144 - y) * 0.9;
      const dx = length * (0.28 + rand() * 0.9);
      const tail = ridge(
        [
          [x, y],
          [x + dx * 0.33, y + length * 0.45],
          [x + dx * 0.62, y + length * 0.53],
          [x + dx, y + length],
        ],
        0.62,
      );
      path(
        [...tail, [u + dx * 0.28, v + length * 0.5], [u, v]],
        light + (rand() < 0.36 ? '99' : '33'),
      );
    }
  }
  peak(
    [
      [-4, 103],
      [39, 79],
      [56, 90],
      [104, 37],
      [118, 52],
      [127, 50],
      [165, 98],
      [206, 124],
      [238, 101],
      [250, 108],
      [286, 82],
      [314, 110],
      [394, 81],
    ],
    '#37556a',
    '#d6aca0',
    '#ffe1ac',
  );
  peak(
    [
      [-4, 64],
      [35, 93],
      [46, 90],
      [72, 114],
      [114, 90],
      [131, 92],
      [156, 69],
      [174, 83],
      [188, 82],
      [248, 138],
      [286, 120],
      [334, 83],
      [342, 92],
      [367, 60],
      [394, 53],
    ],
    '#114767',
    '#87a4ad',
    '#ffdbac',
  );
  layer(
    [
      [-4, 97],
      [29, 103],
      [94, 142],
      [117, 134],
      [142, 136],
      [208, 155],
      [239, 147],
      [285, 151],
      [322, 116],
      [358, 123],
      [394, 90],
    ],
    0.85,
    grad(105, 179, '#175578', '#9bb1b2'),
  );
  layer(
    [
      [-4, 100],
      [54, 132],
      [97, 126],
      [185, 161],
      [237, 175],
      [289, 150],
      [348, 139],
      [394, 115],
    ],
    0.75,
    grad(114, 193, '#174969', '#78a1b0'),
  );
  // The river winds into the valley.
  path(
    [
      [5, 174],
      [390, 174],
      [390, 232],
      [0, 232],
    ],
    grad(174, 224, '#ffc68d', '#73a6ae'),
  );
  for (let i = 0; i < 120; i++) {
    const y = 174 + rand() * 40,
      x = 145 + rand() * 130;
    path(
      [
        [x, y],
        [x + rand() * 49, y],
        [x + 6, y + 0.7],
      ],
      '#fff0c788',
    );
  }
  function forest(pts, col, height, count) {
    const edge = layer(pts, 0.38, col);
    for (let i = 0; i < count; i++) {
      const [x, y] = edge[Math.floor(rand() * edge.length)],
        d = height * (0.04 + rand() ** 3);
      tree(x, y + 0.6, d, col);
    }
  }
  function tree(x, y, d, col) {
    const pts = [];
    for (const k of [-1, 1]) {
      for (let i = 1; i <= 12; i++) {
        const width = ((d * i) / 62) * k * (0.48 + rand() * 0.56);
        pts.push(
          [x + width * 0.36, y - d + (i * d) / 12 - 0.09 * d],
          [x + width, y - d + (i * d) / 12],
        );
      }
      if (k === -1) {
        pts.reverse();
        pts.push([x, y - d * 1.12]);
      }
    }
    path(pts, col);
  }
  forest(
    [
      [-4, 117],
      [50, 149],
      [135, 160],
      [198, 178],
      [259, 182],
    ],
    '#255671',
    6,
    650,
  );
  forest(
    [
      [178, 191],
      [269, 179],
      [315, 158],
      [394, 131],
    ],
    '#183f5b',
    9,
    650,
  );
  forest(
    [
      [-4, 145],
      [34, 164],
      [82, 174],
      [149, 195],
      [238, 201],
      [248, 204],
    ],
    '#183e57',
    14,
    500,
  );
  forest(
    [
      [103, 227],
      [167, 217],
      [236, 209],
      [263, 198],
      [307, 188],
      [394, 158],
    ],
    '#102f47',
    21,
    800,
  );
  forest(
    [
      [-5, 178],
      [42, 195],
      [116, 216],
      [178, 234],
      [248, 225],
      [305, 215],
      [395, 181],
    ],
    ink,
    22,
    470,
  );
  for (let i = 0; i < 42; i++) {
    const x = i < 20 ? rand() * 81 : 320 + rand() * 74;
    const d = Math.abs(x - 195) * rand() * 0.37;
    tree(x, 216 + rand() * 15, d, ink);
  }
  for (const [x, y, k] of [
    [180, 26, 1],
    [203, 20, 0.62],
    [197, 32, 0.56],
    [156, 13, 0.48],
    [171, 18, 0.36],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.rotate(-0.24);
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(-10, -3);
    c.quadraticCurveTo(-3, -3, 0, 1);
    c.quadraticCurveTo(4, -3, 10, -1);
    c.quadraticCurveTo(4, -2, 0, 4);
    c.closePath();
    c.fill();
    c.restore();
  }
  const pic = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let p = 0; p < pic.data.length; p += 4) {
    const delta = (rand() - 0.5) * 28 * Math.min(1, (1 - p / pic.data.length) * 6);
    for (let i = 0; i < 3; i++) pic.data[p + i] += delta;
  }
  c.putImageData(pic, 0, 0);
}
