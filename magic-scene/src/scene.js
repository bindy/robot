// Shared by the offline inspector and headless browser. No HTML or CSS from the scene.
const Scene = (() => {
  const groups = ['background', 'children', 'decorations'];
  const anchors = [
    'top-left',
    'top',
    'top-right',
    'left',
    'center',
    'right',
    'bottom-left',
    'bottom',
    'bottom-right',
  ];
  const types = {
    sceneContainer: [
      'children',
      'background',
      'decorations',
      'layout',
      'columns',
      'gap',
      'clip',
      'padding',
      'radius',
    ],
    text: [
      'text',
      'marks',
      'accent',
      'size',
      'tracking',
      'lineHeight',
      'weight',
      'font',
      'italic',
      'align',
      'fill',
      'padding',
      'radius',
    ],
    imageComposer: ['image', 'mask', 'fit', 'effects'],
    graphicsRender: ['nodes', 'accent', 'fit'],
    shaderRender: ['effect', ...ShaderRender.editable],
    creativeText: CreativeText.fields,
    art: ['preset', 'accent', 'fit'],
  };
  const base = [
    'id',
    'name',
    'component',
    'height',
    'width',
    'color',
    'opacity',
    'scale',
    'rotate',
    'anchor',
    'offset',
    'hidden',
    'responsive',
    'finish',
  ];
  const array = (a) => (Array.isArray(a) ? a : []);
  const plain = (a) => a !== null && typeof a === 'object' && !Array.isArray(a);
  const hex = (s) => typeof s === 'string' && /^#[a-f0-9]{6}$/i.test(s);
  const num = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  const includes =
    (...values) =>
    (v) =>
      values.includes(v);
  const bool = (v) => typeof v === 'boolean';
  const dimension = (v) =>
    num(v, 0, 4096) || v === 'auto' || (typeof v === 'string' && /^(100|[0-9]{1,2})%$/.test(v));
  const token = (v, theme) => (typeof v === 'string' && v.startsWith('$') ? theme[v.slice(1)] : v);
  function entries(node) {
    return [
      ...(node.background ? [[node.background, 'background']] : []),
      ...array(node.children).map((n) => [n, 'children']),
      ...array(node.decorations).map((n) => [n, 'decorations']),
    ];
  }
  function validate(root) {
    let textCost = 0,
      shaderCount = 0,
      graphicsCost = 0,
      imageBytes = 0,
      imageCount = 0;
    const ids = new Set(),
      theme = root?.theme === undefined ? {} : root.theme;
    function assert(ok, path) {
      if (!ok) throw Error('配置无效 · ' + path);
    }
    assert(
      plain(root) && root.component === 'sceneContainer' && root.version === 1,
      '根节点需要 sceneContainer 和 version: 1',
    );
    assert(plain(theme) && Object.keys(theme).length <= 32, 'theme');
    for (const [k, v] of Object.entries(theme))
      assert(/^[a-zA-Z][\w-]{0,40}$/.test(k) && hex(v), 'theme.' + k);
    const color = (v) => hex(token(v, theme));
    const checks = {
      finish: (v) => typeof v === 'string' && Object.hasOwn(finishes, v),
      designWidth: (v) => num(v, 240, 1440),
      name: (v) => typeof v === 'string' && v.length <= 80,
      width: dimension,
      height: dimension,
      hidden: bool,
      clip: bool,
      italic: bool,
      color,
      fill: color,
      accent: color,
      anchor: includes(...anchors),
      opacity: (v) => num(v, 0, 1),
      rotate: (v) => num(v, -360, 360),
      scale: (v) => num(v, 0.05, 5),
      gap: (v) => num(v, 0, 512),
      radius: (v) => num(v, 0, 512),
      offset: (v) => array(v).length === 2 && v.every((n) => num(n, -4096, 4096)),
      padding: (v) => [1, 2, 4].includes(array(v).length) && v.every((n) => num(n, 0, 512)),
      columns: (v) => Number.isInteger(v) && num(v, 1, 12),
      layout: includes('vertical', 'horizontal', 'grid', 'free'),
      size: (v) => num(v, 6, 256),
      weight: (v) => num(v, 100, 900),
      tracking: (v) => num(v, -10, 40),
      lineHeight: (v) => num(v, 0.8, 4),
      marks: InlineMarks.valid,
      text: (v) => typeof v === 'string' && v.length <= 5000,
      font: includes('sans', 'serif'),
      align: includes('left', 'center', 'right'),
      preset: (v) => includes('mountains', 'contours')(v) || visualPresets.has(v),
      fit: includes('cover', 'stretch', 'contain'),
    };
    function visit(n, path, depth) {
      assert(plain(n) && depth <= 12 && ids.size < 150, path + ' 结构、深度或节点数');
      assert(
        typeof n.id === 'string' && /^[\w-]{1,64}$/.test(n.id) && !ids.has(n.id),
        path + ' 需要唯一 id',
      );
      ids.add(n.id);
      assert(
        typeof n.component === 'string' && Object.hasOwn(types, n.component),
        n.id + '.component',
      );
      const allowed = [
        ...base,
        ...types[n.component],
        ...(depth ? [] : ['version', 'theme', 'designWidth', 'motionDirector', 'interactionLayer']),
      ];
      function fields(obj, override = false) {
        for (const [k, v] of Object.entries(obj)) {
          if (override && ['min', 'max'].includes(k)) continue;
          if (depth === 0)
            assert(
              !['anchor', 'offset', 'scale', 'rotate', 'width', 'hidden'].includes(k),
              '根节点由画布控制 ' + k,
            );
          assert(
            allowed.includes(k) && (!override || Object.hasOwn(checks, k)),
            n.id + '.' + k + ' 不支持',
          );
          if (Object.hasOwn(checks, k)) assert(checks[k](v), n.id + '.' + k);
        }
      }
      fields(n);
      if (n.component === 'text') assert('text' in n, n.id + '.text');
      if (n.component === 'imageComposer') {
        imageBytes += Composer.validate(n);
        assert(
          ++imageCount <= 32 && imageBytes <= 3600000,
          '图片总量超限，请减少图片图层或缩小图片',
        );
      }
      if (n.component === 'shaderRender') {
        ShaderRender.validate(n);
        assert(++shaderCount <= 6, '特效图层最多 6 个');
      }
      if (n.component === 'graphicsRender') {
        graphicsCost += Graphics.validate(n.nodes, n.id);
        assert(graphicsCost <= 320, '图形绘制量超限，请减少粒子、细丝或图层数量');
      }
      if (n.component === 'art') assert('preset' in n, n.id + '.preset');
      if (n.responsive !== undefined) {
        assert(Array.isArray(n.responsive) && n.responsive.length <= 12, n.id + '.responsive');
        for (const r of n.responsive) {
          assert(
            plain(r) && num(r.min, 0, 4096) && (r.max === undefined || num(r.max, r.min, 4096)),
            n.id + '.responsive 范围',
          );
          fields(r, true);
        }
      }
      if (n.component === 'creativeText') {
        const costs = [CreativeText.validate(n)];
        for (const r of n.responsive || [])
          if ('text' in r) costs.push(CreativeText.validate({ ...n, text: r.text }));
        textCost += Math.max(...costs);
        assert(textCost <= 500, '艺术字总量超过 500 个字符');
      }
      for (const k of ['children', 'decorations'])
        if (k in n) assert(Array.isArray(n[k]), n.id + '.' + k);
      if ('background' in n) assert(plain(n.background), n.id + '.background');
      for (const [child, role] of entries(n)) visit(child, n.id + '.' + role, depth + 1);
    }
    visit(root, 'scene', 0);
    if ('interactionLayer' in root) InteractionLayer.validate(root.interactionLayer, root);
    if ('motionDirector' in root) MotionDirector.validate(root.motionDirector, ids, root.id);

    return root;
  }
  function walk(node, fn, depth = 0, role = 'root') {
    fn(node, depth, role);
    for (const [child, key] of entries(node)) walk(child, fn, depth + 1, key);
  }
  function find(scene, id) {
    let found;
    walk(scene, (n) => {
      if (n.id === id) found = n;
    });
    if (!found) throw Error('找不到图层 ' + id);
    return found;
  }
  function patch(scene, id, changes) {
    validate(scene);
    if (!plain(changes)) throw Error('changes 需要对象');
    const next = structuredClone(scene),
      node = find(next, id);
    for (const [k, v] of Object.entries(changes)) {
      if (
        [...groups, 'id', 'component', 'version', '__proto__', 'constructor', 'prototype'].includes(
          k,
        )
      )
        throw Error('不可局部修改 ' + k);
      if (v === null) delete node[k];
      else node[k] = structuredClone(v);
    }
    return validate(next);
  }
  function resolved(node, w) {
    const n = { ...node };
    for (const { min, max = Infinity, ...fields } of node.responsive || [])
      if (w >= min && w <= max) Object.assign(n, fields);
    return n;
  }
  const px = (v) => (typeof v === 'number' ? v + 'px' : v);
  function render(host, scene, width, renderArt) {
    validate(scene);
    if (!num(width, 240, 1440)) throw Error('画布宽度应为 240–1440');
    const theme = scene.theme || {},
      paint = [];
    function build(node, role, parent) {
      const n = resolved(node, width);
      if (n.hidden) return null;
      const el = document.createElement('div'),
        s = el.style;
      el.dataset.id = n.id;
      el.dataset.role = role;
      el.dataset.component = n.component;
      const bg = role === 'background',
        deco = role === 'decorations',
        floating = bg || deco || n.anchor || parent?.layout === 'free';
      const root = role === 'root';
      Object.assign(s, {
        boxSizing: 'border-box',
        position: floating ? 'absolute' : 'relative',
        isolation: 'isolate',
        flexShrink: 0,
        minWidth: 0,
        width: root ? '100%' : px(n.width ?? 'auto'),
        height: px(n.height ?? 'auto'),
        opacity: n.opacity ?? 1,
        borderRadius: px(n.radius || 0),
        padding: (n.padding || [0]).map(px).join(' '),
        zIndex: bg ? 0 : deco ? 2 : 1,
        pointerEvents: bg || deco ? 'none' : 'auto',
      });
      let shift = '';
      if (bg) Object.assign(s, { inset: '0', width: '100%', height: '100%' });
      else if (floating) {
        const i = anchors.indexOf(n.anchor || 'top-left'),
          x = (i % 3) * 50,
          y = Math.floor(i / 3) * 50,
          [dx, dy] = n.offset || [0, 0];
        s.left = 'calc(' + x + '% + ' + dx + 'px)';
        s.top = 'calc(' + y + '% + ' + dy + 'px)';
        shift = 'translate(-' + x + '%,-' + y + '%) ';
        if (n.width === undefined) s.width = 'max-content';
      } else if (parent?.layout === 'horizontal' && n.width === undefined) s.flex = '1 1 0px';
      if (shift || n.rotate || n.scale)
        s.transform = shift + 'rotate(' + (n.rotate || 0) + 'deg) scale(' + (n.scale || 1) + ')';
      const color = token(n.color, theme);
      if (n.component === 'sceneContainer') {
        Object.assign(s, {
          display: n.layout === 'grid' ? 'grid' : 'flex',
          flexDirection: n.layout === 'horizontal' ? 'row' : 'column',
          gridTemplateColumns: 'repeat(' + (n.columns || 2) + ', minmax(0, 1fr))',
          gap: px(n.gap || 0),
          backgroundColor: color || 'transparent',
          overflow: n.clip ? 'hidden' : 'visible',
        });
        for (const [child, key] of entries(n)) {
          const c = build(child, key, n);
          if (c) el.append(c);
        }
      } else if (n.component === 'text') {
        Object.assign(s, {
          fontFamily:
            n.font === 'serif'
              ? 'Georgia,"Times New Roman","Noto Serif CJK SC",serif'
              : 'Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif',
          fontSize: px(n.size || 16),
          fontWeight: n.weight || 400,
          fontStyle: n.italic ? 'italic' : 'normal',
          lineHeight: String(n.lineHeight || 1.5),
          letterSpacing: px(n.tracking || 0),
          textAlign: n.align || 'left',
          backgroundColor: token(n.fill, theme) || 'transparent',
          color: color || '#111111',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          overflow: 'hidden',
        });
        InlineMarks.render(el, n.text, n.marks, token(n.accent, theme));
      } else {
        if (!bg && (n.height === undefined || n.height === 'auto')) s.height = '180px';
        if (floating && !bg && !n.width) s.width = '180px';
        paint.push(() =>
          renderArt(el, { ...n, color, accent: token(n.accent, theme) }, 12000000 / paint.length),
        );
      }
      if (n.finish) Object.assign(s, finishes[n.finish]);
      if (root && n.designWidth) {
        s.width = px(n.designWidth);
        s.zoom = String(width / n.designWidth);
      }
      return el;
    }
    host.style.width = px(width);
    const root = build(scene, 'root');
    if (!root) throw Error('根节点在此宽度下不可隐藏');
    host.replaceChildren(root);
    for (const f of paint) f();
    ShaderRender.wire(root);
    if (scene.interactionLayer) InteractionLayer.paint(host, scene.interactionLayer);
    return root;
  }
  function measure(host) {
    const base = host.getBoundingClientRect(),
      ratio = base.width / host.offsetWidth;
    const round = (n) => Math.round(n * 100) / 100;
    const rows = [],
      issues = [],
      byId = new Map();
    for (const e of host.querySelectorAll('[data-id]')) {
      if (e.closest('[data-interaction-hidden]')) continue;
      const { id, role, component } = e.dataset,
        b = e.getBoundingClientRect(),
        style = getComputedStyle(e);
      const row = {
        id,
        role,
        component,
        parent: e.parentElement.dataset.id ?? null,
        x: round((b.x - base.x) / ratio),
        y: round((b.y - base.y) / ratio),
        width: round(b.width / ratio),
        height: round(b.height / ratio),
      };
      if (component === 'creativeText') {
        const info = e.querySelector('canvas')?.typeInfo;
        if (info) {
          row.typography = info;
          row.fontSize = round(
            info.fontSize * (parseFloat(getComputedStyle(host.firstElementChild).zoom) || 1),
          );
          row.weight = info.weight;
          if (info.clipped) issues.push({ type: 'text-clipped', id });
        }
      }
      if (component === 'text')
        Object.assign(row, {
          fontSize: parseFloat(style.fontSize),
          weight: Number(style.fontWeight),
          color: style.color,
        });
      const { x, y, width: w, height: h } = row;
      if (
        component === 'text' &&
        (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)
      )
        issues.push({ type: 'text-clipped', id });
      if (!h || !w) issues.push({ type: 'empty', id });
      if (role === 'children') {
        const p = byId.get(row.parent);
        if (x < p.x - 1 || y < p.y - 1 || x + w > p.x + p.width + 1 || y + h > p.y + p.height + 1)
          issues.push({ type: 'outside', id, parent: p.id });
        for (const a of rows)
          if (
            a.parent === p.id &&
            a.role === 'children' &&
            Math.min(x + w, a.x + a.width) - Math.max(x, a.x) > 1 &&
            Math.min(y + h, a.y + a.height) - Math.max(y, a.y) > 1
          )
            issues.push({ type: 'overlap', id, other: a.id });
      }
      rows.push(row);
      byId.set(id, row);
    }
    return { layers: rows, issues };
  }
  return { validate, entries, walk, find, patch, resolved, render, measure, anchors, token };
})();
