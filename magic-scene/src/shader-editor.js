const shaderUI = (() => {
  const S = ShaderRender;
  const labels = {
    scale: '纹理尺度',
    octaves: '细节层数',
    distortion: '扭曲强度',
    metallic: '高光强度',
    speed: '流动速度',
    grain: '颗粒强度',
    seed: '随机种子',
  };
  const posters = new Map();
  function preview(effect) {
    if (!posters.has(effect)) {
      const canvas = elem('canvas');
      canvas.width = 152;
      canvas.height = 100;
      S.mount(canvas, { effect });
      posters.set(effect, canvas.toDataURL());
    }
    const image = elem('img');
    image.src = posters.get(effect);
    image.alt = '';
    return image;
  }
  function open(effect = 'liquidMetal', source) {
    if (dirty) return toast('请先处理 JSON 草稿');
    const doc = structuredClone(spectraScene);
    if (!Object.hasOwn(S.names, effect)) effect = 'liquidMetal';
    const node = doc.background;
    if (source) {
      doc.background = { ...source, id: 'surface' };
      delete doc.background.width;
      delete doc.background.height;
    } else
      Object.assign(node, {
        name: S.names[effect],
        effect,
        ...structuredClone(S.defaults[effect]),
      });
    width = 768;
    $('width').value = '768';
    zoom = null;
    tab(false);
    drawingUI.reset();
    folded.clear();
    pane('middle');
    selected = doc.background.id;
    save(doc);
    $('stage').scrollTop = $('inspector').scrollTop = 0;
  }
  function weekly(source) {
    if (dirty) return toast('请先处理 JSON 草稿');
    const scene = structuredClone(shaderWeekly);
    const layer = Scene.find(scene, 'shaderSky');
    if (source) {
      const v = S.resolve(source);
      layer.effect = v.effect;
      layer.name = S.names[v.effect];
      for (const key of S.editable) layer[key] = structuredClone(v[key]);
    }
    width = 390;
    $('width').value = '390';
    tab(false);
    drawingUI.reset();
    folded.clear();
    pane('middle');
    selected = layer.id;
    zoom = Math.min(1, Math.max(0.5, ($('stage').clientWidth - 50) / width));
    for (const id of [
      'heroGraphic',
      'review',
      'macroSection',
      'allocationSection',
      'strategySection',
      'foot',
    ])
      folded.add(id);
    save(scene);
    $('stage').scrollTop = $('inspector').scrollTop = 0;
  }
  function add(parent) {
    if (dirty) return toast('请先处理 JSON 草稿');
    try {
      const asset = builtins.find((a) => a.assetId === 'fx-liquidMetal');
      const role =
        parent.background || (!Scene.entries(parent).length && !parent.height)
          ? 'children'
          : 'background';
      const { scene, id } = Library.insert(current, asset, { parentId: parent.id, role });
      folded.delete(parent.id);
      selected = id;
      save(scene);
      $('inspector').scrollTop = 0;
      pane('middle');
    } catch (e) {
      toast(e.message);
    }
  }
  function swatches(colors, commit, preview) {
    const bar = elem('div', 'shaderSwatches');
    const inputs = colors.map((value, i) => {
      const t = elem('input');
      t.type = 'color';
      t.value = value;
      t.title = ['暗部', '中间色', '亮部', '高光'][i];
      t.setAttribute('aria-label', t.title);
      t.oninput = () => preview?.(inputs.map((el) => el.value));
      t.onchange = () => commit(inputs.map((el) => el.value));
      bar.append(t);
      return t;
    });
    return bar;
  }
  function inspector(n, { group, row, field }) {
    const canvas = $('scene').querySelector('[data-id="' + n.id + '"] canvas');
    const v = S.resolve(n);
    const live = (next) => canvas?.previewShader({ ...n, ...next });
    const controls = group();
    const badge = elem(
      'span',
      'fxBadge',
      canvas?.dataset.backend === 'webgl' ? 'WebGL' : canvas ? 'Canvas 简化版' : '图层隐藏',
    );
    controls.append(row(elem('h3', '', '特效预设'), elem('span', 'grow'), badge));
    const effects = elem('div', 'shaderGrid');
    const swap = (key) => {
      const name = Object.values(S.names).includes(n.name) ? S.names[key] : n.name || S.names[key];
      change({ name, effect: key, ...S.defaults[key] });
    };
    for (const [key, name] of Object.entries(S.names)) {
      const b = btn(name, () => swap(key));
      b.dataset.effect = key;
      b.setAttribute('aria-pressed', key === n.effect);
      b.prepend(preview(key));
      effects.append(b);
    }
    const reset = btn('恢复默认', () => swap(n.effect), 'reset');
    reset.id = 'resetEffect';
    effects.append(reset);
    controls.append(effects);
    if (current.id === 'spectra') {
      const demo = btn(
        '套用到周报头图',
        () => weekly(n),
        'layers',
        '载入周报并应用当前特效，可撤销',
      );
      demo.className = 'secondary';
      demo.id = 'applyToWeekly';
      controls.append(demo);
    }
    const palette = group();
    const flip = btn('反转', () => change({ colors: [...v.colors].reverse() }));
    flip.className = 'fxLink';
    palette.append(
      row(elem('h3', '', '渐变配色'), elem('span', 'grow'), flip),
      swatches(
        v.colors,
        (colors) => change({ colors }),
        (colors) => live({ colors }),
      ),
    );
    const params = group();
    const random = btn(
      '随机变化',
      () => change({ seed: (v.seed + 1 + Math.floor(998 * Math.random())) % 1000 }),
      'reset',
    );
    random.className = 'fxLink';
    params.append(row(elem('h3', '', '材质参数'), elem('span', 'grow'), random));
    for (const [k, label] of Object.entries(labels)) {
      const [min, max, step] = S.ranges[k],
        noise = ['scale', 'octaves'].includes(k),
        value = noise ? v.noise[k] : v[k];
      const patch = (x) => (noise ? { noise: { ...v.noise, [k]: x } } : { [k]: x });
      const slider = elem('input'),
        numeric = elem('input');
      Object.assign(slider, { type: 'range', min, max, step, value });
      slider.setAttribute('aria-label', label);
      Object.assign(numeric, { type: 'number', min, max, step, value });
      numeric.setAttribute('aria-label', label + '数值');
      slider.oninput = () => {
        numeric.value = slider.value;
        live(patch(slider.valueAsNumber));
      };
      slider.onchange = () => change(patch(slider.valueAsNumber));
      numeric.onchange = () => change(patch(numeric.valueAsNumber));
      const line = row(elem('span', '', label), slider, numeric);
      line.classList.add('shaderParam');
      params.append(line);
    }
    const enable = elem('input');
    enable.type = 'checkbox';
    enable.checked = v.interaction === 'pointer';
    enable.onchange = () => change({ interaction: enable.checked ? 'pointer' : 'none' });
    const check = field('鼠标与触摸扰动', enable);
    check.prepend(enable);
    check.className = 'check';
    params.append(check);
    const png = btn(
      '保存当前帧',
      () => {
        if (!canvas) return;
        canvas.toBlob((blob) => downloadBlob(blob, n.effect + '.png'), 'image/png');
      },
      'download',
    );
    png.className = 'secondary';
    png.id = 'saveShader';
    png.disabled = !canvas;
    const h5 = btn('预览 H5', () => $('watch').click(), 'phone');
    h5.className = 'secondary';
    h5.id = 'watchShader';
    params.append(row(png, h5));
  }
  function setup() {
    $('shaderOpen').onclick = () => open();
    $('editShader').onclick = () => {
      const node = Library.configure(opened, params);
      $('assetDialog').close();
      $('back').click();
      open(node.effect, node);
    };
    const route = () => {
      const [path, key] = location.hash.split('/');
      if (path === '#shader') open(key);
      if (path === '#weekly-shader') weekly();
    };
    window.addEventListener('hashchange', route);
    route();
  }
  return { setup, open, weekly, inspector, add, swatches };
})();
