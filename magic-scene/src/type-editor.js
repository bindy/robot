// Standalone lettering lab and scene inspector both use the creativeText runtime.
const typeUI = (() => {
  const T = CreativeText;
  const clone = (v) => structuredClone(v);
  const fonts = { serif: '宋体', sans: '黑体' };
  const shapeMarks = { line: 'M2 14H22', arc: 'M2 17Q12 -1 22 17', path: 'M2 14C9 -4 15 27 22 8' };
  const labels = {
    tracking: '字距',
    bend: '弧度',
    depth: '厚度',
    outline: '描边',
    maxLines: '最多行数',
    slant: '倾斜角',
    speed: '速度',
    stagger: '逐字间隔',
  };
  const resolved = (n) => {
    const v = T.resolve(n);
    for (const k of ['color', 'accent']) v[k] = Scene.token(v[k], current.theme || {});
    return v;
  };
  function loadScene(doc, id, w) {
    if (dirty) return toast('请先处理 JSON 草稿');
    width = w;
    $('width').value = String(w);
    drawingUI.reset();
    tab(false);
    pane('middle');
    folded.clear();
    zoom = w === 390 ? Math.min(1, Math.max(0.5, ($('stage').clientWidth - 50) / 390)) : null;
    if (w === 390)
      for (const key of [
        'heroGraphic',
        'review',
        'macroSection',
        'allocationSection',
        'strategySection',
        'foot',
      ])
        folded.add(key);
    selected = id;
    save(doc);
    $('stage').scrollTop = $('inspector').scrollTop = 0;
  }
  const open = (doc = typePosters[0]) => loadScene(clone(doc), 'lettering', 768);
  // Keep the destination frame and scale the letter spacing proportionally.
  function transfer(source, target) {
    const v = resolved(source),
      size = target.size;
    for (const k of [...T.fields, 'color']) target[k] = clone(v[k]);
    target.size = size;
    target.tracking = Math.min(
      40,
      Math.max(-10, Math.round(((v.tracking * size) / v.size) * 10) / 10),
    );
    target.autoFit = true;
  }
  function weekly(source) {
    const doc = clone(letterWeekly);
    if (source) transfer(source, Scene.find(doc, 'title'));
    loadScene(doc, 'title', 390);
  }
  function add(parent) {
    if (dirty) return toast('请先处理 JSON 草稿');
    try {
      const { scene, id } = Library.insert(
        current,
        builtins.find((a) => a.assetId === 'type-gold'),
        { parentId: parent.id, role: 'children' },
      );
      selected = id;
      folded.delete(parent.id);
      save(scene);
      $('inspector').scrollTop = 0;
      pane('middle');
    } catch (e) {
      toast(e.message);
    }
  }
  // The same normalized cubic can be edited with touch, mouse or arrow keys.
  function pathEditor(points, preview, commit) {
    const pts = clone(points);
    const wrap = elem('div', 'tyCurve');
    const make = (tag, attrs) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };
    const svg = make('svg', {
      viewBox: '-14 -14 268 112',
      role: 'group',
      'aria-label': '拖动四个点调整文字曲线',
    });
    const lines = make('path', {
      stroke: 'currentColor',
      'stroke-dasharray': '4 3',
      opacity: 0.45,
      fill: 'none',
    });
    const curve = make('path', { stroke: 'currentColor', 'stroke-width': 2, fill: 'none' });
    svg.append(lines, curve);
    const handles = pts.map((_, i) => {
      const grip = make('g', { tabindex: 0, 'aria-label': '控制点 ' + (i + 1) });
      grip.append(
        make('circle', { r: 13, fill: 'transparent' }),
        make('circle', {
          r: 5,
          fill: i === 1 || i === 2 ? 'white' : 'currentColor',
          stroke: 'currentColor',
          'stroke-width': 2,
        }),
      );
      const move = (x, y) => {
        const left = i ? pts[i - 1][0] : 0,
          right = i === 3 ? 1 : pts[i + 1][0];
        const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v * 1000) / 1000));
        pts[i] = [
          clamp(
            x,
            i === 3 ? Math.max(left, pts[0][0] + 0.101) : left,
            i === 0 ? Math.min(right, pts[3][0] - 0.101) : right,
          ),
          clamp(y, 0, 1),
        ];
        draw();
        preview(clone(pts));
      };
      grip.onpointerdown = (e) => {
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
      };
      grip.onpointermove = (e) => {
        if (!grip.hasPointerCapture(e.pointerId)) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        move(p.x / 240, p.y / 84);
      };
      grip.onlostpointercapture = () => commit(clone(pts));
      grip.onkeydown = (e) => {
        const d = {
          ArrowLeft: [-0.02, 0],
          ArrowRight: [0.02, 0],
          ArrowUp: [0, -0.02],
          ArrowDown: [0, 0.02],
        }[e.key];
        if (!d) return;
        e.preventDefault();
        move(pts[i][0] + d[0], pts[i][1] + d[1]);
        commit(clone(pts));
      };
      svg.append(grip);
      return grip;
    });
    function draw() {
      const path = pts.map(([x, y], i) => {
        const xy = x * 240 + ' ' + y * 84;
        handles[i].setAttribute('transform', 'translate(' + xy + ')');
        return xy;
      });
      lines.setAttribute('d', 'M' + path[0] + 'L' + path[1] + 'M' + path[2] + 'L' + path[3]);
      curve.setAttribute('d', 'M' + path[0] + 'C' + path.slice(1).join(' '));
    }
    draw();
    wrap.append(svg);
    return wrap;
  }
  function inspector(n, { group, row, field, number, choose, pick }) {
    const v = resolved(n),
      canvas = $('scene').querySelector('[data-id="' + n.id + '"] canvas');
    const live = (patch) => {
      try {
        canvas?.previewText({ ...v, ...patch });
      } catch {
        canvas?.previewText(v);
      }
    };
    const text = group('艺术字'),
      area = elem('textarea');
    area.value = n.text;
    area.maxLength = 300;
    area.setAttribute('aria-label', '艺术字内容');
    area.oninput = () => live({ text: area.value });
    area.onchange = () => change({ text: area.value });
    const material = elem('select');
    for (const [k, m] of Object.entries(T.materials)) material.add(new Option(m.name, k));
    material.value = v.material;
    material.onchange = () => {
      try {
        save(T.patch(current, n.id, { material: material.value }));
      } catch (e) {
        toast(e.message);
        inspect();
      }
    };
    const option = (label, k, options) => choose(label, k, Object.entries(options), v[k]);
    const num = (k) => number(labels[k], k, v[k], null, T.ranges[k]?.[2] ?? 1);
    text.append(
      area,
      row(field('材质', material), option('字体', 'font', fonts)),
      row(number('字号上限', 'size', v.size), number('字重', 'weight', v.weight, null, 100)),
      row(option('排列', 'shape', T.shapes), num('tracking')),
    );
    if (v.shape === 'path')
      text.append(
        pathEditor(
          v.path,
          (path) => live({ path }),
          (path) => change({ path }),
        ),
      );
    if (v.shape === 'arc') text.append(num('bend'));
    if (v.shape === 'line') text.append(num('maxLines'));
    const auto = elem('input');
    auto.type = 'checkbox';
    auto.checked = v.autoFit;
    auto.onchange = () => change({ autoFit: auto.checked });
    const check = field('自动缩放', auto);
    check.className = 'check';
    check.prepend(auto);
    text.append(check);
    if (canvas?.typeInfo)
      text.append(
        elem(
          'div',
          'description',
          '实际字号 ' +
            canvas.typeInfo.fontSize +
            ' px · ' +
            canvas.typeInfo.lineCount +
            ' 行' +
            (canvas.typeInfo.clipped ? ' · 超出边界' : ''),
        ),
      );
    const paint = group('字效与动画');
    for (const [k, label] of [
      ['color', '主色'],
      ['accent', '辅助色'],
    ])
      paint.append(pick(label, v[k], (c) => change({ [k]: c })));
    paint.append(row(num('outline'), num('slant')));
    if (v.material !== 'neon') paint.append(num('depth'));
    paint.append(option('动画', 'motion', T.motions));
    if (v.motion !== 'none')
      paint.append(row(num('speed'), ...(v.motion === 'shine' ? [] : [num('stagger')])));
    const png = btn(
      '透明 PNG',
      () => canvas.toBlob((b) => downloadBlob(b, n.id + '.png')),
      'download',
    );
    png.disabled = !canvas;
    png.id = 'saveType';
    png.className = 'secondary';
    paint.append(png);
    if (current.id !== 'weekly') {
      const use = btn('套用到骏马周报', () => weekly(n), 'phone');
      use.id = 'applyType';
      use.className = 'try';
      paint.append(use);
    }
  }
  let doc,
    index = 0,
    seconds = 0,
    customText = null,
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = () => $('typeStage');
  const title = () => doc.children[0];
  const canvas = () => stage().querySelector('[data-component="creativeText"] canvas');
  function fitPoster() {
    if (!$('typeLab').hidden)
      stage().style.transform = 'scale(' + $('typePaper').getBoundingClientRect().width / 768 + ')';
  }
  function snapshot(scale, alpha = false) {
    const result = elem('canvas');
    result.width = 768 * scale;
    result.height = 448 * scale;
    const c = result.getContext('2d');
    c.scale(scale, scale);
    for (const layer of stage().querySelectorAll('canvas')) {
      if (layer.typeInfo) {
        const { width, height } = title();
        c.drawImage(layer, (768 - width) / 2, (448 - height) / 2, width, height);
      } else if (!alpha) c.drawImage(layer, 0, 0, 768, 448);
    }
    return result;
  }
  function showTime(t) {
    seconds = t;
    $('typeTimeline').max = Math.max(6, Math.ceil(t / 6) * 6);
    $('typeTimeline').value = t;
    $('typeTime').textContent = t.toFixed(2) + ' s';
    const progress = t / Number($('typeTimeline').max);
    $('typeTimeline').style.setProperty('--pos', progress * 100 + '%');
  }
  function syncClock() {
    const enabled = canvas()?.graphicAnimated,
      run = enabled && playing && !$('typeLab').hidden;
    Graphics.play(stage(), seconds, run, showTime);
    $('typePlay').replaceChildren(icon(run ? 'pause' : 'play', 16));
    $('typePlay').setAttribute('aria-label', run ? '暂停' : '播放');
    $('typePlay').disabled = $('typeTimeline').disabled = !enabled;
    if (!enabled) showTime(0);
  }
  function measure() {
    const info = canvas().typeInfo;
    $('typeMeasure').textContent = info.lineCount + ' 行 · ' + Math.round(info.fontSize) + ' px';
  }
  function patch(values) {
    try {
      T.validate({ ...title(), ...values });
      Object.assign(title(), values);
      canvas().previewText(title());
      measure();
      if ('motion' in values) syncClock();
    } catch (e) {
      toast(e.message);
    }
  }
  function input() {
    const text = $('typeWords').value;
    let error = '';
    try {
      T.validate({ ...title(), text });
    } catch {
      error = '请输入 1–100 个字符，最多 4 行';
    }
    $('typeError').textContent = error;
    $('typeError').hidden = !error;
    $('typeWords').setAttribute('aria-invalid', String(!!error));
    for (const k of ['typeWeekly', 'typeEdit', 'typePNG']) $(k).disabled = !!error;
    if (!error) {
      customText = text;
      patch({ text });
    }
  }
  function controls() {
    const n = T.resolve(title());
    for (const b of $('typeShapes').children)
      b.setAttribute('aria-pressed', b.dataset.shape === n.shape);
    $('typePath').replaceChildren();
    if (n.shape === 'path')
      $('typePath').append(
        pathEditor(
          n.path,
          (path) => patch({ path }),
          () => {},
        ),
      );
    const keys = ['tracking', n.material === 'neon' ? 'outline' : 'depth', 'slant'];
    if (n.shape === 'arc') keys.unshift('bend');
    if (n.shape === 'line') keys.unshift('maxLines');
    $('typeSliders').replaceChildren();
    for (const k of keys) {
      const label = elem('label', 'tyControl', labels[k]),
        slider = elem('input'),
        out = elem('output');
      const [min, max, step] = T.ranges[k] || [-10, 40, 1];
      Object.assign(slider, { type: 'range', min, max, step, value: n[k] });
      slider.setAttribute('aria-label', labels[k]);
      slider.id = 'type-' + k;
      function update() {
        out.textContent = slider.value + (['bend', 'slant'].includes(k) ? '°' : '');
        slider.style.setProperty('--pos', (100 * (slider.valueAsNumber - min)) / (max - min) + '%');
      }
      slider.oninput = () => {
        update();
        patch({ [k]: slider.valueAsNumber });
      };
      update();
      label.append(slider, out);
      $('typeSliders').append(label);
    }
  }
  function choosePoster(i) {
    index = i;
    doc = clone(typePosters[i]);
    seconds = 0;
    if (customText !== null) title().text = customText;
    Scene.render(stage(), doc, 768, renderArt);
    fitPoster();
    syncClock();
    const n = T.resolve(title());
    for (const [j, b] of [...$('typeChoices').children].entries())
      b.setAttribute('aria-pressed', i === j);
    $('typeWords').value = n.text;
    $('typeWords').setAttribute('aria-invalid', 'false');
    $('typeError').hidden = true;
    for (const k of ['typeWeekly', 'typeEdit', 'typePNG']) $(k).disabled = false;
    $('typeMotion').value = n.motion;
    $('typeFont').value = n.font;
    for (const [id, key] of [
      ['typeColor', 'color'],
      ['typeAccent', 'accent'],
    ]) {
      const picker = $(id);
      picker.value = n[key];
      picker.nextElementSibling.textContent = n[key].toUpperCase();
      picker.oninput = () => {
        picker.nextElementSibling.textContent = picker.value.toUpperCase();
        patch({ [key]: picker.value });
      };
    }
    controls();
    measure();
  }
  function initLab() {
    for (const [key, name] of Object.entries(T.motions)) $('typeMotion').add(new Option(name, key));
    for (const [key, label] of Object.entries(T.shapes)) {
      const b = btn(label, () => {
        patch({ shape: key });
        controls();
      });
      const mark = icon('lines', 18);
      mark.firstElementChild.setAttribute('d', shapeMarks[key]);
      b.prepend(mark);
      b.dataset.shape = key;
      $('typeShapes').append(b);
    }
    for (const [i, poster] of typePosters.entries()) {
      doc = poster;
      Scene.render(stage(), poster, 768, renderArt);
      const name = poster.name.split(' · ')[0];
      const b = btn('', () => choosePoster(i), null, name);
      b.dataset.material = title().material;
      b.append(snapshot(0.5), elem('span', '', name));
      $('typeChoices').append(b);
    }
    new ResizeObserver(fitPoster).observe($('typePaper'));
    $('typeWords').oninput = input;
    $('typeMotion').onchange = (e) => patch({ motion: e.target.value });
    $('typeFont').onchange = (e) => patch({ font: e.target.value });
    $('typePlay').onclick = () => {
      playing = !playing;
      syncClock();
    };
    $('typeTimeline').oninput = (e) => {
      playing = false;
      seconds = e.target.valueAsNumber;
      syncClock();
    };
    $('typeReset').onclick = () => {
      customText = null;
      choosePoster(index);
    };
    $('typeBack').onclick = () => {
      location.hash = 'studio';
    };
    $('typeAlpha').onchange = (e) => $('typePaper').classList.toggle('tyAlpha', e.target.checked);
    $('typePNG').onclick = () => {
      const alpha = $('typeAlpha').checked;
      snapshot(2, alpha).toBlob((blob) =>
        downloadBlob(blob, 'type-' + title().material + (alpha ? '-alpha' : '') + '.png'),
      );
    };
    const apply = (handler) => {
      if (dirty) return toast('请先处理 JSON 草稿');
      location.hash = 'studio';
      handler();
    };
    $('typeEdit').onclick = () =>
      apply(() => {
        const scene = clone(doc);
        if ($('typeAlpha').checked) {
          scene.background.hidden = true;
          for (const d of scene.decorations || []) d.hidden = true;
        }
        open(scene);
      });
    $('typeWeekly').onclick = () => apply(() => weekly(title()));
    choosePoster(0);
  }
  function setup() {
    $('typeOpen').onclick = () => {
      if (dirty) return toast('请先处理 JSON 草稿');
      location.hash = 'type';
    };
    $('editType').onclick = () => {
      const n = Library.configure(opened, params);
      const poster = clone(
        typePosters.find((p) => p.children[0].material === n.material) || typePosters[0],
      );
      transfer(n, poster.children[0]);
      for (const k of ['rotate', 'scale', 'opacity'])
        if (n[k] !== undefined) poster.children[0][k] = n[k];
      $('assetDialog').close();
      $('back').click();
      open(poster);
    };
    const route = () => {
      const lab = location.hash === '#type';
      $('typeLab').hidden = !lab;
      if (lab) {
        document.title = '字造 · 魔方艺术字工坊';
        if (!doc) initLab();
        else {
          fitPoster();
          syncClock();
        }
      } else {
        if (doc) syncClock();
        if (location.hash === '#lettering') open();
        if (location.hash === '#weekly-type') weekly();
      }
    };
    window.addEventListener('hashchange', route);
    route();
  }
  return { setup, open, weekly, inspector, add };
})();
