// Fixed visual styles shared by the preview, H5 export and the editor.
const finishes = {
  shaderSky: { maskImage: 'linear-gradient(black 15%,#000D 45%,#0003 80%,transparent 99%)' },
  treasureTitle: {
    backgroundImage: 'linear-gradient(#FFFFFC 13%,#FFEBA1 41%,#FFBA4F 64%,#FFECA5 82%)',
    backgroundClip: 'text',
    webkitTextFillColor: 'transparent',
    webkitTextStroke: '1px #FFF1B9',
    filter:
      'drop-shadow(0 2px 0 #BA520A) drop-shadow(0 3px 0 #702777) drop-shadow(0 5px 9px #1B0848)',
  },
  treasurePill: {
    backgroundImage: 'linear-gradient(110deg,#46469980,#1D154E80)',
    boxShadow: 'inset 0 0 0 1px #C9CAFF54,inset 0 1px 8px #7586EF33',
  },
  treasureButton: {
    backgroundImage: 'linear-gradient(#FFF3B1,#FFD864 70%,#FFBE51)',
    boxShadow: 'inset 0 1px 2px #FFFFFF,0 3px 0 #B3601F,0 5px 22px #FFBC4938',
  },
  sky: {
    backgroundImage:
      'radial-gradient(ellipse 63% 68% at 63% 43%,#1e65e8 0%,#103699 47%,transparent 96%),linear-gradient(#01072e,#0d2175 62%,#030937)',
  },
  glass: {
    backgroundImage: 'linear-gradient(157deg,#152c85 0%,#0a1959 38%,#0b1850 67%,#19275e)',
    boxShadow: 'inset 0 0 0 1px #8aaff43d,inset 2px 4px 12px #728bfb10, 0 3px 12px #01021440',
  },
  brief: {
    backgroundImage: 'linear-gradient(165deg,#193884,#0c1e60 56%,#0c1858)',
    boxShadow: 'inset 0 0 0 1px #527bd279,inset 0 0 21px #537bf122',
  },
  headline: {
    fontStyle: 'italic',
    letterSpacing: '1px',
    fontWeight: '900',
    backgroundImage: 'linear-gradient(#fff 18%,#e6fbff 40%,#96dfff 61%,white 85%)',
    backgroundClip: 'text',
    webkitTextFillColor: 'transparent',
    webkitTextStroke: '0.75px #c4edff',
    filter: 'drop-shadow(0 3px 1px #031745) drop-shadow(0 0 4px #4c8eff66)',
  },
  lead: {
    backgroundImage:
      'linear-gradient(90deg,transparent 4%,#2060ba99 27%,#0650b1a6 68%,transparent 96%)',
    textShadow: '0 0 5px #bfe5ffaa',
    boxShadow: '0 -1px 0 #8edcff20,0 1px 0 #72abff29',
  },
  sectionTitle: {
    fontStyle: 'italic',
    textShadow: '0 1px 3px #14204b,0 0 7px #6fbfffaa',
    webkitTextStroke: '0.45px #c7edff',
  },
  highlight: { textShadow: '0 0 6px #ffc5586b' },
  strategy: { boxShadow: 'inset 0 -1px #8ca1e336' },
  market: { backgroundImage: 'linear-gradient(155deg,#f7fbff,#c2e0ff 53%,#93c8ff)' },
  bonds: { backgroundImage: 'linear-gradient(150deg,#edfcff,#bcd8ff 37%,#fee3b5 90%)' },
  hot: { backgroundImage: 'linear-gradient(152deg,#fffdfa,#ffc5c0 62%,#ff8c95)' },
  convert: { backgroundImage: 'linear-gradient(145deg,#570d28,#ad142d 52%,#df4024)' },
  stock: { backgroundImage: 'linear-gradient(150deg,#fffbf0,#ffdc9f 55%,#ffb355)' },
  cardTitle: { fontStyle: 'italic', webkitTextStroke: '.35px currentColor' },
  contact: {
    backgroundImage: 'linear-gradient(125deg,#3077fa,#649eff 48%,#1556ec)',
    boxShadow: 'inset 0 1px 1px #b2f7ff,inset 0 0 0 1px #87caff66',
    textShadow: '0 1px 3px #08316a75',
  },
  more: {
    backgroundImage: 'linear-gradient(160deg,#1b3b91,#0c1d64 75%)',
    boxShadow: 'inset 0 1px 1px #6899ff,inset 0 0 0 1px #629fff55',
  },
};
for (const key of ['market', 'bonds', 'hot', 'convert', 'stock'])
  finishes[key].boxShadow = 'inset 0 0 0 1.5px #ffffff99,0 3px 8px #03072566';

