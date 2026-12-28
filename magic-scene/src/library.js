'use strict';
const storageKey = 'magic-scene.assets.v1';
let localItems = [],
  favorites = new Set(),
  filter = '',
  opened = null,
  params = {},
  transparent = false;
function loadShelf() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (Array.isArray(data.favorites)) favorites = new Set(data.favorites);
    if (Array.isArray(data.local)) {
      Library.catalog([...builtins, ...data.local]);
      localItems = data.local;
    }
  } catch {
    toast('无法读取本地素材，可使用 JSON 文件恢复');
  }
}
function persist(items = localItems, likes = favorites) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ local: items, favorites: [...likes] }));
  } catch {
    throw Error('浏览器存储不可用或空间不足，未保存');
  }
  localItems = items;
  favorites = likes;
}
loadShelf();
$('libBrand').prepend(document.querySelector('.brand svg').cloneNode(true));
$('findIcon').append(icon('search', 18));
const dialogs = document.querySelectorAll('dialog');
for (const d of dialogs) d.querySelector('.close').onclick = () => d.close();
const route = () => {
  const on = location.hash === '#assets';
  $('library').hidden = !on;
  document.querySelector('header').inert = on || location.hash === '#type';
  document.querySelector('main').inert = on || location.hash === '#type';
  document.querySelector('nav').inert = on || location.hash === '#type';
  document.title = on ? '魔方 · 素材库' : '魔方 · 场景实验室';
  if (on) refresh();
  else if ($('assetDialog').open) $('assetDialog').close();
};
$('libraryOpen').onclick = () => {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  location.hash = 'assets';
};
$('back').onclick = () => {
  location.hash = 'studio';
};
window.addEventListener('hashchange', route);
function loadExample() {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  selected = showcase.id;
  folded.clear();
  zoom = null;
  tab(false);
  save(showcase);
  $('back').click();
  pane('middle');
  $('inspector').scrollTop = 0;
}
$('showcase').onclick = loadExample;
document.addEventListener('keydown', (e) => {
  if (
    e.key === 'Escape' &&
    !$('library').hidden &&
    ![...dialogs].some((d) => d.open) &&
    e.target !== $('query')
  )
    $('back').click();
});
function openSave(n) {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  $('saveName').value = n.name || n.id;
  $('saveCategory').value = '自定义';
  $('saveTags').value = '';
  $('saveError').textContent = '';
  $('saveDialog').showModal();
}
for (const cat of Library.categories) $('saveCategory').add(new Option(cat, cat));
$('saveForm').onsubmit = (e) => {
  e.preventDefault();
  try {
    const a = Library.extract(
      current,
      selected,
      'user-' + crypto.randomUUID().slice(0, 12),
      $('saveName').value.trim(),
      $('saveTags')
        .value.split(/[\s,，]+/)
        .filter(Boolean),
      $('saveCategory').value,
    );
    persist([a, ...localItems]);
    $('saveDialog').close();
    filter = '我的素材';
    $('query').value = '';
    location.hash = 'assets';
  } catch (e) {
    $('saveError').textContent = e.message;
  }
};
const sizes = new ResizeObserver((list) => {
  for (const entry of list) resizePreview(entry.target);
});
function resizePreview(stage) {
  const host = stage.firstElementChild;
  if (!host || !stage.clientWidth || !stage.clientHeight) return;
  const scale = Math.min(
    stage.clientWidth / host.offsetWidth,
    stage.clientHeight / Math.max(1, host.offsetHeight),
  );
  host.style.transform =
    'translate(' +
    (stage.clientWidth - host.offsetWidth * scale) / 2 +
    'px,' +
    (stage.clientHeight - host.offsetHeight * scale) / 2 +
    'px) scale(' +
    scale +
    ')';
}
function drawPreview(box, asset, changes = {}, clear = false) {
  if (box.firstElementChild) sizes.unobserve(box.firstElementChild);
  const stage = elem('div', 'artStage'),
    host = elem('div', 'artHost');
  if (!clear) stage.style.backgroundColor = asset.previewColor;
  stage.append(host);
  box.replaceChildren(stage);
  const scene = Library.preview(asset, changes, clear);
  Scene.render(host, scene, 390, renderArt);
  resizePreview(stage);
  sizes.observe(stage);
}
function toggleLike(a, b) {
  const next = new Set(favorites);
  if (next.has(a.assetId)) next.delete(a.assetId);
  else next.add(a.assetId);
  try {
    persist(localItems, next);
    if (filter === '收藏') refresh();
    else updateHeart(b, a);
  } catch (e) {
    toast(e.message);
  }
}
function updateHeart(b, a) {
  const yes = favorites.has(a.assetId);
  b.className = 'favorite' + (yes ? ' liked' : '');
  b.title = yes ? '取消收藏' : '收藏';
  b.setAttribute('aria-label', b.title + ' ' + a.name);
  b.setAttribute('aria-pressed', yes);
}
const pending = new WeakMap();
const lazy = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting && e.target.isConnected) {
        const asset = pending.get(e.target);
        if (asset) drawPreview(e.target, asset);
        lazy.unobserve(e.target);
      }
  },
  { root: $('shelf'), rootMargin: '160px' },
);
function refresh() {
  const filters = $('filters'),
    results = $('results');
  filters.replaceChildren();
  const groups = [
    '',
    '节点素材',
    '图片合成',
    '艺术字',
    '动态特效',
    ...Library.categories.slice(0, 5),
    '我的素材',
    '收藏',
  ];
  for (const cat of groups) {
    if (cat === '我的素材') filters.append(elem('i', 'divider'));
    const b = btn(
      cat || '全部',
      () => {
        filter = cat;
        refresh();
      },
      cat === '收藏' ? 'heart' : null,
    );
    if (filter === cat) b.classList.add('active');
    b.setAttribute('aria-pressed', filter === cat);
    filters.append(b);
  }
  const source = [...localItems, ...builtins].filter((a) =>
    filter === '艺术字'
      ? a.renderer === 'creativeText'
      : filter === '动态特效'
        ? a.renderer === 'shaderRender'
        : filter === '节点素材'
          ? a.renderer === 'graphicsRender'
          : filter === '图片合成'
            ? a.renderer === 'imageComposer'
            : filter === '收藏'
              ? favorites.has(a.assetId)
              : filter === '我的素材'
                ? localItems.includes(a) || a.category === '自定义'
                : true,
  );
  const matches = Library.search(
    source,
    $('query').value,
    Library.categories.includes(filter) ? filter : '',
  );
  $('assetCount').textContent = matches.length;
  lazy.disconnect();
  sizes.disconnect();
  results.replaceChildren();
  $('empty').hidden = matches.length > 0;
  $('empty').replaceChildren();
  if (!matches.length) {
    const msg = $('query').value
      ? '没有匹配的素材，试试「金币」或「星球」。'
      : filter === '收藏'
        ? '点击素材右下角的心形图标即可收藏。'
        : '在画布里选中图层，点击「存为素材」，也可以导入素材 JSON。';
    $('empty').append(
      elem('div', '', msg),
      btn('查看全部', () => {
        filter = '';
        $('query').value = '';
        refresh();
      }),
    );
  }
  for (const asset of matches) {
    const tile = elem('article', 'tile');
    tile.dataset.asset = asset.assetId;
    const media = btn('', () => openAsset(asset), null, asset.name);
    media.className = 'tileMedia';
    media.style.backgroundColor = asset.previewColor;
    media.setAttribute('aria-label', '查看 ' + asset.name);
    const caption = elem('div', 'tileCaption');
    const name = btn(asset.name, () => openAsset(asset));
    name.className = 'tileTitle';
    const heart = btn('', () => toggleLike(asset, heart), 'heart');
    updateHeart(heart, asset);
    caption.append(
      name,
      asset.source.nodes
        ? elem('span', 'graphBadge', asset.source.nodes.length + ' 节点')
        : asset.renderer === 'creativeText'
          ? elem('span', 'graphBadge', '艺术字')
          : asset.renderer === 'shaderRender'
            ? elem('span', 'graphBadge', '特效')
            : asset.renderer === 'imageComposer'
              ? elem('span', 'graphBadge', '合成')
              : elem('span', 'tileCategory', asset.category),
      elem('span', 'grow'),
      heart,
    );
    tile.append(media, caption);
    results.append(tile);
    pending.set(media, asset);
    lazy.observe(media);
  }
}
$('query').oninput = refresh;
function drawDetail() {
  drawPreview($('assetBig'), opened, params, transparent);
  Graphics.play($('assetBig'), 0, !matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('clearBG').classList.toggle('active', transparent);
  $('clearBG').setAttribute('aria-pressed', transparent);
}
$('clearBG').onclick = () => {
  transparent = !transparent;
  drawDetail();
};
function controls() {
  const pane = $('assetOptions'),
    palettes = $('paletteOptions');
  pane.replaceChildren();
  palettes.replaceChildren();
  const shader = opened.renderer === 'shaderRender' && opened.editable.includes('colors');
  const colors = opened.editable.filter((k) => ['color', 'fill', 'accent'].includes(k));
  const val = (k) => params[k] ?? opened.source[k];
  const palette = () => params.colors || ShaderRender.resolve(opened.source).colors;
  palettes.hidden = opened.palettes.length < 2 || (opened.renderer === 'shaderRender' && !shader);
  if (!palettes.hidden) {
    palettes.append(elem('div', 'description', '推荐配色'));
    const bar = elem('div', 'paletteBar');
    opened.palettes.forEach((p, i) => {
      const sw = btn(
        '',
        () => {
          if (shader) params.colors = Array.from({ length: 4 }, (_, j) => p[j] || p.at(-1));
          else colors.forEach((k, j) => (params[k] = p[j] || p[0]));
          controls();
          drawDetail();
        },
        null,
        '配色 ' + (i + 1),
      );
      sw.setAttribute('aria-label', sw.title);
      if (
        shader
          ? palette().every((v, j) => v.toLowerCase() === (p[j] || p.at(-1)).toLowerCase())
          : colors.every((k, j) => val(k) === (p[j] || p[0]))
      )
        sw.className = 'active';
      for (const col of p) {
        const stripe = elem('i');
        stripe.style.backgroundColor = col;
        sw.append(stripe);
      }
      bar.append(sw);
    });
    palettes.append(bar);
  }
  if (shader)
    pane.append(
      shaderUI.swatches(palette(), (colors) => {
        params.colors = colors;
        palettes.querySelector('.active')?.classList.remove('active');
        drawDetail();
      }),
    );
  for (const k of colors) {
    const label = elem(
      'label',
      'colorOption',
      { color: '主色', accent: '高光色', fill: '填充色' }[k],
    );
    const t = elem('input', 'swatch');
    t.type = 'color';
    t.value = val(k);
    t.setAttribute('aria-label', label.textContent);
    const code = elem('span', 'token', t.value.toUpperCase());
    t.oninput = () => {
      params[k] = t.value;
      code.textContent = t.value.toUpperCase();
      palettes.querySelector('.active')?.classList.remove('active');
      drawDetail();
    };
    label.append(elem('span', 'grow'), code, t);
    pane.append(label);
  }
  for (const [k, name, def, min, max, step, unit] of [
    ['scale', '缩放', 1, 0.05, 5, 0.05, '%'],
    ['rotate', '旋转', 0, -360, 360, 1, '°'],
    ['opacity', '透明度', 1, 0, 1, 0.01, '%'],
  ]) {
    if (!opened.editable.includes(k)) continue;
    const label = elem('label', '', name),
      input = elem('input'),
      out = elem('output');
    Object.assign(input, { type: 'range', min, max, step, value: val(k) ?? def });
    input.setAttribute('aria-label', name);
    const display = () =>
      (out.value = Math.round(Number(input.value) * (unit === '%' ? 100 : 1)) + unit);
    input.oninput = () => {
      params[k] = Number(input.value);
      display();
      drawDetail();
    };
    display();
    label.append(input, out);
    pane.append(label);
  }
}
function positionControls() {
  $('assetError').textContent = '';
  const role = $('assetRole').value;
  const parent = Scene.find(current, $('parentId').value);
  $('assetAnchorLabel').hidden = !(
    role === 'decorations' ||
    (role === 'children' && parent.layout === 'free')
  );
  if (role === 'background' && parent.background)
    $('assetError').textContent = '该容器已有背景，请更换位置。';
  $('insert').disabled = !!$('assetError').textContent;
}
$('assetRole').onchange = positionControls;
$('parentId').onchange = positionControls;
$('assetDialog').addEventListener('close', () => Graphics.play($('assetBig')));
function openAsset(a) {
  opened = a;
  params = {};
  transparent = false;
  $('assetName').textContent = a.name;
  $('assetCode').textContent = a.assetId + ' · ' + a.renderer;
  $('removeAsset').hidden = !localItems.includes(a);
  $('editType').hidden = a.renderer !== 'creativeText';
  $('editShader').hidden = a.renderer !== 'shaderRender';
  $('editImage').hidden = a.renderer !== 'imageComposer';
  $('editNodes').hidden = a.renderer !== 'graphicsRender';
  $('downloadPng').hidden = ![
    'art',
    'creativeText',
    'shaderRender',
    'graphicsRender',
    'imageComposer',
  ].includes(a.renderer);
  $('tagList').replaceChildren();
  for (const tag of a.tags)
    $('tagList').append(
      btn(tag, () => {
        $('assetDialog').close();
        filter = '';
        $('query').value = tag;
        refresh();
      }),
    );
  const target = $('parentId');
  target.replaceChildren();
  const row = report.layers.find((x) => x.id === selected);
  Scene.walk(current, (n, d) => {
    if (n.component === 'sceneContainer')
      target.add(new Option('　'.repeat(d) + (n.name || n.id), n.id));
  });
  target.value = (row?.component === 'sceneContainer' ? selected : row?.parent) || current.id;
  $('assetRole').value = a.role;
  $('assetAnchor').replaceChildren();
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
  Scene.anchors.forEach((k, i) => $('assetAnchor').add(new Option(names[i], k)));
  $('assetAnchor').value = a.anchor;
  positionControls();
  controls();
  $('assetDialog').showModal();
  $('assetDialog').scrollTop = 0;
  drawDetail();
}
$('insert').onclick = () => {
  try {
    if (dirty) throw Error('请先应用或放弃画布中的 JSON 草稿');
    const { scene, id } = Library.insert(current, opened, {
      parentId: $('parentId').value,
      role: $('assetRole').value,
      anchor: $('assetAnchor').value,
      params,
    });
    folded.clear();
    drawingUI.reset();
    selected = id;
    tab(false);
    save(scene);
    $('inspector').scrollTop = 0;
    $('assetDialog').close();
    $('back').click();
    pane('middle');
    $('tree').querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
    toast('已插入「' + opened.name + '」，可撤销');
  } catch (e) {
    $('assetError').textContent = e.message;
  }
};
function downloadBlob(blob, name) {
  const a = elem('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('downloadAsset').onclick = () => {
  const item = {
    ...opened,
    source: Library.configure(opened, params),
    role: $('assetRole').value,
    anchor: $('assetAnchor').value,
  };
  downloadBlob(
    new Blob([JSON.stringify(item, null, 2)], { type: 'application/json' }),
    opened.assetId + '.json',
  );
};
$('downloadPng').onclick = async () => {
  try {
    await waitForArt($('assetBig'));
  } catch (e) {
    $('assetError').textContent = e.message;
    return;
  }
  const raw = $('assetBig').querySelector('canvas');
  if (!raw) return;
  const out = elem('canvas');
  out.width = raw.width;
  out.height = raw.height;
  const ctx = out.getContext('2d'),
    node = Library.configure(opened, params);
  if (!transparent) {
    ctx.fillStyle = opened.previewColor;
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(((node.rotate || 0) * Math.PI) / 180);
  ctx.scale(node.scale || 1, node.scale || 1);
  ctx.globalAlpha = node.opacity ?? 1;
  ctx.drawImage(raw, -out.width / 2, -out.height / 2);
  const name = opened.assetId + '.png';
  out.toBlob((blob) => downloadBlob(blob, name), 'image/png');
};
$('removeAsset').onclick = () => {
  if (!confirm('从此浏览器移除「' + opened.name + '」？已插入的副本会保留。')) return;
  try {
    const likes = new Set(favorites);
    likes.delete(opened.assetId);
    persist(
      localItems.filter((x) => x !== opened),
      likes,
    );
    $('assetDialog').close();
    refresh();
  } catch (e) {
    $('assetError').textContent = e.message;
  }
};
$('import').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  try {
    const files = [...e.target.files],
      added = [];
    if (!files.length) return;
    if (files.reduce((sum, f) => sum + f.size, 0) > 4000000)
      throw Error('单次导入请限制在 4 MB 内');
    const ids = new Set([...builtins, ...localItems].map((a) => a.assetId));
    for (const file of files) {
      const value = JSON.parse(await file.text());
      for (const item of Array.isArray(value) ? value : [value]) {
        Library.validate(item);
        await composerUI.verify(item.source);
        if (ids.has(item.assetId)) item.assetId = 'copy-' + crypto.randomUUID().slice(0, 12);
        ids.add(item.assetId);
        added.push(item);
      }
    }
    if (!added.length) throw Error('没有可导入的素材');
    persist([...added, ...localItems]);
    filter = '我的素材';
    $('query').value = '';
    refresh();
    toast('已导入 ' + added.length + ' 个素材');
  } catch (error) {
    toast('未导入 · ' + error.message);
  } finally {
    e.target.value = '';
  }
};
route();
if (location.hash === '#gallop') loadExample();
