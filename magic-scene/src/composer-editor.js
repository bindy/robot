const composerUI = (() => {
  let section = '光影',
    previous = null,
    compare = false,
    split = 50;
  const surface = (id) => $('scene').querySelector('[data-id="' + id + '"]');
  const main = (id) => surface(id)?.querySelector('canvas');
  const button = (id, text, fn, ico) => {
    const b = btn(text, fn, ico);
    b.id = id;
    b.className = 'secondary';
    return b;
  };
  async function verify(n) {
    const images = new Set();
    Scene.walk(n, (x) => {
      if (x.component !== 'imageComposer') return;
      images.add(x.image);
      if (x.mask) images.add(x.mask);
    });
    await Promise.all([...images].map(Composer.load));
  }
  // Normalize local raster files to a portable, static PNG in the scene itself.
  async function normalize(file) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      throw Error('请选择 PNG、JPEG 或 WebP 图片');
    if (file.size > 12000000) throw Error('原图请控制在 12 MB 内');
    const bitmap = await createImageBitmap(file).catch(() => {
      throw Error('无法读取图片，请重新选择');
    });
    try {
      if (bitmap.width * bitmap.height > 32000000) throw Error('图片超过 3200 万像素，请先缩小');
      const canvas = elem('canvas'),
        c = canvas.getContext('2d');
      let ratio = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height));
      while (true) {
        canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
        c.imageSmoothingQuality = 'high';
        c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL('image/png');
        if (image.length <= Composer.sourceLimit) {
          if (!Composer.validImage(image)) throw Error('转码失败');
          await Composer.load(image);
          return image;
        }
        ratio *= Math.min(0.9, 0.95 * Math.sqrt(Composer.sourceLimit / image.length));
      }
    } finally {
      bitmap.close();
    }
  }
  function upload(fn) {
    if (dirty) return toast('请先处理 JSON 草稿');
    const input = $('pictureFile'),
      base = current,
      id = selected;
    input.value = '';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const image = await normalize(file);
        if (base !== current || selected !== id || dirty) throw Error('图层已变更，请重新选择图片');
        await fn(image, file.name.replace(/\.[^.]+$/, '').slice(0, 48) || '本地图片');
      } catch (e) {
        toast(e.message);
      }
    };
    input.click();
  }
  function add(parent) {
    upload((image, name) => {
      const next = structuredClone(current),
        target = Scene.find(next, parent.id),
        ids = new Set();
      Scene.walk(next, (n) => ids.add(n.id));
      let seq = 1;
      while (ids.has('image' + seq)) seq++;
      const layer = {
        component: 'imageComposer',
        image,
        id: 'image' + seq,
        name,
        height: 270,
        width: '100%',
        fit: 'contain',
      };
      (target.children ??= []).push(layer);
      Scene.validate(next);
      selected = layer.id;
      drawingUI.reset();
      folded.delete(parent.id);
      save(next);
      $('inspector').scrollTop = 0;
      pane('middle');
      surface(layer.id)?.scrollIntoView({ block: 'center' });
    });
  }
  function open(scene = solarScene, id = scene.children[0].id) {
    if (dirty) return toast('请先处理 JSON 草稿');
    width = scene.id === 'weekly' ? 390 : 768;
    $('width').value = String(width);
    zoom =
      scene.id === 'weekly'
        ? Math.max(0.5, Math.min(1, ($('stage').clientWidth - 45) / width))
        : null;
    selected = id;
    section = '光影';
    compare = false;
    split = 50;
    drawingUI.reset();
    folded.clear();
    tab(false);
    pane('middle');
    save(scene);
    $('tree').querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
    $('inspector').scrollTop = $('stage').scrollTop = 0;
  }
  function setup() {
    $('composerOpen').onclick = () => open();
    $('editImage').onclick = () => {
      if (dirty) return toast('请先处理 JSON 草稿');
      const scene = Library.preview(opened, params, transparent);
      scene.designWidth = 390;
      scene.name = opened.name;
      $('assetDialog').close();
      $('back').click();
      open(scene);
    };
    $('compare').onclick = () => {
      compare = !compare;
      refresh(
        Scene.find(current, selected),
        report.layers.find((r) => r.id === selected),
      );
    };
    $('scene').addEventListener('composererror', (e) => toast(e.detail));
    const route = () => {
      if (location.hash === '#composer') open();
      if (location.hash === '#weekly-image') open(composedWeekly, 'horse');
    };
    window.addEventListener('hashchange', route);
    route();
  }
  function refresh(n, box) {
    const toggle = $('compare'),
      enabled = n.component === 'imageComposer' && box;
    if (previous !== n.id) {
      section = '光影';
      compare = false;
      previous = n.id;
    }
    toggle.hidden = !enabled;
    if (!enabled) compare = false;
    const host = $('scene');
    host.querySelector('.compareOriginal')?.remove();
    $('frame').querySelector('.compareSlider')?.remove();
    const old = host.querySelector('canvas.splitCanvas');
    if (old) {
      old.style.clipPath = '';
      old.classList.remove('splitCanvas');
    }
    toggle.setAttribute('aria-pressed', compare);
    if (!compare) return;
    const canvas = main(n.id);
    if (!canvas) return;
    const raw = canvas.cloneNode(false);
    raw.className = 'compareOriginal';
    canvas.after(raw);
    canvas.classList.add('splitCanvas');
    Composer.render(raw, n, true);
    const slider = elem('div', 'compareSlider');
    const input = elem('input'),
      line = elem('div', 'compareLine');
    Object.assign(input, { type: 'range', min: 0, max: 100, value: split });
    input.setAttribute('aria-label', '原图对比分界线');
    line.append(elem('span', '', '‹  ›'));
    slider.append(line, input);
    const parentHeight = report.layers[0].height;
    Object.assign(slider.style, {
      left: (100 * box.x) / width + '%',
      width: (100 * box.width) / width + '%',
      top: (100 * box.y) / parentHeight + '%',
      height: (100 * box.height) / parentHeight + '%',
    });
    $('frame').append(slider);
    const adjust = () => {
      split = +input.value;
      // Clip in layer coordinates. Convert the stage-space divider into a polygon
      // so it also follows images rotated inside a transformed parent.
      const layer = surface(n.id);
      let degrees = 0;
      for (let el = layer; el !== host; el = el.parentElement) {
        const transform = getComputedStyle(el).transform;
        if (transform !== 'none') {
          const m = new DOMMatrix(transform);
          degrees += Math.atan2(m.b, m.a);
        }
      }
      const a = layer.clientWidth,
        b = layer.clientHeight,
        co = Math.cos(degrees),
        si = Math.sin(degrees);
      const p = (split / 100 - 0.5) * (Math.abs(a * co) + Math.abs(b * si)),
        extent = a + b;
      const point = (x, y) =>
        50 + (100 * (x * co + y * si)) / a + '% ' + (50 + (100 * (-x * si + y * co)) / b) + '%';
      const polygon = (end) =>
        'polygon(' +
        [point(p, -extent), point(end, -extent), point(end, extent), point(p, extent)].join(',') +
        ')';
      raw.style.clipPath = polygon(-extent);
      canvas.style.clipPath = polygon(extent);
      line.style.left = split + '%';
    };
    input.oninput = adjust;
    adjust();
  }
  async function download(n) {
    try {
      const canvas = main(n.id);
      if (!canvas) throw Error('请先显示图层');
      await Composer.ready(canvas.parentElement);
      canvas.toBlob(
        (blob) => (blob ? downloadBlob(blob, n.id + '.png') : toast('图片导出失败')),
        'image/png',
      );
    } catch (e) {
      toast(e.message);
    }
  }
  async function subject(n) {
    const base = current,
      canvas = main(n.id);
    if (!canvas) return toast('请先显示图片图层');
    const probe = elem('canvas');
    probe.width = probe.height = 160;
    await Composer.render(probe, {
      ...n,
      fit: 'stretch',
      effects: { maskChannel: n.effects?.maskChannel, invert: n.effects?.invert },
    });
    const data = probe.getContext('2d').getImageData(0, 0, 160, 160).data;
    let l = 160,
      r = -1,
      t = 160,
      b = -1;
    for (let y = 0; y < 160; y++)
      for (let x = 0; x < 160; x++)
        if (data[(y * 160 + x) * 4 + 3] > 32) {
          l = Math.min(l, x);
          t = Math.min(t, y);
          r = Math.max(r, x);
          b = Math.max(b, y);
        }
    if (r < 0) return toast('没有找到可见区域');
    if (!l && !t && r === 159 && b === 159) return toast('没有透明留白，可尝试导入主体蒙版');
    const im = await Composer.load(n.image),
      w = canvas.width,
      h = canvas.height,
      k = Math.min(w / im.width, h / im.height);
    const zoom = Math.max(
      10,
      Math.min(
        300,
        Math.round(
          88 *
            Math.min(
              (w * 160) / ((r - l + 1) * im.width * k),
              (h * 160) / ((b - t + 1) * im.height * k),
            ),
        ),
      ),
    );
    if (base === current && selected === n.id)
      change({
        fit: 'contain',
        effects: {
          ...n.effects,
          zoom,
          focusX: Math.round((100 * (l + r + 1)) / 320),
          focusY: Math.round((100 * (t + b + 1)) / 320),
        },
      });
  }
  function inspector(n, { group, row, choose, pick }) {
    const v = { ...Composer.defaults, ...n.effects },
      top = $('inspector').firstElementChild;
    const swap = button(
      'replacePhoto',
      '更换图片',
      () => upload((image, name) => change({ image, name, mask: null })),
      'upload',
    );
    const png = button('saveImage', '导出 PNG', () => download(n), 'download');
    top.append(row(swap, png));
    const update = (changes) => {
      try {
        save(Composer.patch(current, n.id, changes));
      } catch (e) {
        toast(e.message);
        // Discard any intermediate slider frame if validation rejects the final value.
        redraw();
      }
    };
    const look = group(),
      presets = elem('div', 'looks');
    look.append(
      row(
        elem('h3', '', '光色预设'),
        elem('div', 'grow'),
        btn('重置效果', () => change({ effects: null, mask: null }), 'reset'),
      ),
    );
    for (const [name, style] of Object.entries(Composer.styles)) {
      const preset = btn(name, () => update(style));
      preset.dataset.look = name;
      const thumb = elem('canvas');
      thumb.width = 132;
      thumb.height = 100;
      Composer.render(thumb, {
        image: n.image,
        mask: n.mask,
        effects: { ...style, maskChannel: v.maskChannel, invert: v.invert, zoom: 87 },
      });
      const on = Composer.styleKeys.every((k) => v[k] === style[k]);
      preset.setAttribute('aria-pressed', String(on));
      preset.prepend(thumb);
      presets.append(preset);
    }
    look.append(presets);
    const body = group(),
      tabs = elem('div', 'layout');
    for (const k of ['光影', '调色', '蒙版', '构图']) {
      const tab = btn(k, () => {
        section = k;
        inspect();
      });
      tab.classList.toggle('active', section === k);
      tab.dataset.composer = k;
      tabs.append(tab);
    }
    body.append(tabs);
    const slider = (key, label, step = 1) => {
      const [min, max] = Composer.ranges[key],
        range = elem('input'),
        num = elem('input');
      for (const [input, type] of [
        [range, 'range'],
        [num, 'number'],
      ]) {
        Object.assign(input, { type, min, max, step, value: v[key] });
        input.setAttribute('aria-label', label + (input === range ? '滑杆' : ''));
        input.onchange = () => update({ [key]: input.valueAsNumber });
      }
      range.oninput = () => {
        num.value = range.value;
        const node = { ...n, effects: { ...n.effects, [key]: +range.value } };
        const canvas = main(n.id);
        if (!canvas || dirty) return;
        if ((node.effects.fadeStart ?? v.fadeStart) >= (node.effects.fadeEnd ?? v.fadeEnd)) return;
        Composer.render(canvas, node);
        const raw = surface(n.id).querySelector('.compareOriginal');
        if (raw) Composer.render(raw, node, true);
      };
      const block = row(elem('span', 'paramLabel', label), range, num);
      block.classList.add('parameter');
      body.append(block);
    };
    const color = (k, label) => body.append(pick(label, v[k], (col) => update({ [k]: col })));
    const head = (label, reset) => {
      const h = row(elem('h3', '', label), elem('span', 'grow'));
      if (reset)
        h.append(btn('重置', () => update(Object.fromEntries(reset.map((k) => [k, null])))));
      h.classList.add('effectHead');
      body.append(h);
    };
    const choices = (key, names) => {
      const opts = elem('div', 'layout');
      Composer.choices[key].forEach((val, i) => {
        const b = btn(names[i], () => update({ [key]: val }));
        if (v[key] === val) b.className = 'active';
        opts.append(b);
      });
      body.append(opts);
    };
    if (section === '光影') {
      head('边缘光', ['rimColor', 'rimStrength', 'rimWidth', 'rimAngle', 'glow']);
      color('rimColor', '光源颜色');
      slider('rimStrength', '光照强度');
      slider('rimWidth', '边缘宽度', 0.05);
      slider('rimAngle', '光源角度');
      slider('glow', '外发光');
      head('投影', ['shadowColor', 'shadowStrength', 'shadowBlur', 'shadowX', 'shadowY']);
      color('shadowColor', '阴影颜色');
      slider('shadowStrength', '阴影强度');
      slider('shadowBlur', '柔化');
      slider('shadowX', '水平偏移');
      slider('shadowY', '垂直偏移');
    }
    if (section === '调色') {
      head('明暗与色彩', ['brightness', 'contrast', 'saturation']);
      slider('brightness', '亮度');
      slider('contrast', '对比度');
      slider('saturation', '饱和度');
      head('渐变映射', ['tone', 'shadows', 'middle', 'lights']);
      const preview = elem('div', 'tonePreview');
      preview.style.background =
        'linear-gradient(90deg,' + v.shadows + ',' + v.middle + ' 48%,' + v.lights + ' 84%,white)';
      body.append(preview);
      slider('tone', '映射强度');
      color('shadows', '暗部');
      color('middle', '中间调');
      color('lights', '高光');
    }
    if (section === '蒙版') {
      head('图片蒙版');
      const load = button(
        'replaceMask',
        n.mask ? '更换蒙版' : '导入蒙版',
        () =>
          upload(async (mask) => {
            const image = await Composer.load(mask),
              probe = elem('canvas');
            probe.width = probe.height = 64;
            const c = probe.getContext('2d');
            c.drawImage(image, 0, 0, 64, 64);
            const raw = c.getImageData(0, 0, 64, 64).data;
            const alpha = raw.some((x, i) => i % 4 === 3 && x !== 255);
            if (selected === n.id)
              change({
                mask,
                effects: { ...n.effects, maskChannel: alpha ? 'alpha' : 'luma', invert: false },
              });
          }),
        'upload',
      );
      if (n.mask) {
        const img = elem('img', 'maskPreview');
        img.src = Composer.url(n.mask);
        body.append(
          row(
            img,
            load,
            btn('移除', () => change({ mask: null })),
          ),
        );
        choices('maskChannel', ['透明度', '亮度']);
        const toggle = elem('input');
        toggle.type = 'checkbox';
        toggle.checked = v.invert;
        toggle.onchange = () => update({ invert: toggle.checked });
        const label = elem('label', 'check');
        label.append(toggle, '反转蒙版');
        body.append(label);
      } else body.append(load);
      body.append(
        elem('div', 'description', '蒙版与原图对齐。保留不透明区域，或按亮度保留白色区域。'),
      );
      head('渐变消隐', ['fade', 'fadeStart', 'fadeEnd', 'fadeAngle']);
      choices('fade', ['关闭', '线性', '径向']);
      if (v.fade !== 'none') {
        if (v.fade === 'linear') slider('fadeAngle', '渐隐角度');
        slider('fadeStart', '起点 %');
        slider('fadeEnd', '终点 %');
      }
    }
    if (section === '构图') {
      body.append(
        choose(
          '适配方式',
          'fit',
          [
            ['contain', '完整显示'],
            ['cover', '裁剪铺满'],
            ['stretch', '拉伸'],
          ],
          n.fit || 'contain',
        ),
      );
      body.append(
        button(
          'findSubject',
          '按透明轮廓取景',
          () => subject(n).catch((e) => toast(e.message)),
          'fit',
        ),
      );
      slider('zoom', '图内缩放');
      slider('focusX', '水平焦点');
      slider('focusY', '垂直焦点');
      head('透视与虚化', ['tiltX', 'tiltY', 'blur']);
      slider('tiltX', '上下倾斜');
      slider('tiltY', '左右倾斜');
      slider('blur', '虚化', 0.1);
      body.append(elem('div', 'description', '倾斜后可缩小图内缩放，给边缘与光影留出空间。'));
    }
    if (current === solarScene || current.id === 'solar')
      group().append(
        button('composeWeekly', '编辑周报头图', () => open(composedWeekly, 'horse'), 'layers'),
      );
  }
  return { refresh, inspect: inspector, setup, open, verify, add };
})();
