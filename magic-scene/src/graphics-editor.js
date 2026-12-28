// UI is separate from the renderer. Edits commit via the scene undo stack.
const drawingUI = (() => {
  let active = null,
    handles = false,
    seconds = 0,
    running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icons = {
    rect: 'M3 5h18v14H3Z',
    circle: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0',
    gradient:
      'M3 4h18v16H3zM7 4v16M10 4v16M12 4v16M14 4v16M15 4v16M16 4v16M17 4v16M18 4v16M19 4v16',
    bezier: 'M4 18C4 0 20 24 20 6M2 16h4v4H2zM18 4h4v4h-4z',
    lightRibbon: 'M2 15C9 0 15 23 22 6M2 19C9 4 16 27 22 10',
    starburst: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
    particles: 'M4 7h1v1H4zM8 16h2v2H8zM16 11h2v2h-2zM12 4h1v1h-1zM19 18h1v1h-1z',
    sweep: 'M2 19l8-14M7 19l8-14M12 19l8-14M17 19l5-9',
    starfield: 'M8 3q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7M17 12v9m-4-4h8M18 3v4m-2-2h4',
    mountains: 'M2 19L9 6l6 13zM13 14l4-7 5 12h-7',
    techGrid: 'M2 20 6 4H18L22 20ZM4 10h16M3 15h18M10 4 8 20M14 4l2 16',
    energyPlanet: 'M20 12a8 8 0 1 0-16 0 8 8 0 0 0 16 0M4 12Q-5 22 12 15T20 8',
    copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
    trash: 'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7',
    play: 'M6 4L20 12L6 20Z',
    pause: 'M7 4V20M17 4V20',
  };
  const labels = {
    width: '宽度',
    height: '高度',
    x: 'X 坐标',
    y: 'Y 坐标',
    radius: '半径',
    glow: '辉光范围',
    strands: '细丝数量',
    fadeIn: '起点渐隐',
    particles: '粒子数量',
    count: '数量',
    spread: '扩散范围',
    size: '颗粒大小',
    rays: '光芒数量',
    roughness: '起伏',
    layers: '层数',
    angle: '角度',
    position: '起始位置',
    spacing: '间距',
    perspective: '透视',
    opacity: '不透明度',
    seed: '随机种子',
    speed: '流动速度',
  };
  const colorOf = (layer, key, fallback) =>
    Scene.token(layer[key], current.theme || {}) || fallback;
  function updateClock() {
    if (current.motionDirector) {
      $('motionBar').hidden = true;
      return;
    }
    $('motionPlay').replaceChildren(icon(running ? 'pause' : 'play', 18));
    $('motionPlay').title = running ? '暂停' : '播放';
    const enabled = Graphics.play(
      $('scene'),
      seconds,
      running && $('library').hidden && location.hash !== '#type',
      (t) => {
        seconds = t;
        const pos = t;
        $('motionPos').max = Math.max(10, Math.ceil(t / 10) * 10);
        $('motionPos').value = pos;
        $('motionTime').textContent = pos.toFixed(2) + ' s';
      },
    );
    $('motionBar').hidden = !enabled;
  }
  function setup() {
    $('motionPlay').onclick = () => {
      running = !running;
      updateClock();
    };
    $('motionPos').oninput = (e) => {
      running = false;
      seconds = +e.target.value;
      updateClock();
    };
    $('motionReset').onclick = () => {
      seconds = 0;
      updateClock();
    };
    $('graphicsOpen').onclick = () => open();
    $('addGraphic').onclick = () => {
      const item = Scene.find(current, selected);
      if (item.component === 'graphicsRender') showAdd(item);
      else createLayer(item);
    };
    $('nodeClose').onclick = () => $('nodeDialog').close();
    $('editNodes').onclick = () => {
      if (dirty) return;
      const scene = Library.preview(opened, params, transparent);
      scene.designWidth = 390;
      scene.name = opened.name;
      $('assetDialog').close();
      $('back').click();
      open(scene);
    };
    document.addEventListener('visibilitychange', updateClock);
    window.addEventListener('hashchange', () => {
      if (location.hash === '#graphics' && current.id !== 'tideScene') open();
      else updateClock();
    });
    if (location.hash === '#graphics') open();
  }
  function open(scene = tideScene) {
    if (dirty) return toast('请先处理 JSON 草稿');
    const n = scene.children[0];
    selected = n.id;
    active =
      n.nodes.find((x) => x.id === 'ribbon')?.id ||
      n.nodes.find((x) => x.type === 'lightRibbon')?.id ||
      n.nodes[0].id;
    $('width').value = '768';
    width = 768;
    handles = false;
    seconds = 0;
    folded.clear();
    zoom = null;
    tab(false);
    pane('middle');
    save(scene);
    $('inspector').scrollTop = 0;
  }
  function focus(layer, node, inspectMobile = true) {
    selected = layer.id;
    active = node?.id || null;
    handles = false;
    tab(false);
    tree();
    inspect();
    outline();
    $('inspector').scrollTop = 0;
    if (inspectMobile && mobile()) pane('right');
  }
  function createLayer(parent) {
    if (dirty) return toast('请先处理 JSON 草稿');
    const next = structuredClone(current),
      ids = new Set();
    Scene.walk(next, (n) => ids.add(n.id));
    let seq = 1;
    while (ids.has('graphic' + seq)) seq++;
    const layer = {
      id: 'graphic' + seq,
      name: '新建图形 ' + seq,
      component: 'graphicsRender',
      width: '100%',
      height: 270,
      fit: 'contain',
      nodes: [{ id: 'ribbon', type: 'lightRibbon', name: '流光主带' }],
    };
    const target = Scene.find(next, parent.id);
    (target.children ??= []).push(layer);
    try {
      Scene.validate(next);
    } catch (e) {
      return toast(e.message);
    }
    selected = layer.id;
    active = 'ribbon';
    folded.delete(parent.id);
    handles = false;
    save(next);
    layerDOM(layer)?.scrollIntoView({ block: 'center' });
    $('inspector').scrollTop = 0;
  }
  function showAdd(layer) {
    const box = $('nodeChoices');
    box.replaceChildren();
    for (const [type, name] of Object.entries(Graphics.names)) {
      const b = btn(
        name,
        () => {
          $('nodeDialog').close();
          add(layer, { type, name, ...structuredClone(Graphics.defaults[type]) });
        },
        type,
      );
      b.dataset.type = type;
      box.append(b);
    }
    $('nodeDialog').showModal();
  }
  function add(layer, node) {
    const ids = new Set(layer.nodes.map((n) => n.id));
    let i = 1;
    while (ids.has(node.type + i)) i++;
    const id = node.type + i;
    const nodes = [...layer.nodes, { ...node, id }];
    if (apply(layer, nodes, id)) {
      $('inspector').scrollTop = 0;
      folded.delete(layer.id);
      tree();
      $('tree').querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
    }
  }
  function apply(layer, nodes, choice = active) {
    try {
      if (dirty) throw Error('请先处理 JSON 草稿');
      const next = Scene.patch(current, layer.id, { nodes });
      selected = layer.id;
      active = choice;
      save(next);
      return true;
    } catch (e) {
      toast(e.message);
      redraw();
      return false;
    }
  }
  function addRows(root, layer, depth) {
    for (const node of [...layer.nodes].reverse()) {
      const row = elem(
        'div',
        'item graphRow' +
          (selected === layer.id && active === node.id ? ' selected' : '') +
          (node.hidden ? ' off' : ''),
      );
      row.style.paddingLeft = depth * 14 + 22 + 'px';
      row.tabIndex = 0;
      row.dataset.node = node.id;
      row.title = Graphics.names[node.type] + ' · ' + node.id;
      const symbol = elem('span', 'ico');
      symbol.append(icon(node.type, 16));
      row.onclick = () => focus(layer, node);
      row.onkeydown = (e) => {
        if (e.target === row && e.key === 'Enter') focus(layer, node);
      };
      const eye = btn(
        '',
        (e) => {
          e.stopPropagation();
          change(
            {
              nodes: layer.nodes.map((n) =>
                n.id === node.id ? { ...n, hidden: !node.hidden } : n,
              ),
            },
            layer.id,
          );
        },
        node.hidden ? 'off' : 'eye',
        node.hidden ? '显示' : '隐藏',
      );
      eye.className = 'eye';
      row.append(symbol, elem('span', 'label', node.name || Graphics.names[node.type]));
      if (Graphics.resolve(node, layer).animation) row.append(elem('span', 'isAnimated', ''));
      row.append(eye);
      root.append(row);
    }
  }
  function layerDOM(layer) {
    return $('scene').querySelector('[data-id="' + layer.id + '"]');
  }
  function preview(layer, node, changes) {
    const canvas = layerDOM(layer)?.querySelector('canvas');
    if (!canvas) return;
    const next = layer.nodes.map((n) => (n.id === node.id ? { ...node, ...changes } : n));
    try {
      Graphics.validate(next, layer.id);
      canvas.previewNodes(next, current.motionDirector ? directorUI.milliseconds / 1000 : seconds);
    } catch {}
  }
  function pathOverlay() {
    $('scene').querySelector('.handles')?.remove();
    if (!handles) return;
    const layer = Scene.find(current, selected),
      node = layer.nodes?.find((n) => n.id === active);
    if (!node || node.hidden || !Graphics.defaults[node.type].path) return;
    const area = layerDOM(layer);
    if (!area) return;
    const path = structuredClone(Graphics.resolve(node, layer).path);
    function svg(tag, attrs) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
      return s;
    }
    const overlay = svg('svg', {
      class: 'handles',
      viewBox: '0 0 390 270',
      preserveAspectRatio:
        layer.fit === 'contain'
          ? 'xMidYMid meet'
          : layer.fit === 'cover'
            ? 'xMidYMid slice'
            : 'none',
    });
    const arms = svg('path', {
      stroke: '#fff',
      'stroke-dasharray': '4 3',
      fill: 'none',
      'stroke-width': '.85',
    });
    const curve = svg('path', { stroke: '#fff', fill: 'none', 'stroke-width': '.7' });
    overlay.append(arms, curve);
    area.append(overlay);
    overlay.onclick = (e) => e.stopPropagation();
    const dots = path.map((p, i) => {
      const dot = svg('circle', {
        r: 4.1,
        stroke: '#fff',
        'stroke-width': 1.5,
        fill: i === 0 || i === 3 ? '#6758ff' : '#151f46',
      });
      dot.dataset.handle = i;
      overlay.append(dot);
      dot.onpointerdown = (e) => {
        e.preventDefault();
        dot.setPointerCapture(e.pointerId);
        const initial = path[i],
          origin = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            overlay.getScreenCTM().inverse(),
          );
        dot.onpointermove = (e) => {
          const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            overlay.getScreenCTM().inverse(),
          );
          path[i] = [initial[0] + pos.x - origin.x, initial[1] + pos.y - origin.y].map((v) =>
            Math.max(-2048, Math.min(2048, Math.round(v))),
          );
          position();
          preview(layer, node, { path });
        };
        dot.onpointerup = () => {
          dot.onpointermove = null;
          change({ nodes: layer.nodes.map((n) => (n.id === node.id ? { ...n, path } : n)) });
        };
        dot.onpointercancel = () => {
          dot.onpointermove = null;
          redraw();
        };
      };
      return dot;
    });
    function position() {
      const bounded = path.map(([x, y]) => [
        Math.max(6, Math.min(384, x)),
        Math.max(6, Math.min(264, y)),
      ]);
      const [p, a, b, q] = bounded;
      arms.setAttribute('d', 'M' + p + ' L' + a + ' M' + b + ' L' + q);
      curve.setAttribute('d', 'M' + path[0] + ' C' + path.slice(1).join(' '));
      dots.forEach((dot, i) => {
        dot.setAttribute('cx', bounded[i][0]);
        dot.setAttribute('cy', bounded[i][1]);
      });
    }
    position();
  }
  function inspector(layer, ui) {
    const { group, row, field } = ui;
    const idx = layer.nodes.findIndex((n) => n.id === active);
    if (idx < 0) return false;
    const n = layer.nodes[idx];
    const v = Graphics.resolve(n, {
      color: colorOf(layer, 'color', '#716AFF'),
      accent: colorOf(layer, 'accent', '#7FFAFF'),
    });
    const update = (fields) =>
      apply(
        layer,
        layer.nodes.map((x) => (x.id === n.id ? { ...n, ...fields } : x)),
      );
    const top = group();
    const link = btn(layer.name || layer.id, () => focus(layer, null), 'back', '返回图形图层');
    link.className = 'backToGraph';
    top.append(link);
    const mark = elem('div', 'nodeicon');
    mark.append(icon(n.type, 19));
    const title = elem('div', 'graphTitle');
    const name = elem('input');
    name.value = n.name || Graphics.names[n.type];
    name.maxLength = 64;
    name.setAttribute('aria-label', '节点名称');
    name.onchange = () => update({ name: name.value });
    title.append(name, elem('div', 'meta', Graphics.names[n.type] + ' · ' + n.id));
    top.append(row(mark, title));
    const shift = (delta) => {
      const order = [...layer.nodes];
      order.splice(idx, 1);
      order.splice(idx + delta, 0, n);
      apply(layer, order);
    };
    const up = btn('', () => shift(1), 'up', '上移一层'),
      down = btn('', () => shift(-1), 'down', '下移一层');
    up.disabled = idx === layer.nodes.length - 1;
    down.disabled = idx === 0;
    const del = btn(
      '',
      () =>
        apply(
          layer,
          layer.nodes.filter((x) => x.id !== n.id),
          layer.nodes[idx ? idx - 1 : 1]?.id,
        ),
      'trash',
      '删除节点',
    );
    del.disabled = layer.nodes.length === 1;
    const tools = row(
      btn(
        '',
        () => update({ hidden: !n.hidden }),
        n.hidden ? 'off' : 'eye',
        n.hidden ? '显示节点' : '隐藏节点',
      ),
      up,
      down,
      btn(
        '',
        () =>
          add(layer, {
            ...structuredClone(n),
            name: ((n.name || Graphics.names[n.type]) + ' 副本').slice(0, 64),
          }),
        'copy',
        '复制节点',
      ),
      del,
    );
    tools.classList.add('graphTools');
    top.append(tools);
    const paint = group('颜色与混合');
    const swatches = elem('div', 'swatches');
    const rawColors = n.colors || v.colors;
    v.colors.forEach((col, i) => {
      const input = elem('input');
      input.type = 'color';
      input.value = col;
      input.title = '颜色 ' + (i + 1);
      input.setAttribute('aria-label', input.title);
      const data = () => ({ colors: rawColors.map((x, j) => (j === i ? input.value : x)) });
      input.oninput = () => preview(layer, n, data());
      input.onchange = () => update(data());
      swatches.append(input);
    });
    const plus = btn('', () => update({ colors: [...rawColors, '#FFFFFF'] }), 'plus', '添加颜色');
    plus.disabled = v.colors.length >= 8;
    const minus = btn('', () => update({ colors: rawColors.slice(0, -1) }), 'minus', '移除末色');
    minus.disabled = v.colors.length <= 1;
    swatches.append(plus, minus);
    paint.append(swatches);
    const mode = elem('select');
    for (const [key, label] of Object.entries({
      normal: '正常',
      screen: '滤色',
      lighter: '叠加发光',
      multiply: '正片叠底',
    }))
      mode.add(new Option(label, key));
    mode.value = n.blend || 'normal';
    mode.onchange = () => update({ blend: mode.value });
    paint.append(
      row(
        field('混合模式', mode),
        ui.number('不透明度', '', n.opacity ?? 1, (x) => update({ opacity: x }), 0.05),
      ),
    );
    const params = group('绘制参数');
    function slider(key, value, build) {
      const [min, max, int] = Graphics.ranges[key],
        step = int ? 1 : max <= 4 ? 0.01 : 0.1;
      const label = elem('span', 'paramLabel', labels[key]),
        range = elem('input'),
        num = elem('input');
      const limit =
        {
          width: 70,
          glow: 100,
          strands: 72,
          particles: 450,
          count: 750,
          radius: 175,
          height: 270,
          x: 390,
          y: 270,
        }[key] ?? max;
      Object.assign(range, {
        type: 'range',
        min: ['x', 'y'].includes(key) ? 0 : min,
        max: Math.max(limit, value),
        step,
        value,
      });
      Object.assign(num, { type: 'number', min, max, step, value });
      num.setAttribute('aria-label', labels[key]);
      range.setAttribute('aria-label', labels[key] + '滑杆');
      range.oninput = () => {
        num.value = range.value;
        preview(layer, n, build(+range.value));
      };
      range.onchange = () => update(build(+range.value));
      num.onchange = () => update(build(num.valueAsNumber));
      const block = row(label, range, num);
      block.classList.add('parameter');
      return block;
    }
    for (const k of Object.keys(Graphics.defaults[n.type]))
      if (!['colors', 'animation', 'opacity', 'path'].includes(k))
        params.append(slider(k, v[k], (x) => ({ [k]: x })));
    if (Graphics.animate.includes(n.type)) {
      const check = elem('input');
      check.type = 'checkbox';
      check.checked = !!v.animation;
      check.onchange = () =>
        update({ animation: check.checked ? Graphics.defaults[n.type].animation : null });
      const label = elem('label', 'check');
      label.append(check, '流动动画');
      params.append(label);
      if (v.animation)
        params.append(
          slider('speed', v.animation.speed, (speed) => ({ animation: { type: 'flow', speed } })),
        );
    }
    if (v.path) {
      const p = group();
      const toggle = btn(
        handles ? '收起控制点' : '编辑路径',
        () => {
          handles = !handles;
          inspect();
          if (handles && mobile()) pane('middle');
        },
        'bezier',
      );
      toggle.className = 'try';
      toggle.id = 'pathEdit';
      p.append(row(elem('h3', '', '贝塞尔路径'), elem('span', 'grow'), toggle));
      v.path.forEach((coords, i) => {
        const fields = coords.map((value, j) => {
          const input = elem('input');
          input.type = 'number';
          input.value = value;
          input.setAttribute('aria-label', 'P' + i + ' ' + (j ? 'Y' : 'X'));
          input.onchange = () => {
            const path = structuredClone(v.path);
            path[i][j] = input.valueAsNumber;
            update({ path });
          };
          return input;
        });
        p.append(row(elem('span', 'meta', 'P' + i), ...fields));
      });
      p.append(
        elem('div', 'description', 'P0 和 P3 为端点，P1 和 P2 为控制点。坐标基于 390 × 270。'),
      );
    }
    if (['mountains', 'starfield', 'lightRibbon', 'particles'].includes(v.type)) {
      const g = group();
      g.append(
        row(
          ui.number('随机种子', '', v.seed ?? 117, (x) => update({ seed: x })),
          btn('换一组', () => update({ seed: Math.floor(Math.random() * 100000) }), 'reset'),
        ),
      );
    }
    const saveBtn = btn('保存整组素材', () => openSave(layer), 'library');
    saveBtn.className = 'secondary';
    group().append(saveBtn);
    return true;
  }
  function refresh() {
    const layer = Scene.find(current, selected);
    if (!layer.nodes?.some((n) => n.id === active)) {
      active = null;
      handles = false;
    }
    const hasGraph = !!$('scene').querySelector(
      '[data-component=graphicsRender],[data-component=shaderRender],[data-component=creativeText]',
    );
    $('shaderOpen').classList.toggle(
      'isOn',
      !!$('scene').querySelector('[data-component=shaderRender]'),
    );
    $('motionBar').hidden = !hasGraph;
    $('saveH5').hidden =
      !current.interactionLayer &&
      !current.motionDirector &&
      !hasGraph &&
      !$('scene').querySelector('[data-component=imageComposer]') &&
      current.id !== 'weekly';
    $('weeklyOpen').hidden = !$('saveH5').hidden;
    $('addGraphic').hidden = !layer.nodes && layer.component !== 'sceneContainer';
    $('addGraphic').replaceChildren(icon('plus', 15), layer.nodes ? '节点' : '图形');
    $('addGraphic').title = layer.nodes ? '添加图形节点' : '在此容器新建图形';
    updateClock();
  }
  return {
    icons,
    get active() {
      return active;
    },
    reset() {
      active = null;
      handles = false;
    },
    open,
    setup,
    focus,
    addRows,
    pathOverlay,
    inspector,
    showAdd,
    refresh,
  };
})();
