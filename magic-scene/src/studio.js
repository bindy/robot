const $ = (id) => document.getElementById(id);
const symbols = {
  creativeText: 'M3 9V5h14v4M10 5v14M6 19h8M19 11l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  shaderRender: 'M3 7C10 0 14 14 21 7M3 12C10 5 14 19 21 12M3 17C10 10 14 24 21 17',
  pointer: 'M5 3l15 11-7 .5L10 21zM4 12l-2 1m10-9 1-2M18 7l2-1',
  director: 'M3 5h18v6H3zM3 15h11v5H3zM17 15l5 2.5-5 2.5z',
  compare: 'M12 2v20M9 5H3v14h6M15 5h6v14h-6M15 9h6m-6 4h6m-6 4h6',
  imageComposer: 'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 9a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  graphicsRender: 'M12 2 2 7 12 12 22 7Z M2 12 12 17 22 12M2 17 12 22 22 17',
  library: 'M3 3h7v7H3zM14 10l4-7 4 7zM3 14h7v7H3zM21 17.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  back: 'M20 12H4m7-7-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  heart: 'M12 21S2 15 2 8.5C2 3 8 1 12 6c4-5 10-3 10 2.5C22 15 12 21 12 21Z',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
  undo: 'M4 5v6h6 M4 11q4-6 10-4a8 8 0 0 1 5 12',
  redo: 'M20 5v6h-6 M20 11q-4-6-10-4a8 8 0 0 0-5 12',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  fold: 'M6 3l6 6 6-6M6 21l6-6 6 6',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  fit: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 19h2',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  tune: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 5h4v4H9zM13 15h4v4h-4z',
  sceneContainer: 'M7 2v20M17 2v20M2 7h20M2 17h20',
  text: 'M4 7V4h16v3M12 4v16M8 20h8',
  art: 'M3 3h18v18H3zM3 18l6-7 4 4 3-3 5 5M16 7a1.5 1.5 0 1 0 .1 0',
  eye: 'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  off: 'M2 2l20 20M9 5q7-2 13 7l-3 4M15 19q-7 2-13-7l4-5',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  up: 'M6 15l6-6 6 6',
  ok: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  warning: 'M12 3 1 21h22zM12 9v5m0 3v.2',
  vertical: 'M12 3v18m-6-6 6 6 6-6',
  horizontal: 'M3 12h18m-6-6 6 6-6 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  free: 'M4 10V4h6M14 4h6v6M4 14v6h6m4 0h6v-6M9 9h6v6H9z',
  expand: 'M5 9V4h5m4 16h5v-5M5 4l14 16',
  lines: 'M3 5h18M3 10h12M3 15h18M3 20h10',
};
Object.assign(symbols, drawingUI.icons);
function icon(k, size = 17) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, v] of Object.entries({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    stroke: 'currentColor',
    'stroke-width': 1.75,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    fill: 'none',
    'aria-hidden': 'true',
  }))
    svg.setAttribute(key, v);
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', symbols[k]);
  svg.append(path);
  return svg;
}
function elem(tag, cl = '', txt = '') {
  const el = document.createElement(tag);
  el.className = cl;
  el.textContent = txt;
  return el;
}
function btn(txt, fn, symbol, tip = txt) {
  const b = elem('button', '', txt);
  b.onclick = fn;
  b.title = tip;
  if (symbol) b.prepend(icon(symbol, 15));
  return b;
}
document.querySelectorAll('[data-icon]').forEach((el) => el.prepend(icon(el.dataset.icon)));
let current = demo,
  selected = demo.id,
  width = 390,
  zoom = null,
  report,
  timer,
  dirty = false;
const past = [],
  future = [],
  folded = new Set();
