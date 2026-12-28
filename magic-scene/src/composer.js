// Declarative, offline image compositing. No user-supplied URLs, filters or code.
const Composer = (() => {
  const defaults = {
    rimColor: '#91ECFF',
    rimStrength: 0,
    rimWidth: 2,
    rimAngle: -45,
    glow: 6,
    shadowColor: '#040622',
    shadowStrength: 0,
    shadowX: 0,
    shadowY: 7,
    shadowBlur: 8,
    brightness: 0,
    contrast: 0,
    saturation: 100,
    shadows: '#10225C',
    middle: '#397FFD',
    lights: '#BDF9FF',
    tone: 0,
    maskChannel: 'alpha',
    invert: false,
    fade: 'none',
    fadeAngle: 90,
    fadeStart: 55,
    fadeEnd: 100,
    focusX: 50,
    focusY: 50,
    zoom: 100,
    tiltX: 0,
    tiltY: 0,
    blur: 0,
  };
  const ranges = {
    rimStrength: [0, 100],
    rimWidth: [0, 16],
    rimAngle: [-180, 180],
    glow: [0, 42],
    shadowStrength: [0, 100],
    shadowX: [-60, 60],
    shadowY: [-60, 60],
    shadowBlur: [0, 50],
    brightness: [-100, 100],
    contrast: [-100, 100],
    saturation: [0, 200],
    tone: [0, 100],
    fadeAngle: [-180, 180],
    fadeStart: [0, 99],
    fadeEnd: [1, 100],
    focusX: [0, 100],
    focusY: [0, 100],
    zoom: [10, 300],
    tiltX: [-45, 45],
    tiltY: [-45, 45],
    blur: [0, 20],
  };
  const choices = { fade: ['none', 'linear', 'radial'], maskChannel: ['alpha', 'luma'] };
  const styles = {
    原色: { ...defaults },
    冰川: {
      shadows: '#081950',
      middle: '#298BEB',
      lights: '#95F4FF',
      tone: 75,
      contrast: 7,
      brightness: 3,
      saturation: 108,
      rimColor: '#98F6FF',
      rimStrength: 82,
      rimAngle: -50,
      rimWidth: 1.6,
      glow: 9,
      shadowColor: '#050D43',
      shadowStrength: 66,
      shadowX: -3,
      shadowY: 6,
      shadowBlur: 7,
    },
    鎏金: {
      shadows: '#300E25',
      middle: '#D97132',
      lights: '#FFE590',
      tone: 98,
      contrast: 6,
      brightness: 4,
      saturation: 98,
      rimColor: '#FFF4BB',
      rimStrength: 82,
      rimAngle: -45,
      rimWidth: 1.55,
      glow: 9,
      shadowColor: '#240521',
      shadowStrength: 72,
      shadowX: 1,
      shadowY: 5,
      shadowBlur: 9,
    },
    极光: {
      shadows: '#210856',
      middle: '#AC4CDF',
      lights: '#9CFCFF',
      tone: 88,
      contrast: 5,
      brightness: 1,
      saturation: 110,
      rimColor: '#FDB5FF',
      rimStrength: 86,
      rimAngle: -130,
      rimWidth: 1.65,
      glow: 13,
      shadowColor: '#260949',
      shadowStrength: 62,
      shadowX: 1,
      shadowY: 6,
      shadowBlur: 9,
    },
  };
  const styleKeys = Object.keys(styles.冰川);
  styles.原色 = Object.fromEntries(styleKeys.map((k) => [k, defaults[k]]));
  const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const sourceLimit = 1000000;
  const png = 'data:image/png;base64,';
  // The importer re-encodes raster files. Bound size before the browser decodes a JSON source.
  function url(src) {
    if (src === 'chromeHorse') return chromeHorseData;
    if (src === 'fundCalendar') return fundCalendarData;
    return src;
  }
  function validImage(src) {
    if (src === 'chromeHorse' || src === 'fundCalendar') return true;
    if (
      typeof src !== 'string' ||
      src.length > sourceLimit ||
      !src.startsWith(png + 'iVBORw0KGgoAAAANSUhEUg') ||
      (src.length - png.length) % 4 ||
      !/^[a-z0-9+/]+={0,2}$/i.test(src.slice(png.length))
    )
      return false;
    const head = atob(src.slice(png.length, png.length + 32));
    const dim = (i) =>
      ((head.charCodeAt(i) * 256 + head.charCodeAt(i + 1)) * 256 + head.charCodeAt(i + 2)) * 256 +
      head.charCodeAt(i + 3);
    return [dim(16), dim(20)].every((d) => d > 0 && d <= 1536);
  }
  function validate(n) {
    const check = (ok, k) => {
      if (!ok) throw Error('图片配置无效 · ' + n.id + '.' + k);
    };
    check(validImage(n.image), 'image');
    if ('mask' in n) check(validImage(n.mask), 'mask');
    if ('effects' in n) check(isObject(n.effects), 'effects');
    for (const [k, v] of Object.entries(n.effects || {})) {
      check(Object.hasOwn(defaults, k), 'effects.' + k);
      if (Object.hasOwn(ranges, k)) {
        const [lo, hi] = ranges[k];
        check(Number.isFinite(v) && v >= lo && v <= hi, k);
      } else if (Object.hasOwn(choices, k)) check(choices[k].includes(v), k);
      else if (k === 'invert') check(typeof v === 'boolean', k);
      else check(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), k);
    }
    const e = { ...defaults, ...n.effects };
    check(e.fadeStart < e.fadeEnd, '渐隐起点须小于终点');
    return [n.image, n.mask].reduce((s, v) => s + (v?.length || 0), 0);
  }
  function patch(scene, id, changes) {
    const n = Scene.find(Scene.validate(scene), id);
    if (n.component !== 'imageComposer' || !isObject(changes))
      throw Error('需要 imageComposer 图层和参数对象');
    const effects = { ...n.effects };
    for (const [k, v] of Object.entries(changes)) {
      if (!Object.hasOwn(defaults, k)) throw Error('不支持的图片参数 ' + k);
      if (v === null) delete effects[k];
      else effects[k] = v;
    }
    return Scene.patch(scene, id, { effects });
  }
  const cache = new Map();
  function load(src) {
    if (!cache.has(src)) {
      const img = new Image();
      img.src = url(src);
      const entry = img.decode().then(
        () => img,
        () => {
          throw Error('图片解码失败，请重新选择图片');
        },
      );
      cache.set(src, entry);
      if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    return cache.get(src);
  }
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d', { willReadFrequently: true });
  }
  const rad = (x) => (x * Math.PI) / 180;
  function palette(e) {
    const swatches = [e.shadows, e.middle, e.lights, '#FFFFFF'].map((hex) =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
    );
    const lut = new Uint8ClampedArray(768);
    for (let i = 0; i < 256; i++) {
      const [j, t] = i < 122 ? [0, i / 122] : i < 214 ? [1, (i - 122) / 92] : [2, (i - 214) / 41];
      for (let k = 0; k < 3; k++)
        lut[i * 3 + k] = swatches[j][k] * (1 - t) + swatches[j + 1][k] * t;
    }
    return lut;
  }
  function grade(c, e, mask) {
    if (!mask && !e.brightness && !e.contrast && e.saturation === 100 && !e.tone) return;
    const { width: w, height: h } = c.canvas,
      pixels = c.getImageData(0, 0, w, h),
      p = pixels.data;
    const a = mask?.getImageData(0, 0, w, h).data,
      colors = palette(e);
    const gain = 1 + e.contrast / 100,
      level = e.brightness * 2.55 + 128 * (1 - gain);
    const sat = (e.saturation / 100) * gain,
      t = e.tone / 100;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      if (a) {
        let m = a[i + 3] / 255;
        if (e.maskChannel === 'luma')
          m *= (a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722) / 255;
        p[i + 3] *= e.invert ? 1 - m : m;
      }
      const l = p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722,
        y = l * gain + level;
      const j = Math.min(255, Math.max(0, Math.round(y))) * 3;
      for (let k = 0; k < 3; k++)
        p[i + k] = (y + (p[i + k] - l) * sat) * (1 - t) + colors[j + k] * t;
    }
    c.putImageData(pixels, 0, 0);
  }
  // Inverse project a tilted plane. Bilinear weights use premultiplied alpha at cut-out edges.
  function tilt(c, e) {
    if (!e.tiltX && !e.tiltY) return;
    const { width: w, height: h } = c.canvas;
    const ax = rad(e.tiltX),
      ay = rad(e.tiltY),
      cx = Math.cos(ax),
      cy = Math.cos(ay);
    const sx = Math.sin(ax),
      sy = Math.sin(ay),
      d = Math.max(w, h) * 1.5;
    const src = c.getImageData(0, 0, w, h).data,
      out = c.createImageData(w, h),
      dst = out.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = x + 0.5 - w / 2,
          b = y + 0.5 - h / 2;
        const v = b / cx,
          u = (a - sx * sy * v) / cy,
          scale = d / (d - sy * u + sx * cy * v);
        const px = u * scale + w / 2 - 0.5,
          py = v * scale + h / 2 - 0.5;
        if (px <= -1 || py <= -1 || px >= w || py >= h) continue;
        const x0 = Math.floor(px),
          y0 = Math.floor(py),
          fx = px - x0,
          fy = py - y0;
        let r = 0,
          g = 0,
          bv = 0,
          alpha = 0;
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            if (x0 + i < 0 || y0 + j < 0 || x0 + i >= w || y0 + j >= h) continue;
            const q = ((y0 + j) * w + x0 + i) * 4;
            const wt = (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * src[q + 3];
            alpha += wt;
            r += wt * src[q];
            g += wt * src[q + 1];
            bv += wt * src[q + 2];
          }
        if (alpha) {
          const q = (y * w + x) * 4;
          dst[q] = r / alpha;
          dst[q + 1] = g / alpha;
          dst[q + 2] = bv / alpha;
          dst[q + 3] = alpha;
        }
      }
    c.putImageData(out, 0, 0);
  }
  function fade(c, e) {
    if (e.fade === 'none') return;
    const { width: w, height: h } = c.canvas;
    c.save();
    let ramp;
    if (e.fade === 'radial') {
      c.scale(w, h);
      ramp = c.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    } else {
      const a = rad(e.fadeAngle),
        dx = Math.cos(a),
        dy = Math.sin(a);
      const r = (Math.abs(dx) * w + Math.abs(dy) * h) / 2;
      ramp = c.createLinearGradient(w / 2 - dx * r, h / 2 - dy * r, w / 2 + dx * r, h / 2 + dy * r);
    }
    ramp.addColorStop(e.fadeStart / 100, '#ffffff');
    ramp.addColorStop(e.fadeEnd / 100, '#ffffff00');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = ramp;
    c.fillRect(0, 0, w, h);
    c.restore();
  }
  function paint(out, image, mask, n, original = false) {
    const { width: w, height: h } = out.canvas;
    const c = surface(w, h),
      e = { ...defaults, ...n.effects };
    const unit = Math.min(w / 390, h / 270);
    const k = (n.fit === 'cover' ? Math.max : Math.min)(
      w / image.naturalWidth,
      h / image.naturalHeight,
    );
    const dw = ((n.fit === 'stretch' ? w : image.naturalWidth * k) * e.zoom) / 100;
    const dh = ((n.fit === 'stretch' ? h : image.naturalHeight * k) * e.zoom) / 100;
    const position = (outer, inner, focus) => {
      const value = outer / 2 - (inner * focus) / 100;
      return n.fit === 'cover' && inner >= outer
        ? Math.max(outer - inner, Math.min(0, value))
        : value;
    };
    const rect = [position(w, dw, e.focusX), position(h, dh, e.focusY), dw, dh];
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, ...rect);
    out.clearRect(0, 0, w, h);
    if (original) {
      out.drawImage(c.canvas, 0, 0);
      return;
    }
    let mc;
    if (mask) {
      mc = surface(w, h);
      mc.drawImage(mask, ...rect);
    }
    grade(c, e, mc);
    tilt(c, e);
    fade(c, e);
    // Draw only a colored shadow by moving its source off the output surface.
    const cast = (color, strength, dx, dy, blur) => {
      out.save();
      out.globalAlpha = strength / 100;
      out.shadowColor = color;
      out.shadowBlur = blur * unit * 2;
      out.shadowOffsetX = w * 2 + dx * unit;
      out.shadowOffsetY = dy * unit;
      out.drawImage(c.canvas, -w * 2, 0);
      out.restore();
    };
    if (e.shadowStrength) cast(e.shadowColor, e.shadowStrength, e.shadowX, e.shadowY, e.shadowBlur);
    if (e.rimStrength) {
      if (e.glow) cast(e.rimColor, e.rimStrength, 0, 0, e.glow);
      if (e.rimWidth) {
        const edge = surface(w, h),
          angle = rad(e.rimAngle);
        edge.fillStyle = e.rimColor;
        edge.fillRect(0, 0, w, h);
        edge.globalCompositeOperation = 'destination-out';
        edge.drawImage(
          c.canvas,
          -Math.cos(angle) * e.rimWidth * unit,
          -Math.sin(angle) * e.rimWidth * unit,
        );
        c.globalCompositeOperation = 'source-atop';
        c.globalAlpha = e.rimStrength / 100;
        c.drawImage(edge.canvas, 0, 0);
      }
    }
    out.save();
    if (e.blur) out.filter = 'blur(' + e.blur * unit + 'px)';
    out.drawImage(c.canvas, 0, 0);
    out.restore();
  }
  // Track the most recent draw on each canvas so a late decode can never undo an edit.
  const pending = new WeakMap();
  function render(canvas, n, original = false) {
    const task = Promise.all([load(n.image), n.mask && !original ? load(n.mask) : null]).then(
      ([image, mask]) => {
        if (pending.get(canvas) !== task) return;
        paint(canvas.getContext('2d', { willReadFrequently: true }), image, mask, n, original);
      },
    );
    pending.set(canvas, task);
    task.catch((error) => {
      if (pending.get(canvas) === task && canvas.isConnected) {
        canvas.title = error.message;
        canvas.parentElement?.dispatchEvent(
          new CustomEvent('composererror', { bubbles: true, detail: error.message }),
        );
      }
    });
    return task;
  }
  function ready(root = document) {
    return Promise.all([...root.querySelectorAll('canvas')].map((c) => pending.get(c)));
  }
  return {
    validate,
    defaults,
    ranges,
    choices,
    styles,
    styleKeys,
    patch,
    load,
    render,
    ready,
    url,
    sourceLimit,
    validImage,
  };
})();
