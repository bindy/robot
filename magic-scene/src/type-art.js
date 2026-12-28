// Original, seeded backdrops. None of these layers contain text.
const TypeArt = (() => {
  function flecks({ c, disc, rand }, amount, tone) {
    for (let i = 0; i < amount; i++) {
      c.globalAlpha = 0.1 + rand() * 0.67;
      disc(390 * rand(), 270 * rand(), rand() ** 3 * 0.72 + 0.13, tone);
    }
    c.globalAlpha = 1;
  }
  function garnet(k) {
    const { c, rect, grad, radial, line, fill, spark, glow, rand, disc } = k;
    rect(0, 0, 390, 270, radial(203, 128, 250, '#CC2E1A', '#A4120B', '#69060C', '#34030C'));
    glow(204, 36, 168, '#FF541B31');
    // Draw the engraved linework and folded fabric as independent contours.
    function folds(mirror) {
      c.save();
      if (mirror) {
        c.translate(390, 270);
        c.rotate(Math.PI);
      }
      for (let band = 0; band < 3; band++) {
        const start = 93 - band * 22,
          end = -35 + band * 21;
        const p = new Path2D();
        p.moveTo(-8, start);
        p.bezierCurveTo(90 + band * 50, 16 + band * 23, 105, -59 + band * 12, 320, end);
        p.lineTo(430, -60);
        p.lineTo(-8, -64);
        p.closePath();
        fill(p, grad(0, start, 0, -20, '#A31713', '#D6260C', '#570008', '#A70C07'));
        for (let i = 0; i < 24; i++) {
          const f = i / 24;
          const path = new Path2D();
          path.moveTo(-8, start - 18 * f);
          path.bezierCurveTo(
            90 + band * 50,
            16 + band * 23 + f * 8,
            105,
            -59 + band * 12,
            320,
            end - 22 * f,
          );
          fill(
            path,
            null,
            i === 0
              ? grad(0, 0, 198, 0, '#AE5213', '#FFE491', '#D87D23', '#F7AC2344')
              : i % 6
                ? '#FFB45023'
                : '#FFD87E50',
            i === 0 ? 0.67 : 0.23,
          );
        }
      }
      c.restore();
    }
    folds(false);
    folds(true);
    for (let j = 0; j < 2; j++) {
      c.save();
      if (j) {
        c.translate(390, 270);
        c.rotate(Math.PI);
      }
      for (let i = 0; i < 44; i++) {
        const f = i / 44;
        const path = new Path2D();
        path.moveTo(-5, 204 + 61 * f);
        path.bezierCurveTo(64, 185 + 25 * f, 93 + 87 * f, 298, 330, 268 - f * 21);
        fill(
          path,
          null,
          grad(0, 0, 303, 0, '#FFD4757D', '#FF7C2524', '#FFCD7466', '#C06A0800'),
          i % 11 === 0 ? 0.85 : 0.23,
        );
      }
      spark(34, 210, 3, '#FFF0A7');
      spark(95, 29, 2.4, '#FFE4A1');
      c.restore();
    }
    flecks(k, 550, '#FFDA87');
    for (let i = 0; i < 55; i++) {
      const x = 390 * rand(),
        y = 270 * rand();
      if (y < 86 || y > 192) {
        glow(x, y, rand() * 5, '#FFA62766');
        disc(x, y, 0.35 + rand() * 0.7, '#FFDC7D');
      }
    }
  }
  function crest({ c, grad, line, spark, poly, ellipse, a, b }) {
    const ink = grad(116, 0, 274, 0, a + '00', a, b, a, a + '00');
    for (const y of [52, 218]) {
      line(
        [
          [112, y],
          [179, y],
        ],
        ink,
        0.56,
      );
      line(
        [
          [211, y],
          [278, y],
        ],
        ink,
        0.56,
      );
      for (const x of [179, 211])
        poly(
          [
            [x - 2, y],
            [x, y - 1.45],
            [x + 2, y],
            [x, y + 1.45],
          ],
          b,
        );
      for (const side of [-1, 1]) {
        const x = 195 + side * 8.5;
        poly(
          [
            [x - 4, y],
            [x, y - 2.6],
            [x + 4, y],
            [x, y + 2.6],
          ],
          null,
          a,
        );
      }
      spark(195, y, y === 52 ? 7 : 5, b);
    }
    spark(47, 108, 5, b);
    spark(340, 163, 4.7, b);
  }
  function midnight(k) {
    const { c, rect, line, grad, radial, ellipse, spark, glow } = k;
    rect(0, 0, 390, 270, radial(207, 138, 258, '#165CC8', '#05298D', '#020932', '#020320'));
    for (let i = 0; i < 62; i++) {
      const f = i / 62;
      ellipse(
        205,
        136,
        239 + 21 * f,
        82 + 40 * f,
        null,
        i % 18 === 0 ? '#A3EEFFCC' : '#73B5FF42',
        i % 18 === 0 ? 0.8 : 0.25,
        -0.25 + 0.24 * f,
      );
    }
    flecks(k, 390, '#BCECFF');
    glow(66, 81, 68, '#1DBAFF99');
    glow(334, 191, 89, '#00BEFF7A');
    spark(66, 81, 9, '#DDFEFF');
    spark(333, 192, 6, '#E0FCFF');
  }
  function neonGrid(k) {
    const { rect, line, grad, radial, glow, ellipse, spark } = k;
    rect(0, 0, 390, 270, radial(203, 140, 224, '#65198D', '#270752', '#0F062B', '#050521'));
    glow(197, 178, 128, '#BD2AF16A');
    for (let i = 0; i < 20; i++) {
      const y = 183 + 87 * (i / 19) ** 2;
      line(
        [
          [0, y],
          [390, y],
        ],
        '#FA6EFF65',
        0.4,
      );
      line(
        [
          [170 + i * 2.6, 183],
          [(i - 9.5) * 54 + 195, 270],
        ],
        '#8451FFAA',
        0.47,
      );
    }
    for (let j = 0; j < 4; j++)
      ellipse(
        195,
        122,
        150 + j * 6,
        66 + j * 4,
        null,
        grad(90, 0, 300, 0, '#3BDEFF', '#D226FF33', '#FF329F'),
        j === 1 ? 1.3 : 0.28,
        -0.25,
      );
    rect(0, 180, 390, 11, grad(0, 180, 0, 191, '#F513E000', '#FF7DF468', '#F513E000'));
    flecks(k, 230, '#74E4FF');
    spark(66, 106, 7, '#FEAAFF');
    spark(300, 44, 4, '#6DFFFF');
  }
  function paperHills(k) {
    const { c, rect, grad, fill, disc, rand } = k;
    rect(0, 0, 390, 270, grad(74, 0, 273, 271, '#E8E6CE', '#FFF3D6', '#E1E7C6'));
    disc(298, 62, 29, '#EF6844');
    for (let r = 0; r < 6; r++) {
      const hill = new Path2D();
      hill.moveTo(0, 270);
      for (let x = 0; x <= 390; x += 1.5) {
        const y =
          210 +
          13 * r +
          13 * Math.sin(x / 36 + r) +
          14 * Math.sin(x / 61 - r * 2) -
          Math.pow(Math.abs(x - 195) / 195, 3) * 121 +
          3 * rand() +
          3 * Math.sin(x * 0.4 + r);
        hill.lineTo(x, y);
      }
      hill.lineTo(390, 270);
      hill.closePath();
      fill(
        hill,
        grad(
          0,
          80,
          0,
          286,
          ['#B2CFB3', '#76B497', '#3C8972', '#137560', '#0E584B', '#052F2A'][r],
          '#1D625343',
        ),
      );
    }
    flecks(k, 1900, '#835F3B55');
    for (let i = 0; i < 6; i++) {
      const x = 72 + i * 10,
        y = 57 + Math.sin(i) * 4 - i * 2;
      const p = new Path2D();
      p.moveTo(x - 4, y);
      p.quadraticCurveTo(x, y - 1, x + 1, y + 2);
      p.quadraticCurveTo(x + 3, y - 2, x + 6, y - 2);
      fill(p, null, '#15382B', 0.68);
    }
  }
  function popPrint({ c, rect, poly, disc, spark }) {
    rect(0, 0, 390, 270, '#2043DA');
    for (let i = 0; i < 33; i++) {
      const t = (i / 33) * Math.PI * 2;
      poly(
        [
          [195, 135],
          [195 + 330 * Math.cos(t), 135 + 330 * Math.sin(t)],
          [195 + 330 * Math.cos(t + 0.09), 135 + 330 * Math.sin(t + 0.09)],
        ],
        '#1831B8',
      );
    }
    for (let y = 0; y < 270; y += 6)
      for (let x = 0; x < 390; x += 6) {
        const r = Math.max(0, Math.abs(x - 195) + Math.abs(y - 135) - 195) * 0.016;
        if (r) disc(x + (y % 12 ? 3 : 0), y, r, '#102195');
      }
    for (const [x, y, r] of [
      [54, 63, 14],
      [315, 61, 10],
      [349, 192, 13],
      [101, 228, 7],
    ])
      spark(x, y, r, '#FFFA82');
  }
  return { garnet, crestType: crest, midnight, neonGrid, paperHills, popPrint };
})();
