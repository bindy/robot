// All paths are authored here. The scene chooses a preset and palette, never executable code.
const visualPresets = (() => {
  const tau = Math.PI * 2;
  const point = (x, y, r, t) => [x + Math.cos(t) * r, y + Math.sin(t) * r];
  function mix(a, b, f) {
    f = Math.max(0, Math.min(1, f));
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(
            parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f,
          )
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  function kit(c, n, rand) {
    const a = n.color || '#3454df',
      b = n.accent || '#99f6ff',
      white = '#ffffff',
      dark = mix(a, '#030014', 0.58),
      light = mix(b, white, 0.7);
    const gradient = (g, stops) => {
      stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
      return g;
    };
    const grad = (x, y, u, v, ...colors) => gradient(c.createLinearGradient(x, y, u, v), colors);
    const radial = (x, y, r, ...colors) =>
      gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);
    const within = (x, y, angle, scale, draw) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(scale, scale);
      draw();
      c.restore();
    };
    function fill(path, col, stroke, width = 1) {
      if (col) {
        c.fillStyle = col;
        c.fill(path);
      }
      if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke(path);
      }
    }
    function line(pts, col, width = 1) {
      const p = new Path2D();
      for (const v of pts) p.lineTo(...v);
      fill(p, null, col, width);
    }
    function poly(pts, col, stroke) {
      const p = new Path2D();
      for (const v of pts) p.lineTo(...v);
      p.closePath();
      fill(p, col, stroke, 0.6);
    }
    function ellipse(x, y, r, h, col, stroke, width = 1, angle = 0) {
      const p = new Path2D();
      p.ellipse(x, y, r, h, angle, 0, tau);
      fill(p, col, stroke, width);
    }
    const disc = (x, y, r, col) => ellipse(x, y, r, r, col);
    const glow = (x, y, r, col) => disc(x, y, r, radial(x, y, r, col, col.slice(0, 7) + '00'));
    function spark(x, y, r, col) {
      glow(x, y, 2 * r, col + '45');
      within(x, y, 0, r / 10, () =>
        fill(new Path2D('M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13'), col),
      );
    }
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const bez = (d, col, width = 1) => fill(new Path2D(d), null, col, width);
    return {
      c,
      n,
      a,
      b,
      dark,
      light,
      white,
      rand,
      grad,
      radial,
      within,
      fill,
      line,
      poly,
      ellipse,
      disc,
      glow,
      spark,
      rect,
      bez,
    };
  }
  function coin(
    { c, a, b, light, dark, within, grad, ellipse, disc, fill, line },
    x,
    y,
    r,
    angle = 0,
    squash = 0.82,
    mark = true,
  ) {
    within(x, y, angle, r / 60, () => {
      const metal = grad(-60, 0, 60, 0, dark, a, b, light, a, dark, b, a, dark);
      for (let i = 11; i >= 0; i--) ellipse(0, i, 60, 60 * squash, metal);
      for (let i = 0; i < 46; i++) {
        const t = (i * Math.PI) / 46;
        const x = 59.6 * Math.cos(t),
          y = 60 * squash * Math.sin(t);
        line(
          [
            [x, y],
            [x, y + 10],
          ],
          dark + '77',
          1,
        );
      }
      c.scale(1, squash);
      ellipse(0, 0, 60, 60, grad(-50, -40, 45, 50, light, b, a, b, light), light, 1.4);
      ellipse(0, 0, 51, 51, grad(-40, -40, 38, 35, a, b, light, b, a), dark + '75', 2);
      ellipse(0, 0, 48, 48, null, b, 2);
      for (let i = 0; i < 36; i++) disc(...point(0, 0, 55, (i * tau) / 36), 1.1, light);
      if (mark) {
        const yen = new Path2D(
          'M-25 -26H-12L0 -8L12 -26H25L8 -2H22V6H6V11H22V19H6V31H-6V19H-22V11H-6V6H-22V-2H-8Z',
        );
        c.translate(0, 2);
        fill(yen, dark);
        c.translate(0, -3);
        fill(yen, grad(-18, -30, 20, 24, light, a, b, a), light, 1);
      }
    });
  }
  function coins(k) {
    const { a, ellipse, radial, spark, light } = k;
    ellipse(196, 223, 151, 25, radial(190, 220, 145, a + '66', a + '00'));
    for (let i = 0; i < 6; i++) coin(k, 144 + (i % 2) * 3, 202 - i * 14, 67, 0, 0.34, i === 5);
    coin(k, 240, 156, 69, 0.4, 0.96);
    coin(k, 193, 62, 48, -0.47, 0.6);
    spark(96, 96, 12, light);
    spark(277, 103, 14, light);
    spark(241, 36, 7, light);
    spark(61, 154, 6, light);
  }
  function horse({ c, a, b, light, white, dark, rand, spark, glow, grad, poly, fill, bez, disc }) {
    glow(197, 132, 133, a + '55');
    for (let i = 0; i < 90; i++) {
      const x = 40 + rand() * 306,
        y = 36 + rand() * 197;
      disc(x, y, rand() * 1.2, b + '9a');
    }
    // Galloping horse, mane and tail, with clipped faceted highlights.
    const segments = [
      [
        'M114 114 Q91 86 58 116 T6 139 Q28 156 65 130 L28 165 Q58 160 84 130 L61 155 Q101 135 114 114',
        0,
      ],
      ['M145 150 L115 175 L92 202 L46 209 L38 219 L50 220 L56 215 L103 214 L135 189 L164 158Z', 1],
      [
        'M219 117 L267 114 L299 126 L337 134 L353 130 L358 139 L342 143 L293 139 L259 134 L234 151Z',
        1,
      ],
      ['M191 118 Q204 62 239 51 Q209 47 178 69 L197 67 L156 99 L183 90 L154 112Z', 0],
      [
        'M119 104 Q137 94 164 107 Q192 117 213 81 Q233 39 269 41 L282 24 L281 44 L295 31 L292 53 L308 72 L316 79 L311 93 L298 92 L284 80 Q268 84 264 73 L248 122 Q247 148 220 159 Q195 175 153 155 Q127 181 97 172 L61 188 L32 210 L22 208 L31 198 L43 193 L75 161 L108 148 Q87 121 119 104Z',
        2,
      ],
      [
        'M218 123 L257 95 L287 89 L299 95 L332 114 L352 111 L365 120 L357 124 L345 121 L326 126 L284 107 L247 139 L225 146Z',
        3,
      ],
    ];
    for (const [d, layer] of segments) {
      const p = new Path2D(d);
      fill(p, grad(150, 65, 207, 180, light, b, a, dark), b, 0.7);
      c.save();
      c.clip(p);
      for (let j = 0; j < 9; j++) {
        const y = j * 26;
        for (let i = 0; i < 15; i++) {
          const x = i * 28 + (j % 2 ? 13 : 0);
          for (let sign of [-1, 1]) {
            const q = rand();
            const col =
              layer === 1
                ? mix(dark, a, q)
                : q > 0.87
                  ? mix(b, light, rand())
                  : mix(a, b, q * (layer === 0 ? 0.65 : 1));
            poly(
              [
                [x, y],
                [x + 28, y],
                [x + 14, y + sign * 26],
              ],
              col,
              light + '66',
            );
          }
        }
      }
      c.restore();
    }
    poly(
      [
        [263, 51],
        [273, 49],
        [265, 76],
        [232, 135],
        [246, 88],
      ],
      light + 'aa',
    );
    poly(
      [
        [103, 146],
        [128, 119],
        [153, 132],
        [118, 130],
      ],
      white + '9f',
    );
    poly(
      [
        [258, 60],
        [237, 78],
        [206, 116],
        [227, 73],
      ],
      light + 'dd',
    );
    poly(
      [
        [133, 151],
        [177, 137],
        [202, 153],
      ],
      b + 'bc',
    );
    poly(
      [
        [284, 58],
        [293, 61],
        [287, 64],
      ],
      dark,
    );
    disc(307, 81, 1.7, dark);
    for (let i = 0; i < 8; i++)
      bez(
        'M252 44 Q208 ' +
          (25 + i * 6) +
          ' 172 ' +
          (68 + i * 5) +
          ' L' +
          (123 - i * 4) +
          ' ' +
          (80 + i * 3),
        i % 2 ? b : a,
        1.5,
      );
    for (let i = 0; i < 7; i++)
      bez(
        'M112 114 Q88 ' + (67 + i * 6) + ' 46 ' + (115 + i * 6) + ' T10 ' + (116 + i * 6),
        i % 2 ? b : a,
        1,
      );
    for (const [x, y, r] of [
      [245, 59, 8],
      [204, 143, 5],
      [99, 124, 6],
      [160, 62, 4],
      [302, 172, 5],
      [74, 76, 3],
    ])
      spark(x, y, r, white);
  }
  function globe({ c, a, b, light, grad, radial, disc, glow, ellipse, line, rand, spark }) {
    const X = 195,
      Y = 135,
      R = 103;
    glow(X, Y, 135, a + 'dd');
    ellipse(X, Y, R, R, radial(225, 85, 164, b + 'b0', a + '77', a + '26', b + 'aa'), b, 2);
    const project = (u, v) => [X + R * Math.sin(u) * Math.cos(v), Y + R * Math.sin(v)];
    for (let i = -5; i <= 5; i++) {
      const t = (i * Math.PI) / 12;
      const seq = Array.from({ length: 51 }, (_, j) => (j / 50 - 0.5) * Math.PI);
      line(
        seq.map((v) => project(t, v)),
        b + '6a',
        0.65,
      );
      line(
        seq.map((v) => project(v, t)),
        b + '6a',
        0.65,
      );
    }
    const land = new Path2D(
      'M104 72L129 67L143 77L164 78L168 94L158 107L144 117L149 132L169 145L187 163L172 186L156 210L149 167L137 142L124 125L110 119ZM153 50L187 36L181 66L165 72ZM189 91L220 64L272 66L298 96L274 106L268 132L254 136L245 118L231 151L218 124L209 107L188 113L184 134L202 153L219 178L204 200L191 172L191 153L174 136L181 114L204 101ZM253 163L272 148L287 175L256 183Z',
    );
    const matrix = c.getTransform();
    for (let x = 94; x < 297; x += 3.5)
      for (let y = 34; y < 237; y += 3.5)
        if (
          Math.hypot(x - X, y - Y) < 100 &&
          c.isPointInPath(land, x * matrix.a + matrix.e, y * matrix.d + matrix.f)
        )
          disc(x, y, rand() * 0.6 + 0.8, light);
    for (const t of [-0.42, 0.32]) {
      ellipse(X, Y, 164, 44, null, grad(60, 180, 310, 90, b + '11', light, b + '33'), 1.25, t);
      spark(X + 151 * Math.cos(t), Y + 151 * Math.sin(t), 7, light);
    }
    spark(130, 57, 11, light);
  }
  function energy({ c, a, b, light, grad, glow, disc, rand, ellipse, line, spark, radial }) {
    glow(195, 135, 136, a);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 110; i++) {
      const pts = [];
      for (let j = 0; j <= 128; j++) {
        const t = (tau * j) / 128,
          r = 80 + 12 * Math.sin(3 * t + i / 18) + Math.sin(2 * t + i / 23) * 9 + i / 10;
        pts.push(point(195, 135, r, t));
      }
      line(pts, grad(125, 78, 258, 195, a + '33', b + '19', a + '20'), 0.8);
    }
    for (let i = 0; i < 420; i++) {
      const t = rand() * tau,
        r = 82 + 65 * rand(),
        [x, y] = point(195, 135, r, t);
      disc(x, y, rand() * 1.3, (rand() > 0.45 ? b : a) + 'bb');
    }
    c.globalCompositeOperation = 'source-over';
    disc(195, 135, 67, radial(173, 113, 88, a + '44', '#070721d0', a, b, light));
    ellipse(195, 135, 68, 68, null, b + 'aa', 0.9);
    spark(245, 182, 11, light);
  }
  function orbit({
    a,
    b,
    light,
    dark,
    rand,
    radial,
    grad,
    disc,
    spark,
    within,
    ellipse,
    glow,
    bez,
  }) {
    for (let i = 0; i < 130; i++)
      disc(17 + rand() * 352, 10 + rand() * 251, rand() * 1.15, b + '99');
    within(195, 135, -0.38, 1, () => {
      glow(0, 0, 108, a + '85');
      for (let r = 108; r < 180; r += 16) ellipse(0, 0, r, r * 0.23, null, b + '80', 0.9);
      disc(0, 0, 81, radial(-38, -55, 142, light, b, a, dark, '#090624'));
      for (let i = 0; i < 32; i++) {
        const r = 106 + i * 1.55;
        bez(
          'M-' + r + ' 0 A' + r + ' ' + r * 0.26 + ' 0 0 0 ' + r + ' 0',
          grad(-r, 0, r, 0, a + '44', b, light, a + '55'),
          i % 4 ? 1 : 2,
        );
      }
      for (const [x, y, r] of [
        [-114, 20, 13],
        [93, -42, 9],
        [140, 20, 6],
      ])
        disc(x, y, r, radial(x - 3, y - 4, r * 1.5, light, a, dark));
    });
    spark(277, 42, 6, light);
  }
  function ribbon({ a, b, light, rand, c, grad, bez, spark, disc }) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 108; i++) {
      const f = i / 108;
      bez(
        'M-15 ' +
          (140 + 88 * f) +
          ' C102 ' +
          (-50 + 178 * f) +
          ' 283 ' +
          (383 - 190 * f) +
          ' 407 ' +
          (47 - 32 * f),
        grad(0, 0, 390, 0, a + '03', a + '55', b + '65', a + '30', b + '03'),
        i % 16 ? 1 : 2,
      );
    }
    for (let i = 0; i < 380; i++) {
      const x = rand() * 390,
        y = 138 + 42 * Math.sin((x - 156) / 52) + (rand() - 0.5) * rand() * 150;
      disc(x, y, rand() ** 2 * 1.8, b + 'c0');
    }
    spark(92, 99, 9, light);
    spark(310, 143, 7, light);
  }
  function lantern({
    c,
    a,
    b,
    dark,
    light,
    grad,
    radial,
    within,
    ellipse,
    line,
    rect,
    bez,
    rand,
    disc,
    spark,
  }) {
    for (let i = 0; i < 36; i++) disc(40 + rand() * 310, 20 + rand() * 224, rand() * 2, b);
    function one(x, y, s, t) {
      within(x, y, t, s, () => {
        line(
          [
            [0, -200],
            [0, -65],
          ],
          dark,
          2,
        );
        for (let i = -7; i <= 7; i++)
          line(
            [
              [i, 72],
              [i * 1.7 + 4, 144 + rand() * 7],
            ],
            i % 2 ? a : dark,
            1.6,
          );
        ellipse(0, 0, 88, 70, radial(-20, -17, 100, mix(a, b, 0.5), a, dark), b, 2.2);
        for (let i = -3; i <= 3; i++)
          bez('M' + i * 6 + ' -66 Q' + i * 45 + ' 0 ' + i * 6 + ' 66', b + '91', 1.6);
        for (const sign of [-1, 1]) {
          rect(-35, sign * 65 - 7, 70, 14, grad(-35, 0, 35, 0, dark, b, light, b, dark));
          rect(-28, sign * 74 - 2, 56, 5, dark);
        }
        ellipse(0, 88, 10, 12, b, dark, 1);
        for (let i = 0; i < 8; i++)
          ellipse(0, 0, 11, 30, null, light + 'ee', 1.2, (i * Math.PI) / 4);
      });
    }
    one(257, 77, 0.76, -0.09);
    one(139, 111, 0.98, 0.09);
    spark(307, 144, 9, b);
    spark(54, 71, 6, b);
  }
  function envelope(k) {
    const { a, b, light, dark, within, grad, poly, fill, spark, ellipse } = k;
    within(195, 143, -0.15, 1, () => {
      const body = new Path2D(
        'M-99 -45L-10 -114Q0 -121 10 -114L99 -45V70Q99 80 89 80H-89Q-99 80 -99 70Z',
      );
      fill(body, grad(0, -110, 0, 30, a, dark), b, 2);
      coin(k, 0, -46, 55, 0.08, 1);
      poly(
        [
          [-99, -45],
          [52, 38],
          [95, 77],
          [-98, 77],
        ],
        grad(-99, 0, 29, 70, mix(a, light, 0.3), a, dark),
      );
      poly(
        [
          [99, -45],
          [-59, 58],
          [-92, 78],
          [97, 78],
        ],
        grad(95, -27, -68, 35, a, dark),
      );
      fill(
        new Path2D('M-97 73L-10 15Q0 9 10 15L97 73Q97 80 88 80H-88Q-97 80 -97 73'),
        grad(0, 15, 0, 80, mix(a, b, 0.5), a),
        b,
        1,
      );
      ellipse(0, 16, 19, 19, b, light, 2);
      spark(0, 16, 11, dark);
    });
    coin(k, 65, 100, 19, -0.56, 0.63);
    coin(k, 321, 164, 22, 0.53, 0.66);
    spark(287, 38, 10, b);
    spark(113, 49, 8, light);
  }
  function fireworks({ a, b, light, rand, glow, line, disc }) {
    for (const [x, y, r, col] of [
      [94, 151, 74, a],
      [265, 102, 89, b],
      [176, 77, 65, a],
      [222, 188, 52, b],
    ]) {
      glow(x, y, r, col + '77');
      for (let i = 0; i < 96; i++) {
        const t = (i * tau) / 96,
          len = r * (0.28 + rand() * 0.78);
        for (let k = 1; k < 16; k++) {
          const pos = (j) => [
            x + (Math.cos(t) * len * j) / 16,
            y + (Math.sin(t) * len * j) / 16 + (j / 16) ** 3 * len * 0.32,
          ];
          line(
            [pos(k), pos(k + 0.75)],
            mix(light, col, k / 14) + (k < 8 ? '66' : 'cf'),
            0.65 + rand() * 0.75,
          );
        }
        disc(x + Math.cos(t) * len, y + Math.sin(t) * len + len * 0.32, rand() * 1.6, light);
      }
    }
  }
  function growth({ a, b, light, dark, poly, grad, within, fill, spark }) {
    for (let i = 0; i < 4; i++) {
      const h = [46, 72, 100, 148][i];
      within(68 + i * 67, 230, 0, 1, () => {
        poly(
          [
            [0, 0],
            [0, -h],
            [34, 9 - h],
            [34, 9],
          ],
          grad(0, -h, 27, 8, b, a),
        );
        poly(
          [
            [34, 9],
            [34, 9 - h],
            [52, -h],
            [52, 0],
          ],
          grad(35, -h, 52, 13, a, dark),
        );
        poly(
          [
            [0, -h],
            [18, -h - 9],
            [52, -h],
            [34, 9 - h],
          ],
          grad(0, 0, 52, 0, light, b),
          light,
        );
      });
    }
    fill(
      new Path2D('M51 158L133 85L187 103L259 41L245 27L304 21L293 77L277 60L192 129L136 110Z'),
      grad(63, 166, 279, 24, a, dark, a),
    );
    spark(82, 80, 12, b);
  }
  function bank({ a, b, dark, light, grad, rect, poly, ellipse }) {
    const gold = grad(53, 0, 320, 0, a, b, light, b, a);
    rect(80, 98, 230, 119, grad(80, 96, 105, 220, dark, a, dark));
    for (let x = 90; x <= 300; x += 42) {
      rect(x - 12, 107, 24, 104, grad(x - 12, 0, x + 12, 0, b, light, b, a));
      for (let i = -8; i < 12; i += 5) rect(x + i, 114, 1.4, 86, a + '88');
      for (let y of [104, 201]) {
        rect(x - 15, y, 30, 9, grad(x - 15, 0, x + 15, 0, b, light, a));
        rect(x - 18, y + 3, 36, 4, b);
      }
    }
    for (let i = 0; i < 3; i++)
      rect(
        66 - i * 9,
        210 + i * 9,
        258 + i * 18,
        10,
        grad(0, 210 + i * 9, 0, 220 + i * 9, light, b, a),
      );
    rect(64, 91, 262, 17, gold);
    poly(
      [
        [48, 92],
        [195, 24],
        [342, 92],
      ],
      gold,
      light,
    );
    poly(
      [
        [78, 85],
        [195, 34],
        [312, 85],
      ],
      grad(119, 30, 170, 85, dark, a),
      light,
    );
    ellipse(195, 65, 16, 16, b, light, 2);
    ellipse(195, 65, 11, 11, a, light);
  }
  function chip({ a, b, light, dark, within, poly, grad, line, disc, glow }) {
    glow(195, 135, 136, a);
    within(195, 130, 0, 1, () => {
      for (let sign of [-1, 1])
        for (let v of [-1, 1])
          for (let i = -4; i <= 4; i++) {
            const x = sign * (62 + 9 * i),
              y = v * (35 - 5 * i);
            const t = [x + sign * (42 + i * i * 2), y + v * (23 + i * i)];
            line([[x, y], t, [t[0] + sign * 52, t[1]]], i % 3 ? a : b, 1.5);
            disc(...t, 2.2, light);
          }
      const block = (r, y, col, stroke) =>
        poly(
          [
            [0, y - r * 0.56],
            [r, y],
            [0, y + r * 0.56],
            [-r, y],
          ],
          col,
          stroke,
        );
      for (let y = 26; y >= -3; y--) block(124, y, y % 7 === 0 ? b : dark);
      block(124, -4, grad(-97, 0, 95, 0, a, dark, a), light);
      for (let i = -10; i <= 10; i++) {
        for (let s of [-1, 1])
          for (let j of [-1, 1]) {
            const x = s * (57 + i * 4),
              y = j * (32 - i * 2.24) - 8;
            line(
              [
                [x, y],
                [x + s * 9, y + j * 5],
              ],
              b,
              1.8,
            );
          }
      }
      for (let y = -8; y >= -19; y--) block(82, y, y === -11 ? light : a);
      block(82, -20, grad(-65, 0, 78, -36, dark, a, b), light);
      for (let i = 1; i <= 4; i++) block(i * 14, -20, i === 1 ? light : null, b);
      glow(0, -24, 34, b + '77');
    });
  }
  function city({ rand, rect, poly, line, a, b, dark, grad, glow }) {
    glow(203, 145, 117, a + 'cc');
    for (let j = 0; j < 3; j++) {
      for (let x = -15; x < 390; ) {
        const w = 12 + rand() * 27;
        const y =
          249 - (135 + rand() * 180) * (1 - Math.abs(x - 175) / 331) * (0.96 - j * 0.19) * 0.73;
        rect(x, y, w, 270 - y, grad(x, y, x, 270, mix(a, dark, j * 0.25), dark));
        poly(
          [
            [x, y],
            [x + 8, y - 5],
            [x + w + 8, y - 5],
            [x + w, y],
          ],
          b + '9f',
        );
        poly(
          [
            [x + w, y],
            [x + w + 8, y - 5],
            [x + w + 8, 270],
            [x + w, 270],
          ],
          dark,
        );
        line(
          [
            [x, y],
            [x + w, y],
            [x + w, 267],
          ],
          b + 'aa',
          1,
        );
        if (j === 0)
          line(
            [
              [x + w / 2, y],
              [x + w / 2, y - 27],
            ],
            b,
          );
        for (let i = 4; i < w - 2; i += 5)
          for (let v = y + 6; v < 260; v += 7)
            if (rand() > 0.44) rect(x + i, v, 2, 3, rand() > 0.67 ? b : b + '50');
        x += w + rand() * 9;
      }
    }
    rect(0, 216, 390, 54, grad(0, 216, 0, 270, dark + '00', dark));
  }
  function divider({ a, b, light, within, line, poly, grad, spark }) {
    within(195, 135, 0, 1, () => {
      for (const sign of [1, -1]) {
        line(
          [
            [sign * 25, 0],
            [sign * 181, 0],
          ],
          grad(sign * 25, 0, sign * 181, 0, b, a, a + '00'),
          2.6,
        );
        for (let i = 0; i < 3; i++) {
          const x = sign * (21 + 11 * i);
          poly(
            [
              [x - 5, 0],
              [x, -5 + i],
              [x + 5, 0],
              [x, 5 - i],
            ],
            b,
          );
        }
        line(
          [
            [sign * 10, -11],
            [sign * 58, -3],
            [sign * 138, -2],
          ],
          a,
          1,
        );
        line(
          [
            [sign * 10, 11],
            [sign * 58, 3],
            [sign * 138, 2],
          ],
          a,
          1,
        );
      }
      poly(
        [
          [-18, 0],
          [0, -18],
          [18, 0],
          [0, 18],
        ],
        a,
        b,
      );
      spark(0, 0, 12, light);
    });
  }
  function material({ c, n, rand, a, b, dark, light, poly, grad, rect }) {
    const type = n.preset;
    if (type === 'ice') {
      rect(0, 0, 390, 270, grad(0, 0, 390, 270, a, b));
      let prev;
      for (let y = -64; y < 390; y += 54) {
        let next = [];
        for (let x = -70; x < 525; x += 60) {
          const k = next.length;
          next.push([x + rand() * 43, y + rand() * 41]);
          if (!prev || !k) continue;
          for (const tri of [
            [prev[k - 1], prev[k], next[k - 1]],
            [next[k - 1], next[k], prev[k]],
          ]) {
            poly(
              tri,
              grad(...tri[0], ...tri[2], mix(dark, b, rand()), mix(a, light, rand())),
              light + '77',
            );
          }
        }
        prev = next;
      }
      return;
    }
    // Quantized palette keeps rendering at thumbnail and poster sizes inexpensive.
    const palette =
      type === 'holo'
        ? [a, light, b, '#fff4c9', '#91F6F3', light, a, b, light, '#acd8ff', a]
        : [dark, a, mix(a, b, 0.46), b, light];
    const colors = Array.from({ length: 512 }, (_, i) => {
      const f = (i / 512) * (palette.length - 1),
        j = Math.floor(f);
      return mix(palette[j], palette[j + 1], f - j)
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16));
    });
    const img = c.createImageData(c.canvas.width, c.canvas.height),
      sin = Math.sin,
      cos = Math.cos;
    for (let j = 0, p = 0; j < img.height; j++)
      for (let i = 0; i < img.width; i++, p += 4) {
        const x = i / img.width,
          y = j / img.height,
          t = sin(x * 4 + y * 2),
          v = 6 * x + 9 * y + 4 * t + 2 * cos(5 * y - 4 * x);
        let shade;
        if (type === 'holo')
          shade =
            0.5 +
            0.23 * sin(v * 0.6) +
            0.16 * cos(x * 8 - y * 4) +
            0.08 * sin(v * 1.37 + sin(x * 4));
        else if (type === 'gold')
          shade =
            0.54 +
            0.23 * sin(v * 1.5) +
            0.12 * cos(v * 2.4) +
            0.08 * sin(v * 3.3) +
            0.24 * (rand() - 0.5);
        else
          shade =
            0.36 +
            0.25 * sin(v * 1.6) +
            0.16 * cos(v * 2.58) +
            0.17 * sin(v * 0.76) +
            0.11 * sin(v * 4.2);
        const rgb = colors[Math.min(511, Math.max(0, Math.round((shade + 0.018 * rand()) * 511)))];
        img.data[p] = rgb[0];
        img.data[p + 1] = rgb[1];
        img.data[p + 2] = rgb[2];
        img.data[p + 3] = 255;
      }
    c.putImageData(img, 0, 0);
  }
  const painters = {
    ...weeklyArt,
    ...TreasureArt,
    ...TypeArt,
    ...FundArt,
    'crystal-horse': horse,
    coins,
    energy,
    ribbon,
    lantern,
    globe,
    holo: material,
    growth,
    envelope,
    chip,
    silk: material,
    fireworks,
    bank,
    ice: material,
    city,
    divider,
    gold: material,
    orbit,
  };
  return {
    has: (key) => typeof key === 'string' && Object.hasOwn(painters, key),
    draw(c, n, rand) {
      painters[n.preset](kit(c, n, rand));
    },
  };
})();