const mobile = () => matchMedia('(max-width:880px)').matches;
function pane(key) {
  for (const b of document.querySelectorAll('nav button')) {
    b.classList.toggle('active', b.dataset.pane === key);
    $(b.dataset.pane).classList.toggle('open', b.dataset.pane === key);
  }
}
pane('middle');
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => pane(b.dataset.pane)));
function toast(msg) {
  clearTimeout(timer);
  $('toast').textContent = msg;
  $('toast').hidden = false;
  timer = setTimeout(() => ($('toast').hidden = true), 2400);
}
function select(id) {
  if (interactionUI.editing) return interactionUI.layer(id);
  if (directorUI.editing) return directorUI.layer(id);
  drawingUI.reset();
  selected = id;
  tab(false);
  tree();
  inspect();
  outline();
  if (mobile()) pane('right');
}
function show(id) {
  if (interactionUI.playing) id = null;
  const box = report.layers.find((r) => r.id === id);
  $('outline').hidden = !box;
  if (box) {
    const k = parseFloat($('frame').style.width) / width;
    Object.assign($('outline').style, {
      left: box.x * k + 'px',
      top: box.y * k + 'px',
      width: box.width * k + 'px',
      height: box.height * k + 'px',
    });
  }
}
function outline() {
  if (directorUI.editing) {
    $('outline').hidden = true;
    return;
  }
  show(selected === current.id ? null : selected);
}
function tree() {
  const root = $('tree');
  root.replaceChildren();
  let count = 0;
  Scene.walk(current, (n) => (count += 1 + (n.nodes?.length || 0)));
  $('count').textContent = count;
  function add(n, depth, role) {
    const list = Scene.entries(n),
      open = !folded.has(n.id);
    const row = elem(
      'div',
      'item' +
        (selected === n.id && !drawingUI.active ? ' selected' : '') +
        (n.hidden ? ' off' : ''),
    );
    row.dataset.layer = n.id;
    row.style.paddingLeft = 4 + depth * 14 + 'px';
    row.tabIndex = 0;
    row.title = n.id + ({ background: ' · 背景', decorations: ' · 装饰' }[role] || '');
    row.onclick = () => select(n.id);
    row.onkeydown = (e) => {
      if (e.target === row && e.key === 'Enter') select(n.id);
    };
    row.onmouseenter = () => show(n.id);
    row.onmouseleave = outline;
    row.append(
      list.length || n.nodes
        ? btn(
            '',
            (e) => {
              e.stopPropagation();
              open ? folded.add(n.id) : folded.delete(n.id);
              tree();
            },
            open ? 'down' : 'right',
            open ? '折叠' : '展开',
          )
        : elem('span', 'spacer'),
    );
    const mark = elem('span', 'ico');
    mark.append(icon(n.component, 16));
    row.append(mark, elem('span', 'label', n.name || n.id));
    if (depth) {
      const eye = btn(
        '',
        (e) => {
          e.stopPropagation();
          change({ hidden: !n.hidden }, n.id);
        },
        n.hidden ? 'off' : 'eye',
        n.hidden ? '显示' : '隐藏',
      );
      eye.className = 'eye';
      row.append(eye);
    }
    root.append(row);
    if (open && n.nodes) drawingUI.addRows(root, n, depth);
    if (open) for (const [child, key] of list) add(child, depth + 1, key);
  }
  add(current, 0);
}
$('fold').onclick = () => {
  if (folded.size) folded.clear();
  else
    Scene.walk(current, (n) => {
      if (Scene.entries(n).length || n.nodes) folded.add(n.id);
    });
  $('fold').title = folded.size ? '展开所有分组' : '折叠所有分组';
  tree();
};
function fit() {
  const stage = $('stage'),
    frame = $('frame'),
    h = report.layers[0].height;
  if (!stage.clientWidth) return;
  const k =
    zoom ??
    Math.min(
      1,
      (stage.clientWidth - (mobile() ? 24 : 56)) / width,
      current.id === 'dividend' || current.motionDirector?.trigger === 'scroll'
        ? 1
        : (stage.clientHeight - (mobile() ? 66 : 84)) / Math.max(1, h),
    );
  const factor = Math.max(0.05, k);
  $('zoom').textContent = Math.round(factor * 100) + '%';
  $('scene').style.transform = 'scale(' + factor + ')';
  frame.style.width = width * factor + 'px';
  frame.style.height = h * factor + 'px';
  $('caption').textContent = width + ' × ' + Math.round(h) + ' px';
  outline();
}
new ResizeObserver(fit).observe($('stage'));
$('zoom').onclick = () => {
  zoom = zoom === 1 ? null : 1;
  fit();
};
$('fit').onclick = () => {
  zoom = null;
  fit();
};
for (const [id, dir] of [
  ['minus', -1],
  ['plus', 1],
])
  $(id).onclick = () => {
    zoom = Math.min(2, Math.max(0.1, parseInt($('zoom').textContent) / 100 + dir * 0.1));
    fit();
  };
