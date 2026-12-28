// Fixed finishes keep the lesson's cards and title bars in document flow.
Object.assign(finishes, {
  fundHeadline: { filter: 'drop-shadow(0 2px 0 #C6441E) drop-shadow(0 4px 5px #E979322E)' },
  peachPaper: {
    backgroundImage: 'linear-gradient(180deg,#FFE2BD 0,#FFC793 430px,#FFCE9E 66%,#FFC18A 100%)',
  },
  lessonCard: {
    top: '17px',
    height: 'auto',
    backgroundImage: 'linear-gradient(#FFFCF660,#FFF7E3A0 90%,#FFE9BF54)',
    boxShadow: 'inset 0 0 0 1px #FFFCF0, 2px 3px 0 #EAA66A,4px 5px 0 #FFF0CC,0 6px 12px #C775241A',
  },
  lessonTab: {
    alignSelf: 'center',
    maxWidth: '100%',
    backgroundImage: 'linear-gradient(172deg,#FFAD48 0%,#FF8235 39%,#FB571C 76%,#ED4318 100%)',
    boxShadow:
      '0 0 0 2px #FFF5D6,inset 0 2px 2px #FFFFFF66,inset 0 -1px 2px #D23A1288,0 4px 6px #D15B2838',
    textShadow: '0 1px 1px #DB49159C',
  },
  fundTopic: {
    alignSelf: 'center',
    maxWidth: '95%',
    backgroundImage: 'linear-gradient(108deg,#FC3020,#FF8956)',
    boxShadow: 'inset 0 1px 1px #FFF8D584,0 2px 0 #C9441E,0 4px 10px #E4511D27',
    textShadow: '0 1px 1px #D5411C66',
  },
  lessonFoot: { textShadow: '0 1px 0 #FFFFFF3C' },
});
const FundArt = (() => {
  function morning(k) {
    const { c, ellipse, rect, rand, radial, grad, spark, fill, glow, disc, within, bez } = k;
    c.scale(1, 270 / 434);
    rect(0, 0, 390, 434, grad(0, 0, 0, 434, '#FFE1B4', '#FFCB8D', '#FFB774', '#FFC793'));
    rect(0, 0, 390, 434, radial(72, 75, 388, '#FFFDFA', '#FFF5E7EB', '#FFE7CA74', '#FFBB7810'));
    glow(239, 255, 195, '#FFFFEB');
    glow(385, 95, 140, '#FFA14381');
    for (let i = 0; i < 55; i++) {
      const x = rand() * 390,
        y = rand() * 391 + 6;
      glow(x, y, 1 + rand() ** 2 * 11, '#FFFFF4CA');
      if (i % 3 === 0) disc(x, y, rand() * 2.1, '#FFFFFFCB');
    }
    function coin(x, y, r, angle, soft) {
      c.save();
      c.filter = 'blur(' + soft + 'px)';
      within(x, y, angle, r / 32, () => {
        ellipse(2, 5, 32, 23, grad(0, 0, 0, 29, '#FFEA9D', '#FFAF21', '#F69129'));
        ellipse(0, 0, 32, 23, grad(-8, -25, 17, 20, '#FFFFEB', '#FFDF69', '#FFB83A'), '#FFF7C5', 2);
        ellipse(
          0,
          0,
          24,
          17,
          grad(8, -18, -6, 19, '#E99A26', '#FFCC44', '#FFF59F'),
          '#FFF6BB',
          1.4,
        );
        spark(0, 0, 12, '#FFFCE3');
      });
      c.restore();
    }
    coin(7, 131, 28, 0.8, 4);
    coin(390, 301, 26, -0.88, 4);
    coin(370, 21, 15, 0.2, 8);
    // Diffuse spotlight, podium shadow, and orbital lines behind the cutout.
    ellipse(200, 382, 188, 45, radial(200, 382, 188, '#EC6B29A3', '#F583202D', '#FFAC3300'));
    for (const [x, y, s] of [
      [346, 110, 5],
      [55, 189, 6],
      [119, 115, 4],
      [28, 260, 4],
      [355, 233, 5],
      [190, 397, 4],
    ])
      spark(x, y, s, '#FFFDF2');
    for (let i = 0; i < 3; i++) {
      ellipse(
        203,
        357,
        228 - i * 24,
        58 - i * 4,
        null,
        grad(0, 315, 26, 418, '#FFF7B6D2', '#FFFFFFB8', '#FFF8DF0D'),
        i === 0 ? 2.3 : 1,
        -0.07,
      );
    }
    glow(3, 308, 83, '#FFF9CFBA');
    ellipse(
      80,
      305,
      18,
      18,
      grad(68, 287, 88, 321, '#FFFFF8CC', '#FFD9A370', '#FFFAEA88'),
      '#FFF9E3B8',
      1.8,
    );
    coin(342, 403, 24, -0.36, 0.4);
    rect(0, 405, 390, 29, grad(0, 405, 0, 434, '#FFC79300', '#FFC793'));
  }
  function envelope({ c, grad, within, fill, ellipse, disc, spark, bez }) {
    c.scale(390 / 112, 270 / 112);
    within(51, 56, -0.36, 1, () => {
      const body = new Path2D();
      body.roundRect(-51, -36, 102, 78, 8);
      fill(body, grad(0, -36, 15, 42, '#F5391C', '#FF6942', '#FFAC75'), '#FFCC91', 1.5);
      fill(
        new Path2D('M-50 -29 Q-50 -36 -43 -36 L43 -36 Q51 -36 51 -29 Q0 37 -50 -29'),
        grad(0, -34, 0, 12, '#FF8B58', '#F64329'),
        '#FFCA8D',
        1.4,
      );
      bez('M-47 39L-15 4 M47 39L15 4', '#FFBA87BA', 1.6);
      disc(0, 2, 14, '#F6571B');
      disc(0, 0, 14, grad(0, -14, 0, 15, '#FFFFD8', '#FDB526'));
      disc(0, 0, 10, grad(2, -10, 0, 9, '#F3940C', '#FFDC5F'));
      spark(1, -1, 7, '#FFF9C9');
    });
  }
  function star({ c, within, grad, fill, disc, ellipse, line, bez }) {
    c.scale(390 / 100, 270 / 100);
    within(53, 50, 0.21, 1, () => {
      const shape = new Path2D(
        'M-4 -34Q0 -43 5 -34L14 -17L33 -15Q45 -14 36 -6L22 7L26 27Q28 37 19 32L0 22L-20 32Q-28 37 -26 27L-23 7L-37 -6Q-45 -15 -33 -15L-14 -17Z',
      );
      c.save();
      c.translate(0, 2);
      fill(shape, '#ED942C');
      c.restore();
      fill(shape, grad(0, -34, 4, 35, '#FFF497', '#FFDB56', '#FFB133'), '#FFFAAE', 2);
      for (const x of [-9, 9]) {
        ellipse(x, 0, 2.3, 3.5, '#703D2E');
        ellipse(x * 1.65, 6, 4, 2.2, '#FA9863');
      }
      bez('M-3 5 Q0 9 4 5', '#923B25', 1.6);
    });
    c.lineCap = 'round';
    line(
      [
        [7, 18],
        [15, 24],
      ],
      '#5CD6E2',
      5,
    );
    line(
      [
        [42, 88],
        [40, 94],
      ],
      '#FFFFFF',
      4,
    );
    line(
      [
        [86, 20],
        [91, 11],
      ],
      '#FF815E',
      4,
    );
    line(
      [
        [10, 67],
        [6, 69],
      ],
      '#FF9574',
      4,
    );
  }
  function pal({ c, grad, radial, ellipse, disc, bez, fill, spark, within }) {
    c.scale(390 / 114, 270 / 112);
    const red = radial(38, 18, 69, '#FF8558', '#FF4135', '#DA1616');
    for (const x of [20, 91]) {
      disc(x, 38, 14, grad(x, 20, x, 49, '#FF7850', '#E3211D'));
      disc(x, 38, 9, '#CA2118');
    }
    ellipse(55, 109, 38, 33, grad(22, 80, 81, 113, '#FF633C', '#EC201B'));
    ellipse(54, 113, 24, 25, '#FFF2CC');
    ellipse(55, 48, 46, 40, red);
    fill(
      new Path2D('M10 49 Q33 39 51 58 Q55 63 60 58 Q80 38 101 49 Q99 87 54 87 Q15 86 10 49'),
      grad(55, 46, 55, 89, '#FFFFFF', '#FFE9C8'),
    );
    for (const x of [34, 76]) {
      ellipse(x, 45, 5, 7, '#471B16');
      disc(x + 1.4, 42.5, 1.9, '#FFF9EE');
      ellipse(x + (x < 55 ? -7 : 7), 56, 6, 3.3, '#FFAA8B');
      bez('M' + (x - 6) + ' 33q5 -5 12 -1', '#8E3023', 2.8);
    }
    fill(new Path2D('M36 61 Q56 66 75 61 Q71 80 55 80 Q41 79 36 61'), '#A61F1B');
    fill(new Path2D('M44 76 Q55 68 67 76 Q55 85 44 76'), '#FF7551');
    fill(new Path2D('M38 62 Q56 67 73 62 L70 67 Q56 71 41 67Z'), '#FFFCED');
    ellipse(55, 53, 7, 4.7, grad(54, 49, 54, 58, '#65302B', '#361317'));
    ellipse(53, 51, 2.3, 1, '#FFF6DD');
    within(88, 94, 0.22, 0.48, () => {
      const shape = new Path2D(
        'M-4 -34Q0 -43 5 -34L14 -17L33 -15Q45 -14 36 -6L22 7L26 27Q28 37 19 32L0 22L-20 32Q-28 37 -26 27L-23 7L-37 -6Q-45 -15 -33 -15L-14 -17Z',
      );
      fill(shape, grad(0, -30, 0, 35, '#FFFF8A', '#FFAF10'), '#FFF8CC', 3);
    });
    ellipse(100, 102, 9, 13, red, null, 1, 0.7);
    spark(7, 86, 5, '#FFD24D');
    spark(99, 12, 4, '#FFFFFF');
  }
  function tip({ c, poly, a }) {
    c.scale(390 / 20, 270 / 28);
    poly(
      [
        [2, 8],
        [17, 14],
        [2, 20],
        [5, 14],
      ],
      a,
    );
  }
  function arrow({ c, poly, a }) {
    c.scale(390 / 20, 270 / 28);
    poly(
      [
        [1, 12],
        [10, 12],
        [6, 8],
        [12, 8],
        [19, 14],
        [12, 20],
        [6, 20],
        [10, 16],
        [1, 16],
      ],
      a,
    );
  }
  return {
    peachMorning: morning,
    redEnvelope: envelope,
    luckyStar: star,
    redPal: pal,
    lessonPoint: tip,
    lessonArrow: arrow,
  };
})();
