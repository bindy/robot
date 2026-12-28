// Original vector artwork for the treasure scene. All drawings use the existing Canvas kit.
const TreasureArt = (() => {
  const tau = 2 * Math.PI;
  function star(x, y, r) {
    const path = new Path2D();
    for (let i = 0; i < 10; i++) {
      const angle = (i * tau) / 10 - Math.PI / 2,
        dist = i % 2 ? r * 0.51 : r;
      path.lineTo(x + dist * Math.cos(angle), y + dist * Math.sin(angle));
    }
    path.closePath();
    return path;
  }
  function sparkCoin({ c, a, b, ellipse, grad, radial, fill, line, within, spark, glow }) {
    c.save();
    const { a: sx, d: sy } = c.getTransform(),
      factor = Math.min((sx * 390) / 270, sy);
    c.translate(195, 135);
    c.scale(factor / sx, factor / sy);
    c.translate(-135, -135);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    glow(135, 142, 134, a + '6C');
    within(135, 128, -0.16, 1, () => {
      const disc = (y, r, color, stroke, width) => ellipse(0, y, r, r, color, stroke, width);
      c.shadowColor = '#16022B';
      c.shadowOffsetY = 11;
      c.shadowBlur = 15;
      disc(14, 103, '#833005');
      c.shadowColor = 'transparent';
      const rim = grad(-102, 0, 102, 0, '#8A2D06', a, b, a, '#BD4E08', a, b, a, '#873407');
      for (let y = 12; y >= 0; y -= 2) disc(y, 103, rim);
      for (let i = 0; i <= 38; i++) {
        const t = (i * Math.PI) / 38;
        line(
          [
            [102 * Math.cos(t), 102 * Math.sin(t)],
            [102 * Math.cos(t), 102 * Math.sin(t) + 11],
          ],
          '#86350888',
          2,
        );
      }
      disc(0, 102, grad(0, -103, 22, 99, b, '#FFFFFF', a, '#C45909', b), b, 2.8);
      disc(0, 94, grad(0, -91, 25, 98, '#FFF6AD', a, '#F59513', b), a, 2);
      disc(0, 81, radial(24, 43, 122, b, a, '#EA760F', '#973106'), '#C15108', 5);
      disc(0, 77, null, '#FFE99A', 2);
      for (let i = 0; i < 36; i++) {
        const t = (i * tau) / 36;
        ellipse(89 * Math.cos(t), 89 * Math.sin(t), 2.4, 2.4, '#FFF9AB');
      }
      fill(star(0, 6, 61), '#B9460B', '#BF5006', 10);
      fill(star(0, 0, 61), grad(0, -60, 0, 60, '#FFFFFF', b, '#FFDC57', a), b, 8);
      for (let i = 0; i < 5; i++) {
        const t = -Math.PI / 2 + (i * tau) / 5;
        const p = new Path2D();
        p.moveTo(0, 0);
        p.lineTo(61 * Math.cos(t), 61 * Math.sin(t));
        p.lineTo(31 * Math.cos(t + 0.628), 31 * Math.sin(t + 0.628));
        p.closePath();
        fill(p, i < 2 ? '#ffc22d99' : '#cc5d004d');
      }
      spark(63, -69, 26, '#FFFFFF');
      spark(-70, 51, 11, b);
    });
    c.restore();
  }
  function chest(kit, open) {
    const { c, a, b, fill, poly, grad, radial, ellipse, within, glow, spark, line, rand, bez } =
      kit;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const path = (d, ...args) => fill(new Path2D(d), ...args);
    const round = (x, y, w, h, r, ...args) => {
      const p = new Path2D();
      p.roundRect(x, y, w, h, r);
      fill(p, ...args);
    };
    const gold = (x, y, u, v) =>
      grad(x, y, u, v, '#FFFCBD', b, '#FF9C23', '#FFDE75', '#DC6715', '#FFB638');
    const edge = '#68213B',
      deep = '#351743',
      cream = '#FFF8B3';
    const side = (fn) => {
      for (const flip of [1, -1]) {
        c.save();
        if (flip < 0) {
          c.translate(390, 0);
          c.scale(-1, 1);
        }
        fn();
        c.restore();
      }
    };
    const bolt = (x, y, r = 5) => {
      ellipse(x, y + 1, r, r, '#B8500D', edge, 0.9);
      ellipse(
        x,
        y - 1,
        r - 1,
        r - 1,
        radial(x - 1.5, y - 3, r * 1.4, '#FFFFFF', '#FFED89', '#FB981D'),
      );
    };
    glow(193, 148, 158, open ? '#FFD348DF' : '#865CFF77');
    ellipse(195, 246, 150, 15, '#210E5988');
    side(() => {
      round(59, 227, 39, 25, 7, gold(58, 222, 91, 251), deep, 4);
      round(67, 233, 23, 12, 3, grad(63, 233, 64, 247, '#FFDC77', '#D35403'));
    });
    if (!open) {
      // Arched lid with three lacquered panels.
      path(
        'M43 148L48 86Q53 45 87 42H303Q337 45 342 86L347 148Z',
        gold(183, 36, 192, 156),
        edge,
        6,
      );
      path(
        'M55 133L60 86Q63 56 91 54H299Q327 56 330 86L335 133Z',
        grad(191, 54, 191, 138, '#A4EAFF', a, '#234ADC', '#22116F'),
        edge,
        3,
      );
      path('M57 109L60 86Q63 56 91 54H299Q327 56 330 86Q236 57 57 109Z', '#FFFFFF2F');
      bez('M61 85Q64 58 93 57H293Q317 57 324 71', '#D9FFFF', 3);
      side(() => {
        path(
          'M40 140L47 78Q53 41 86 41L110 41Q84 53 82 81L78 141Z',
          gold(41, 126, 94, 39),
          edge,
          3.5,
        );
        bez('M46 128L52 78Q56 48 86 46', cream, 3);
        path(
          'M97 141L101 77Q104 53 119 42L143 42Q132 55 130 80L127 141Z',
          gold(99, 77, 132, 83),
          edge,
          3,
        );
        bez('M104 128L107 77Q109 55 123 45', cream, 2);
        for (const [x, y] of [
          [68, 68],
          [58, 115],
          [118, 71],
          [112, 113],
        ])
          bolt(x, y, 4.8);
      });
      path('M156 55L161 43H229L234 55Z', gold(178, 42, 178, 55), edge, 2);
      bez('M141 96Q195 55 249 96', b, 2);
      spark(195, 81, 14, cream);
    } else {
      glow(195, 92, 134, '#FFDD79EE');
      path(
        'M66 135L42 58Q32 16 65 15H325Q358 16 348 58L324 135Z',
        gold(161, 16, 176, 134),
        edge,
        5,
      );
      path(
        'M77 126L55 50Q49 28 70 28H320Q341 28 335 50L313 126Z',
        grad(195, 28, 195, 120, '#2A1259', a, '#431666'),
        edge,
        4,
      );
      path(
        'M96 116L78 58Q74 46 86 46H304Q316 46 312 58L294 116Z',
        grad(195, 46, 195, 116, '#5129BD', '#7A499D', '#FFB736'),
        b,
        2,
      );
      for (let i = 0; i < 13; i++) {
        const x = 38 + rand() * 310,
          w = rand() * 25;
        poly(
          [
            [185, 147],
            [x, 0],
            [x + w, 0],
            [214, 147],
          ],
          grad(195, 0, 195, 145, '#FFFFD000', '#FFFACCC8'),
        );
      }
      glow(195, 110, 121, '#FFE690');
      for (let i = 0; i < 32; i++) {
        const x = 65 + rand() * 260,
          y = 121 - Math.sin(((x - 65) * Math.PI) / 260) * rand() * 42;
        ellipse(x, y, 18, 12, gold(x, y - 11, x, y + 12), '#BD5D04', 2, rand());
      }
      for (const x of [126, 195, 264]) {
        const y = x === 195 ? 53 : 81,
          r = x === 195 ? 37 : 20;
        glow(x, y, r * 1.6, '#FFE24D');
        fill(star(x, y, r), gold(x, y - r, x, y + r), cream, 3);
        spark(x - 6, y - 8, 10, '#FFFFFF');
      }
      spark(70, 38, 14, cream);
      spark(306, 50, 11, cream);
    }
    // Front, metal frame and faceted central lock.
    path('M45 138H345L335 226Q333 243 316 243H74Q57 243 55 226Z', gold(49, 111, 51, 248), deep, 5);
    round(
      67,
      152,
      256,
      75,
      7,
      grad(190, 147, 190, 232, '#180D65', '#3033C0', a, '#27178F'),
      edge,
      3,
    );
    round(102, 167, 186, 48, 7, null, '#89E8FF99', 1.8);
    side(() => {
      path('M47 142H78L85 219H99V236H67Q59 236 59 223Z', gold(44, 196, 86, 190), edge, 3);
      path('M99 146H128L130 229H103Z', gold(99, 180, 131, 179), edge, 3);
      for (const [x, y] of [
        [66, 166],
        [73, 221],
        [114, 168],
        [116, 213],
      ])
        bolt(x, y);
      poly(
        [
          [132, 178],
          [140, 185],
          [158, 194],
          [141, 200],
          [135, 207],
        ],
        gold(132, 179, 148, 201),
        '#722419',
      );
      spark(146, 186, 7, cream);
    });
    round(39, 126, 312, 29, 7, gold(192, 125, 192, 156), edge, 4);
    round(43, 129, 304, 4, 2, cream);
    round(54, 222, 282, 16, 6, gold(196, 222, 196, 240), edge, 2);
    for (const x of [55, 89, 301, 335]) bolt(x, 140, 4);
    path(
      'M149 124L164 107H226L241 124L235 179L195 207L155 179Z',
      gold(164, 103, 218, 199),
      edge,
      5,
    );
    path(
      'M159 128L170 115H220L231 128L226 175L195 195L164 175Z',
      grad(181, 125, 193, 197, '#AC4101', '#FFB822', b),
      '#FFF094',
      2,
    );
    const shape = [
      [195, 118],
      [219, 134],
      [215, 163],
      [195, 181],
      [175, 163],
      [171, 134],
    ];
    poly(shape, '#50E9FF', deep);
    const blue = open
      ? ['#FFF4AC', '#FFFFFF', '#FDD62F', '#FF7508', '#F38810', '#FFFEEE']
      : ['#C8FFFF', '#65F8FF', '#1284E3', '#122B9F', '#304EDC', '#71FCFF'];
    for (let i = 0; i < 6; i++) poly([shape[i], shape[(i + 1) % 6], [195, 148]], blue[i]);
    fill(star(195, 148, 15), '#FFFAE0', '#FFFFFF', 1);
    glow(195, 144, 38, '#9FFFFF55');
    spark(178, 130, 11, '#FFFFFF');
    spark(333, 145, 14, '#FFFCD6');
    spark(67, 222, 9, cream);
    if (!open) spark(88, 49, 16, '#FFFFFF');
  }
  function sky({ c, rand, rect, grad, radial, glow, ellipse, spark, poly, bez, line, disc }) {
    c.save();
    c.scale(1, 270 / 700);
    rect(
      0,
      0,
      390,
      700,
      grad(0, 0, 0, 700, '#090D37', '#191E73', '#453298', '#25206E', '#0F133F', '#090D2B'),
    );
    glow(190, 321, 241, '#537AFFAE');
    glow(129, 146, 175, '#684DE96B');
    for (let i = 0; i < 180; i++) {
      const x = rand() * 390,
        y = rand() * 690,
        r = 0.18 + 1.3 * rand() ** 5;
      disc(x, y, r, i % 3 ? '#FFF5DBB0' : '#A9EFFFBA');
    }
    for (const [x, y, r] of [
      [40, 86, 5],
      [333, 88, 6],
      [275, 30, 3],
      [58, 183, 4],
      [349, 227, 4],
      [28, 370, 6],
      [364, 349, 6],
      [53, 479, 4],
      [333, 480, 3],
      [28, 635, 4],
      [354, 652, 5],
    ])
      spark(x, y, r, '#FFEDA0');
    for (const flip of [1, -1]) {
      c.save();
      if (flip < 0) {
        c.translate(390, 0);
        c.scale(-1, 1);
      }
      const stroke = grad(0, 0, 147, 5, '#A6BAFF00', '#FFA941', '#FFFCC2');
      line(
        [
          [61, 42],
          [144, 42],
        ],
        stroke,
        0.8,
      );
      spark(141, 42, 3, '#FFE69B');
      for (let i = 0; i < 9; i++) {
        bez(
          'M-25 ' + (236 + i * 4) + 'Q58 ' + (362 + i * 5) + ' 231 356',
          grad(0, 255, 179, 369, '#72CDFF77', '#A693FF11'),
          i === 1 ? 1 : 0.5,
        );
      }
      c.restore();
    }
    for (const r of [122, 134, 152]) ellipse(195, 307, r, r, null, '#A8E1FF4A', 0.8);
    for (let i = 0; i < 72; i++) {
      const t = (tau * i) / 72,
        r = 146;
      const x = 195 + r * Math.cos(t),
        y = 307 + r * Math.sin(t);
      if (i % 9 === 0) spark(x, y, 6, '#FFE69F');
      else disc(x, y, i % 3 === 0 ? 1.8 : 0.7, i % 3 === 0 ? '#FFDF70' : '#96D9FF');
    }
    for (let i = 0; i < 28; i++) {
      const t = (tau * i) / 28;
      poly(
        [
          [195, 320],
          [195 + 180 * Math.cos(t), 320 + 180 * Math.sin(t)],
          [195 + 180 * Math.cos(t + 0.13), 320 + 180 * Math.sin(t + 0.13)],
        ],
        radial(195, 320, 180, '#C5EEFF99', '#AAABFF33', '#FFCDFF00'),
      );
    }
    for (let i = 0; i < 4; i++) {
      const pts = [[0, 483]];
      for (let x = -10; x <= 410; x += 13)
        pts.push([x, 375 + 24 * i + rand() * 26 - 70 * ((x - 195) / 195) ** 2]);
      poly(
        [...pts, [408, 500]],
        grad(0, 300 + i * 28, 0, 493, ['#7350BE', '#3F37A1', '#26267B', '#181D5D'][i], '#15184500'),
      );
    }
    glow(195, 350, 170, '#50BBFFD9');
    ellipse(195, 411, 147, 39, radial(195, 401, 150, '#3B8AFF90', '#9063FF22', '#5B43FF00'));
    for (let i = 0; i < 9; i++)
      ellipse(
        195,
        415 - i,
        135,
        26,
        grad(56, 400, 331, 400, '#211363', '#5569F0', '#79EDFF', '#3344C1', '#211363'),
      );
    ellipse(
      195,
      405,
      135,
      26,
      grad(194, 377, 194, 438, '#3943CC', '#403091', '#A27BF4'),
      '#9FFAFF',
      1.7,
    );
    ellipse(195, 405, 121, 21, '#5433AA', '#D7DDFF', 1);
    ellipse(195, 403, 102, 16, '#211460AA');
    spark(108, 425, 7, '#FFFFFF');
    spark(310, 416, 5, '#FFFFFF');
    const horizon = grad(35, 0, 355, 0, '#B3AEFF00', '#AAB8FF8A', '#AAB8FF00');
    for (const y of [493, 611])
      line(
        [
          [35, y],
          [355, y],
        ],
        horizon,
        0.8,
      );
    glow(195, 546, 110, '#3158C95A');
    for (const x of [90, 195, 300]) {
      ellipse(x, 553, 43, 43, '#272565', '#716CCC', 1.3);
      ellipse(x, 553, 39, 39, radial(x, 559, 45, '#29287A', '#16134C'), '#969BF152');
      c.setLineDash([1, 4]);
      ellipse(x, 553, 35, 35, null, '#85A2FFAA');
      c.setLineDash([]);
      fillSlot(x);
    }
    function fillSlot(x) {
      c.strokeStyle = '#9A9BEF';
      c.lineWidth = 3;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      line(
        [
          [x - 10, 554],
          [x - 3, 561],
          [x + 12, 546],
        ],
        '#8FAAFF',
        3,
      );
    }
    c.restore();
  }
  return {
    starCoin: sparkCoin,
    starChest: (k) => chest(k, false),
    openChest: (k) => chest(k, true),
    treasureSky: sky,
  };
})();
