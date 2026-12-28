// The browser and stdio server use the same validation, search, and placement rules.
const Library = (() => {
  const roles = ['decorations', 'children', 'background'];
  const categories = ['金融', '节日', '科技', '装饰', '材质', '自定义'];
  const color = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
  const slots = ['color', 'accent', 'fill'];
  const bounded = (v, n) => typeof v === 'string' && v.trim() && v.length <= n;
  const key = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  function validate(a) {
    const ok = (v, k) => {
      if (!v) throw Error('素材无效 · ' + k);
    };
    ok(
      a &&
        typeof a === 'object' &&
        typeof a.assetId === 'string' &&
        /^[a-zA-Z0-9_-]{1,50}$/.test(a.assetId),
      'assetId',
    );
    ok(bounded(a.name, 60) && categories.includes(a.category), '名称或分类');
    ok(Array.isArray(a.tags) && a.tags.length <= 24 && a.tags.every((t) => bounded(t, 40)), '标签');
    ok(
      color(a.previewColor) &&
        Array.isArray(a.palettes) &&
        a.palettes.length <= 10 &&
        a.palettes.every(
          (p) =>
            Array.isArray(p) &&
            p.length >= 1 &&
            p.length <= (a.renderer === 'shaderRender' ? 4 : 3) &&
            p.every(color),
        ),
      '配色',
    );
    ok(Scene.anchors.includes(a.anchor) && roles.includes(a.role), '锚点或位置');
    ok(a.source && typeof a.source === 'object' && a.renderer === a.source.component, 'renderer');
    ok(
      !('anchor' in a.source || 'offset' in a.source || 'hidden' in a.source),
      '源节点不能设置位置或隐藏',
    );
    ok(
      Array.isArray(a.editable) &&
        new Set(a.editable).size === a.editable.length &&
        a.editable.every(
          (k) =>
            ['scale', 'rotate', 'opacity'].includes(k) ||
            (a.renderer === 'shaderRender' && ShaderRender.editable.includes(k)) ||
            (a.renderer === 'creativeText' && CreativeText.fields.includes(k)) ||
            (slots.includes(k) && color(a.source[k])),
        ),
      'editable',
    );
    const test = {
      version: 1,
      id: '_asset_validation',
      component: 'sceneContainer',
      children: [a.source],
    };
    // Keep the test wrapper ID distinct from every existing ID.
    let index = 0;
    const raw = JSON.stringify(a.source);
    while (raw.includes('"' + test.id + '"')) test.id = '_asset_validation' + ++index;
    Scene.validate(test);
    return a;
  }
  function catalog(rows) {
    const seen = new Set();
    for (const row of rows) {
      validate(row);
      if (seen.has(row.assetId)) throw Error('素材编号重复 · ' + row.assetId);
      seen.add(row.assetId);
    }
    return rows;
  }
  function search(rows, query = '', category = '') {
    const tokens = key(query).split(' ').filter(Boolean);
    const matches = [];
    for (const a of rows) {
      if (category && category !== a.category) continue;
      const title = key(a.name),
        tags = a.tags.map(key),
        all = key(
          [
            a.name,
            a.assetId,
            ...a.tags,
            a.category,
            a.renderer,
            ...(a.source.nodes || []).flatMap((n) => [n.type, Graphics.names[n.type], n.name]),
          ].join(' '),
        );
      if (!tokens.every((t) => all.includes(t))) continue;
      let score = 0;
      for (const t of tokens)
        score +=
          title === t || key(a.assetId) === t
            ? 10
            : title.includes(t)
              ? 6
              : tags.includes(t)
                ? 4
                : 1;
      matches.push({ a, score });
    }
    return matches.sort((x, y) => y.score - x.score).map((x) => x.a);
  }
  function extract(scene, id, assetId, name, tags, category = '自定义') {
    Scene.validate(scene);
    const n = structuredClone(Scene.find(scene, id));
    const anchor = n.anchor || 'center',
      theme = scene.theme || {};
    for (const field of [
      'anchor',
      'offset',
      'hidden',
      'theme',
      'version',
      'designWidth',
      'motionDirector',
      'interactionLayer',
    ])
      delete n[field];
    Scene.walk(n, (m) => {
      for (const r of [m, ...(m.responsive || [])])
        for (const k of slots) if (r[k]) r[k] = Scene.token(r[k], theme);
    });
    const shader = n.component === 'shaderRender';
    const type = n.component === 'creativeText';
    if (type) {
      const v = CreativeText.resolve(n);
      n.color = v.color;
      n.accent = v.accent;
    }
    const fields = shader
      ? ShaderRender.editable
      : type
        ? ['color', ...CreativeText.fields]
        : slots.filter((k) => k in n);
    return validate({
      assetId,
      name,
      tags,
      category,
      renderer: n.component,
      previewColor: ['graphicsRender', 'imageComposer', 'creativeText'].includes(n.component)
        ? '#0B1231'
        : '#ECEEF7',
      anchor,
      role: 'children',
      source: n,
      palettes: type
        ? [[n.color, n.accent]]
        : shader
          ? [ShaderRender.resolve(n).colors]
          : fields.length
            ? [fields.map((k) => n[k])]
            : [],
      editable: [...fields, 'scale', 'rotate', 'opacity'],
    });
  }
  function configure(asset, params = {}) {
    if (!params || typeof params !== 'object' || Array.isArray(params))
      throw Error('params 应为对象');
    const node = structuredClone(asset.source);
    for (const [k, v] of Object.entries(params)) {
      if (!asset.editable.includes(k)) throw Error('不可修改 ' + k);
      node[k] = v;
    }
    return node;
  }
  function rekey(node, scene, key) {
    const ids = new Set();
    Scene.walk(scene, (n) => ids.add(n.id));
    let i = 0;
    Scene.walk(node, (n) => {
      let id;
      do {
        id = key + (i ? '-' + i : '');
        i++;
      } while (ids.has(id));
      ids.add(id);
      n.id = id;
    });
  }
  function insert(scene, asset, { parentId, role, anchor, params, offset } = {}) {
    const next = structuredClone(Scene.validate(scene)),
      parent = Scene.find(next, parentId ?? scene.id);
    if (parent.component !== 'sceneContainer') throw Error('请指定容器图层');
    role = role ?? asset.role;
    anchor = anchor ?? asset.anchor;
    if (!roles.includes(role) || !Scene.anchors.includes(anchor)) throw Error('位置或锚点无效');
    const node = configure(asset, params);
    rekey(node, next, asset.assetId);
    node.name = asset.name;
    if (role === 'background') {
      if (parent.background) throw Error('此容器已有背景，请改选内容层或装饰层');
      parent.background = node;
    } else {
      if (role === 'decorations' || parent.layout === 'free') {
        node.anchor = anchor;
        if (offset != null) node.offset = offset;
      }
      if (!parent[role]) parent[role] = [];
      parent[role].push(node);
    }
    return { scene: Scene.validate(next), id: node.id };
  }
  function preview(asset, params = {}, transparent = false) {
    const node = configure(asset, params);
    const scene = { version: 1, component: 'sceneContainer', id: 'assetPreview', clip: true };
    if (!transparent) scene.color = asset.previewColor;
    rekey(node, scene, asset.assetId);
    if (
      ['art', 'creativeText', 'shaderRender', 'graphicsRender', 'imageComposer'].includes(
        node.component,
      )
    ) {
      node.width = '100%';
      node.height = 270;
    }
    scene.children = [node];
    return Scene.validate(scene);
  }
  return { categories, validate, catalog, search, extract, insert, preview, configure };
})();