let horseBitmap;
function drawChromeHorse(c) {
  if (!horseBitmap) {
    horseBitmap = new Image();
    horseBitmap.src = chromeHorseData;
  }
  const draw = () => c.drawImage(horseBitmap, 0, 0, 390, 270);
  if (horseBitmap.naturalWidth) draw();
  else horseBitmap.addEventListener('load', draw, { once: true });
}
async function waitForArt(root = document) {
  await Composer.ready(root);
  if (horseBitmap) await horseBitmap.decode();
  await document.fonts.ready;
}
const weeklyArt = (() => {
  function star({ c, glow, white, within, fill }, x, y, r = 8) {
    glow(x, y, r * 1.85, '#7dcaff88');
    glow(x, y, r, '#ffffffd8');
    within(x, y, 0, r / 8, () =>
      fill(new Path2D('M-11 0Q0 -1 0 -8Q1 -1 11 0Q1 1 0 8Q-1 1 -11 0'), white),
    );
  }
  function streams(k, sign) {
    const { c, rand, grad, line, disc, a, b } = k;
    c.globalCompositeOperation = 'lighter';
    const gold = sign === 'gold';
    const point = (f, d) => {
      const y = gold
        ? 286 - 146 * f + 39 * Math.sin(f * 3.16) + d * (8 + 25 * f)
        : 150 + 58 * f - 19 * Math.sin(f * 6.8 + 1.45) + d * (13 + 8 * Math.sin(f * 7));
      return [390 * f, y];
    };
    const ink = gold ? '#ff6619' : '#1260ff',
      hi = gold ? '#ffe9b9' : '#6cdeff';
    const spine = Array.from({ length: 101 }, (_, i) => point(i / 100, 0));
    for (const [r, opacity] of [
      [54, '13'],
      [40, '28'],
      [28, '29'],
      [14, '33'],
    ]) {
      line(
        spine,
        grad(
          0,
          0,
          390,
          0,
          ink + (gold ? '00' : opacity),
          ink + opacity,
          ink + (gold ? opacity : '00'),
        ),
        r,
      );
    }
    for (let j = 0; j < 63; j++) {
      const d = (rand() - 0.5) * 2;
      const pts = [];
      for (let i = -2; i <= 104; i++) pts.push(point(i / 100, d + Math.sin(i / 27 + j) * 0.1));
      line(
        pts,
        grad(0, 0, 390, 0, ink + (gold ? '00' : '16'), ink + '13', ink + (gold ? '18' : '02')),
        3.5,
      );
    }
    for (let i = 0; i < 10; i++) {
      const pts = [];
      for (let j = -2; j <= 104; j++)
        pts.push(point(j / 100, (i - 5) * 0.175 + Math.sin(j / 19 + i) * 0.31));
      line(
        pts,
        grad(0, 0, 390, 0, hi + (gold ? '00' : '88'), hi + '86', hi + (gold ? 'cf' : '05')),
        i === 5 ? 2.9 : 0.8,
      );
    }
    line(
      spine,
      grad(0, 0, 390, 0, hi + (gold ? '00' : 'bb'), hi + 'bc', hi + (gold ? 'cf' : '05')),
      2,
    );
    if (gold) k.glow(335, 176, 64, '#ff953a55');
    else star(k, 72, 127, 10);
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = grad(
      0,
      0,
      0,
      270,
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff00',
    );
    c.fillRect(0, 0, 390, 270);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 280; i++) {
      const [x, y] = point(rand(), (rand() - 0.5) * 3);
      disc(x, y, 0.2 + rand() * 0.95, hi + '8a');
    }
  }
  function divide(k, kind) {
    const { c, rand, line, disc, grad } = k;
    const bottom = kind === 'footer';
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 58; i++) {
      const path = [];
      const drift = rand() - 0.5;
      for (let j = 0; j <= 80; j++) {
        const u = j / 80;
        const y =
          kind === 'crest'
            ? 100 - 24 * Math.sin(u * 7) + 92 * Math.sin(u * 3.5)
            : 45 + (bottom ? 128 : 104) * Math.sin(u * Math.PI + 0.055);
        path.push([390 * u, y + drift * 43 + Math.cos(u * 6 + i) * 16]);
      }
      const st =
        kind === 'crest'
          ? ['#397cff22', '#438aff11', '#ffb75222']
          : ['#fdb55122', '#ffa73c18', '#448bff22'];
      line(path, grad(0, 0, 390, 0, ...st), 3);
      if (i === 0) line(path, '#fff2c7c4', 6);
    }
    for (let i = 0; i < 110; i++) disc(390 * rand(), 85 + rand() * 92, rand() * 1.3, '#b6d9ff9e');
  }
  function ornament(k) {
    const { c, line, grad } = k;

    line(
      [
        [0, 132],
        [288, 132],
        [300, 146],
        [369, 146],
      ],
      grad(0, 0, 370, 0, '#2c79fa00', '#5686dc', '#84bdff', '#fff0b9'),
      7,
    );
    line(
      [
        [265, 168],
        [356, 168],
      ],
      '#ffc56b',
      9,
    );
    c.save();
    c.translate(300, 135);
    c.scale(2, 3.7);
    star(k, 0, 0, 7);
    c.restore();
  }
  function timeline(k) {
    const { c, disc, line, glow, ellipse, grad } = k;
    line(
      [
        [195, 33],
        [195, 270],
      ],
      grad(0, 50, 0, 270, '#fbe5a8', '#719cff'),
      10,
    );
    ellipse(195, 30, 117, 13, '#ffcb7122', '#ffcb7188', 1);
    ellipse(195, 30, 83, 10, '#ffedac', '#ffeea4', 1);
  }
  function world({ c, grad, radial, ellipse, disc, glow, line, poly, bez, rand }) {
    ellipse(182, 130, 155, 38, null, '#fbb455', 4, -0.43);
    disc(182, 132, 100, radial(148, 87, 162, '#ffffff', '#73d6ff', '#2b80e9', '#0b36a3'));
    ellipse(182, 132, 100, 100, null, '#fff8ea', 2);
    for (let i = 1; i < 5; i++) {
      ellipse(182, 132, i * 20, 100, null, '#c4edff', 1.5, 0.28);
      ellipse(182, 132, 100, i * 20, null, '#c4edff88', 1.5, 0.28);
    }
    for (const pts of [
      [
        [102, 92],
        [142, 59],
        [178, 64],
        [192, 92],
        [149, 119],
        [128, 117],
        [136, 144],
        [115, 132],
      ],
      [
        [136, 141],
        [175, 151],
        [168, 183],
        [140, 208],
        [148, 177],
      ],
      [
        [189, 74],
        [217, 62],
        [268, 91],
        [263, 113],
        [233, 122],
        [229, 144],
        [210, 121],
        [182, 120],
        [205, 150],
        [202, 174],
        [183, 143],
        [174, 109],
      ],
    ])
      poly(pts, '#e6faffb0');
    bez('M42 196 Q180 208 331 64', '#ffe5b2', 5);
    glow(126, 92, 57, '#fffef3');
    glow(299, 74, 31, '#ffffe3');
    disc(299, 74, 8, '#fff9c1');
  }
  function paper({ c, grad, within, fill, rect, disc, bez, radial }) {
    within(173, 130, 0.11, 1, () => {
      for (let i = 3; i >= 0; i--) {
        c.save();
        c.rotate(-i * 0.11);
        const p = new Path2D();
        p.roundRect(-123, -84, 228, 166, 20);
        fill(
          p,
          i === 0
            ? grad(-120, -90, 80, 70, '#f9bd5f', '#fffce6', '#f8cc70')
            : ['', '#5086dc', '#183579', '#d59e3d'][i],
          '#f2c580',
          3,
        );
        c.restore();
      }
      rect(-79, -41, 141, 9, '#ca781a');
      rect(-79, -12, 98, 8, '#d59528');
      rect(-79, 14, 78, 8, '#d59528');
      disc(87, 34, 50, radial(64, 2, 87, '#fff7cb', '#ffce68', '#ad541d'));
      bez('M57 30L84 53L124 3', '#fff6ce', 11);
    });
  }
  function fire({ c, fill, grad, glow, rect, bez }) {
    for (let i = 0; i < 5; i++) rect(175 + i * 35, 215 - 32 * i, 25, 42 + i * 28, '#e0476088');
    bez('M150 246 Q275 238 338 65', '#fff1b9', 6);
    const flame = new Path2D(
      'M157 242C86 218 53 167 103 100Q110 141 128 142C79 57 162 70 138 3Q226 53 206 126Q237 113 239 76C317 180 219 248 157 242',
    );
    glow(165, 145, 130, '#fffaaa');
    fill(flame, grad(120, 0, 100, 240, '#fff084', '#ff9917', '#ff4b0d', '#d80c2f'), '#fff1bc', 4);
    fill(
      new Path2D('M157 242Q106 221 161 169L171 120Q249 205 157 242'),
      grad(155, 111, 165, 244, '#ffd311', '#fffccb'),
    );
  }
  function chart({ c, grad, line, poly, rect, glow }) {
    for (let i = 0; i < 5; i++) {
      const x = 56 + i * 55,
        y = [196, 138, 100, 122, 39][i];
      rect(x, y, 27, 225 - y, grad(x, y, x + 27, y, '#ffdf68', '#ff7e13', '#ce3806'));
      line(
        [
          [x + 13, y - 14],
          [x + 13, 240],
        ],
        '#e24f12',
        3,
      );
    }
    line(
      [
        [30, 180],
        [161, 56],
        [225, 74],
        [328, 6],
      ],
      '#e96023',
      6,
    );
    poly(
      [
        [283, 4],
        [335, 2],
        [312, 42],
      ],
      '#c64d15',
    );
    glow(223, 90, 72, '#fffac4');
  }
  function stacks({ c, grad, ellipse, bez, poly, glow }) {
    bez('M5 217Q175 79 302 40', '#ffeb80', 9);
    poly(
      [
        [268, 29],
        [345, 22],
        [291, 73],
      ],
      '#fff29d',
    );
    glow(102, 155, 70, '#fff8ba');
    for (const [x, y, count] of [
      [86, 214, 4],
      [183, 210, 10],
      [265, 214, 7],
    ]) {
      for (let j = 0; j < count; j++) {
        const cy = y - 10 * j;
        ellipse(
          x,
          cy,
          55,
          15,
          grad(x - 55, 0, x + 55, 0, '#a44c14', '#ffd14e', '#fff5a8', '#e8730a', '#faca51'),
          '#b4581b',
          2.5,
        );
        ellipse(x, cy - 5, 55, 13, '#ffce61', '#fff2bd', 2);
      }
    }
  }
  return {
    chromeHorse: ({ c }) => drawChromeHorse(c),
    stud: ({ ellipse }) => {
      ellipse(195, 135, 115, 80, '#ffcb7122', '#ffcb7188', 2);
      ellipse(195, 135, 85, 58, '#ffedac', '#ffeea4', 1);
    },
    blueWake: (k) => streams(k, 'blue'),
    goldWake: (k) => streams(k, 'gold'),
    crest: (k) => divide(k, 'crest'),
    trough: (k) => divide(k, 'trough'),
    footerGlow: (k) => divide(k, 'footer'),
    twinkle: (k) => {
      k.c.save();
      k.c.translate(195, 135);
      k.c.scale(10, 8);
      star(k, 0, 0, 8);
      k.c.restore();
    },
    headingLine: ornament,
    timeline,
    globeBadge: world,
    bondBadge: paper,
    fireBadge: fire,
    stockBadge: chart,
    coinBadge: stacks,
    heroSky: (k) => {
      for (let i = 0; i < 65; i++)
        k.disc(k.rand() * 390, k.rand() * 177, k.rand() * 0.95, '#b0d8ff88');
      k.glow(225, 95, 112, '#1dbfff5c');
      for (let j = 0; j < 9; j++)
        k.bez('M80 -15Q235 ' + (72 + j * 2) + ' 405 5', '#61baff15', j * 0.3 + 0.4);
      star(k, 72, 96, 9);
    },
  };
})();