$('width').onchange = () => {
  width = Number($('width').value);
  zoom = null;
  redraw();
};
$('scene').onclick = (e) => {
  if (interactionUI.playing) return;
  const el = e.target.closest('[data-id]');
  if (el) select(el.dataset.id);
};
$('check').onclick = () => {
  $('issues').hidden = !$('issues').hidden;
  diagnose();
};
function diagnose() {
  const count = report.issues.length;
  $('diagnostics').classList.toggle('warning', !!count);
  $('health').replaceChildren(icon(count ? 'warning' : 'ok'));
  $('healthText').textContent = count ? count + ' 项提示' : '通过';
  $('chev').replaceChildren(icon($('issues').hidden ? 'up' : 'down', 14));
  $('issues').replaceChildren();
  for (const issue of report.issues.slice(0, 60)) {
    const name = (id) => Scene.find(current, id).name || id;
    const msg = {
      empty: '尺寸为零',
      outside: '超出父容器',
      'text-clipped': '文字被裁切',
      overlap: issue.other ? '与「' + name(issue.other) + '」重叠' : '',
    }[issue.type];
    $('issues').append(btn('「' + name(issue.id) + '」' + msg, () => select(issue.id)));
  }
  $('issues').append(
    elem('div', '', '检查可见内容层的同级矩形重叠、越界、零尺寸及截字。背景和装饰允许叠放。'),
  );
}
function inspect() {
  const panel = $('inspector'),
    n = Scene.find(current, selected),
    box = report.layers.find((r) => r.id === selected);
  panel.replaceChildren();
  drawingUI.pathOverlay();
  composerUI.refresh(n, box);
  const group = (title) => {
    const g = elem('div', 'group');
    if (title) g.append(elem('h3', '', title));
    panel.append(g);
    return g;
  };
  const row = (...items) => {
    const r = elem('div', 'row');
    r.append(...items);
    return r;
  };
  const field = (name, input) => {
    const l = elem('label', '', name);
    l.append(input);
    return l;
  };
  const number = (label, key, def, fn, step = 1) => {
    const t = elem('input');
    t.type = 'number';
    t.value = def ?? '';
    t.step = step;
    t.placeholder = '自动';
    t.onchange = () =>
      fn ? fn(t.valueAsNumber) : change({ [key]: t.value === '' ? null : t.valueAsNumber });
    return field(label, t);
  };
  const choose = (label, key, options, val) => {
    const s = elem('select');
    for (const [v, name] of options) s.add(new Option(name, v));
    s.value = val;
    s.onchange = () => change({ [key]: s.value || null });
    return field(label, s);
  };
  const pick = (label, value, fn) => {
    const t = elem('input', 'swatch');
    t.type = 'color';
    t.value = value;
    t.title = label;
    t.setAttribute('aria-label', label);
    t.onchange = () => fn(t.value);
    return row(
      t,
      elem('span', '', label),
      elem('span', 'grow'),
      elem('span', 'token', value.toUpperCase()),
    );
  };
  if (interactionUI.editing) {
    interactionUI.inspector(n, { group, row, field });
    return;
  }
  if (directorUI.editing) {
    directorUI.inspector(n, { group, row, field });
    return;
  }
  if (n.nodes && drawingUI.inspector(n, { group, row, field, number })) return;
  const g = group(),
    mark = elem('div', 'nodeicon');
  mark.append(icon(n.component, 20));
  const title = elem('div');
  title.style.minWidth = 0;
  title.append(elem('div', 'titleText', n.name || n.id), elem('div', 'meta', n.component));
  const storeLayer = btn('存为素材', () => openSave(n), null, '将当前图层及其子图层保存到素材库');
  storeLayer.className = 'storeLayer';
  g.append(row(mark, title, elem('span', 'grow'), storeLayer));
  const num = (x) => Math.round(x);
  if (box)
    g.append(
      elem(
        'div',
        'meta',
        'X ' +
          num(box.x) +
          '　Y ' +
          num(box.y) +
          '　 W ' +
          num(box.width) +
          '　H ' +
          num(box.height),
      ),
    );
  else g.append(elem('div', 'description', '当前图层或上级已隐藏'));
  if (n.responsive?.some((r) => r.min <= width && width <= (r.max ?? Infinity)))
    g.append(elem('div', 'description', '当前宽度命中响应式规则。下方编辑基础值，覆盖值见 JSON。'));
  if (n === current && current.id === 'dividend') articleUI.chapterLinks(group);
  if (n === current && current.id === 'weekly') {
    const animated = report.layers.some(
      (layer) => layer.id === 'wake2' && layer.component === 'graphicsRender',
    );
    const swap = btn(
      animated ? '载入原版周报' : '载入流光版周报',
      () => openWeekly(animated ? weeklyScene : motionScene),
      'layers',
    );
    swap.className = 'try';
    g.append(swap);
    const compose = btn(
      '编辑合成版周报',
      () => composerUI.open(composedWeekly, 'horse'),
      'imageComposer',
    );
    compose.className = 'secondary';
    g.append(compose);
  }
  if (n.component === 'creativeText')
    typeUI.inspector(n, { group, row, field, number, choose, pick });
  if (n.component === 'shaderRender') shaderUI.inspector(n, { group, row, field });
  if (n.component === 'imageComposer') composerUI.inspect(n, { group, row, field, choose, pick });
  if (n.component === 'text') {
    const c = group('文字');
    const area = elem('textarea');
    area.value = n.text;
    area.setAttribute('aria-label', '文字内容');
    area.onchange = () => change({ text: area.value });
    c.append(
      area,
      row(
        number('字号', 'size', n.size || 16),
        number('字重', 'weight', n.weight || 400, null, 100),
      ),
      row(
        number('行高', 'lineHeight', n.lineHeight || 1.5, null, 0.05),
        number('字距', 'tracking', n.tracking || 0),
      ),
    );
    articleUI.marks(n, { group, row, pick }, area);
  }
  if (n.component === 'sceneContainer') {
    const addPhoto = btn('添加图片图层', () => composerUI.add(n), 'imageComposer');
    addPhoto.className = 'secondary';
    addPhoto.id = 'addPhoto';
    const addShader = btn('添加特效图层', () => shaderUI.add(n), 'shaderRender');
    addShader.className = 'secondary';
    addShader.id = 'addShader';
    const addType = btn('添加艺术字', () => typeUI.add(n), 'creativeText');
    addType.className = 'secondary';
    addType.id = 'addType';
    g.append(addPhoto, addShader, addType);
    const l = group('自动布局'),
      modes = elem('div', 'layout');
    for (const [key, label] of Object.entries({
      vertical: '纵向',
      horizontal: '横向',
      grid: '网格',
      free: '自由',
    })) {
      const b = btn(label, () => change({ layout: key }), key);
      if (key === (n.layout || 'vertical')) b.className = 'active';
      modes.append(b);
    }
    l.append(modes);
    const p = n.padding || [0],
      pads = [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]];
    l.append(
      row(
        number('间距', 'gap', n.gap || 0),
        n.layout === 'grid'
          ? number('列数', 'columns', n.columns || 2)
          : number('圆角', 'radius', n.radius || 0),
      ),
    );
    l.append(
      row(
        ...['上', '右', '下', '左'].map((key, i) =>
          number(key + ' 内距', '', pads[i], (v) =>
            change({ padding: pads.map((x, j) => (i === j ? v : x)) }),
          ),
        ),
      ),
    );
    const clip = elem('input');
    clip.type = 'checkbox';
    clip.checked = !!n.clip;
    clip.onchange = () => change({ clip: clip.checked });
    const label = elem('label', 'check');
    label.append(clip, '裁剪超出部分');
    l.append(label);
    if (n.layout === 'free')
      l.append(elem('div', 'description', '自由布局需要指定容器高度，再为子项设置锚点和偏移。'));
  }
  if (n === current && current.theme) {
    const colors = group('主题色');
    for (const [key, v] of Object.entries(n.theme)) {
      colors.append(
        pick(
          { ink: '深色', paper: '底色', accent: '强调色', text: '文字色' }[key] || key,
          v,
          (color) => change({ theme: { ...n.theme, [key]: color } }),
        ),
      );
    }
  }
  if (
    n === current &&
    current.id === 'page' &&
    current.name === demo.name &&
    report.layers.some((r) => r.id === 'copy' && r.component === 'text')
  ) {
    const short = Scene.find(demo, 'copy').text,
      long =
        short +
        '\n\n站在山脚，我们只看得见眼前的坡度。登上山脊再回望，才会发现一路上有多少次上升和回落。做投资决策前，先想清楚这笔钱何时要用，以及自己能够承受多大的波动。',
      isLong = Scene.find(current, 'copy').text === long;
    const b = btn(
      isLong ? '恢复示例短文案' : '切换长文案',
      () => {
        change({ text: isLong ? short : long }, 'copy');
        pane('middle');
      },
      'lines',
    );
    b.className = 'try';
    g.append(b);
  }
  if (n.nodes) {
    const button = btn('添加图形节点', () => drawingUI.showAdd(n), 'plus');
    button.className = 'try';
    g.append(button);
  }
  if (n.component === 'art' || n.nodes) {
    const media = group('素材');
    if (n.accent)
      media.append(
        pick('强调色', Scene.token(n.accent, current.theme || {}), (accent) => change({ accent })),
      );
    media.append(
      choose(
        '适配方式',
        'fit',
        [
          ['stretch', '拉伸'],
          ['contain', '完整显示'],
          ['cover', '裁剪铺满'],
        ],
        n.fit || 'stretch',
      ),
    );
  }
  const geom = group('尺寸与变换');
  geom.append(
    row(
      ...(n === current ? ['height'] : ['width', 'height']).map((k) => {
        const t = elem('input');
        t.value = n[k] ?? 'auto';
        t.onchange = () => change({ [k]: isNaN(Number(t.value)) ? t.value : Number(t.value) });
        return field(k === 'width' ? '宽度' : '高度', t);
      }),
    ),
  );
  if (n !== current) {
    geom.append(
      row(
        number('旋转 °', 'rotate', n.rotate || 0),
        number('缩放', 'scale', n.scale || 1, null, 0.1),
      ),
      number('不透明度', 'opacity', n.opacity ?? 1, null, 0.05),
    );
    const names = [
      '左上',
      '顶部居中',
      '右上',
      '左侧居中',
      '居中',
      '右侧居中',
      '左下',
      '底部居中',
      '右下',
    ];
    geom.append(
      choose(
        '父容器锚点',
        'anchor',
        [['', '跟随布局'], ...Scene.anchors.map((k, i) => [k, names[i]])],
        n.anchor || '',
      ),
    );
    if (
      n.anchor ||
      box?.role === 'decorations' ||
      (box?.parent && Scene.resolved(Scene.find(current, box.parent), width).layout === 'free')
    )
      geom.append(
        row(
          ...['X 偏移', 'Y 偏移'].map((k, i) =>
            number(k, '', n.offset?.[i] || 0, (v) => {
              const offset = [...(n.offset || [0, 0])];
              offset[i] = v;
              change({ offset });
            }),
          ),
        ),
      );
    if (n.color)
      geom.append(
        pick('图层颜色', Scene.token(n.color, current.theme || {}), (color) => change({ color })),
      );
  }
}
function redraw() {
  $('saveH5').hidden = current.id !== 'weekly';
  $('weeklyOpen').hidden = current.id === 'weekly';
  $('device').replaceChildren(icon(width < 640 ? 'phone' : 'free'));
  $('scene').style.transform = 'none';
  Scene.render($('scene'), current, width, renderArt);
  report = Scene.measure($('scene'));
  if (!report.layers.some((r) => r.id === selected)) {
    try {
      Scene.find(current, selected);
    } catch {
      selected = current.id;
    }
  }
  drawingUI.refresh();
  articleUI.refresh();
  directorUI.refresh();
  interactionUI.refresh();
  fit();
  tree();
  inspect();
  diagnose();
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  if (!dirty) $('source').value = JSON.stringify(current, null, 2);
}
function save(next) {
  if (dirty) throw Error('请先应用或放弃 JSON 草稿');
  Scene.validate(next);
  past.push(current);
  if (past.length > 50) past.shift();
  future.length = 0;
  current = next;
  redraw();
}
function change(patch, id = selected) {
  try {
    save(Scene.patch(current, id, patch));
  } catch (e) {
    toast(e.message);
    inspect();
  }
}
function historyStep(from, to) {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  if (!from.length) return;
  to.push(current);
  current = from.pop();
  redraw();
}
$('undo').onclick = () => historyStep(past, future);
$('redo').onclick = () => historyStep(future, past);
document.onkeydown = (e) => {
  if (document.querySelector('dialog[open]') || !$('library').hidden || !$('typeLab').hidden)
    return;
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === 'z' &&
    !e.target.matches('input,textarea')
  ) {
    e.preventDefault();
    $(e.shiftKey ? 'redo' : 'undo').click();
  }
};
$('reset').onclick = () => {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  if (current.id === 'dividend') return articleUI.open();
  if (current.id === 'typePoster') return typeUI.open();
  if (
    current.id === 'weekly' &&
    current.children?.[0]?.children?.some((n) => n.id === 'title' && n.component === 'creativeText')
  )
    return typeUI.weekly();
  if (current.id === 'spectra') return shaderUI.open();
  if (current.id === 'weekly' && current.children?.[0]?.background?.id === 'shaderSky')
    return shaderUI.weekly();
  if (current.id === 'treasure') return interactionUI.open();
  if (current.motionDirector && current.id === 'weekly') return directorUI.open();
  if (current.motionDirector && current.id === 'solar') return directorUI.open(solarDirector);
  if (current.id === 'solar') return composerUI.open();
  if (current.id === 'tideScene') {
    drawingUI.open();
    toast('已重置图形，可撤销');
    return;
  }
  selected = demo.id;
  folded.clear();
  zoom = null;
  save(demo);
  toast('已重置示例，可撤销');
};
function tab(json) {
  interactionUI.leave();
  directorUI.leave();
  $('inspector').hidden = json;
  $('editor').hidden = !json;
  $('properties').classList.toggle('active', !json);
  $('json').classList.toggle('active', json);
}
$('json').onclick = () => tab(true);
$('properties').onclick = () => {
  tab(false);
  inspect();
  outline();
};
$('source').oninput = () => {
  dirty = true;
  $('json').lastChild.textContent = 'JSON *';
};
function clean() {
  dirty = false;
  $('error').textContent = '';
  $('json').lastChild.textContent = 'JSON';
}
$('apply').onclick = async () => {
  try {
    const draft = $('source').value;
    const s = Scene.validate(JSON.parse(draft));
    await composerUI.verify(s);
    if ($('source').value !== draft) return;
    clean();
    selected = s.id;
    folded.clear();
    save(s);
    pane('middle');
    toast('配置已应用');
  } catch (e) {
    $('error').textContent = e.message;
  }
};
$('discard').onclick = () => {
  clean();
  $('source').value = JSON.stringify(current, null, 2);
};
$('export').onclick = () => {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  const a = elem('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' }),
  );
  a.download = current.id + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
redraw();
