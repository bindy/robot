// Shared by the studio, exported H5 and MCP. A frame depends only on scene and time.
const MotionDirector = (() => {
  const properties = {
    translateX: ['水平移动', -4096, 4096, -48, 0],
    translateY: ['垂直移动', -4096, 4096, 32, 0],
    opacity: ['不透明度', 0, 1, 0, 1],
    scale: ['缩放', 0.01, 6, 0.8, 1],
    rotate: ['旋转', -1080, 1080, -15, 0],
    revealX: ['横向展开', 0, 1, 0, 1],
    revealY: ['纵向展开', 0, 1, 0, 1],
    blur: ['模糊', 0, 40, 9, 0],
  };
  const curves = {
    linear: (t) => t,
    easeIn: (t) => t * t * t,
    easeOut: (t) => 1 - (1 - t) ** 3,
    easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    sine: (t) => (1 - Math.cos(t * Math.PI)) / 2,
  };
  const eases = {
    linear: '匀速',
    easeIn: '缓入',
    easeOut: '缓出',
    easeInOut: '缓入缓出',
    sine: '正弦',
  };
  const bounded = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const round = (x) => Math.round(x * 1000000) / 1000000;
  const key = (t, i) => t.id ?? '@' + i;
  const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  function validate(d, ids, rootId) {
    const check = (ok, k) => {
      if (!ok) throw Error('动效配置无效 · ' + k);
    };
    const fields = (obj, keys, where) => {
      check(isObject(obj), where);
      for (const k of Object.keys(obj)) check(keys.includes(k), where + '.' + k);
    };
    fields(
      d,
      ['trigger', 'duration', 'intro', 'pin', 'pinUntil', 'pinDistance', 'tracks'],
      'motionDirector',
    );
    check(['auto', 'scroll'].includes(d.trigger), 'trigger');
    check(
      Number.isInteger(d.duration) && bounded(d.duration, 100, 120000),
      '时长范围 100–120000 毫秒',
    );
    if ('pin' in d) check(typeof d.pin === 'boolean', 'pin');
    if ('intro' in d) check(bounded(d.intro, 0, 0.95), 'intro');
    if ('pinDistance' in d) check(bounded(d.pinDistance, 10, 6000), 'pinDistance');
    if ('pinUntil' in d) check(bounded(d.pinUntil, 0.01, 1), 'pinUntil');
    if (d.pin) check((d.pinUntil ?? 1) > (d.intro ?? 0), '停驻结束须晚于开场');
    check(Array.isArray(d.tracks) && d.tracks.length <= 100, '最多 100 条轨道');
    const names = new Set(),
      intervals = new Map();
    d.tracks.forEach((t, i) => {
      const at = '第 ' + (i + 1) + ' 条轨道';
      fields(t, ['id', 'target', 'property', 'start', 'end', 'from', 'to', 'ease', 'disabled'], at);
      if ('id' in t)
        check(
          typeof t.id === 'string' && /^[\w-]{1,64}$/.test(t.id) && !names.has(t.id),
          at + ' id 重复或无效',
        );
      names.add(key(t, i));
      check(ids.has(t.target) && t.target !== rootId, at + ' 需要有效的子图层 ID');
      check(
        typeof t.property === 'string' && Object.hasOwn(properties, t.property),
        at + ' property',
      );
      const [name, min, max] = properties[t.property];
      check(
        bounded(t.from, min, max) && bounded(t.to, min, max),
        at + ' ' + name + ' 范围 ' + min + '–' + max,
      );
      check(
        bounded(t.start, 0, 1) && bounded(t.end, 0, 1) && t.start < t.end,
        at + ' 需要 0 ≤ 起点 < 终点 ≤ 1',
      );
      if ('ease' in t)
        check(typeof t.ease === 'string' && Object.hasOwn(curves, t.ease), at + ' ease');
      if ('disabled' in t) check(typeof t.disabled === 'boolean', at + ' disabled');
      if (t.disabled) return;
      const k = t.target + '.' + t.property,
        previous = intervals.get(k) || [];
      check(
        !previous.some((p) => t.start < p.end && t.end > p.start),
        at + ' 与同一图层的「' + name + '」时间重叠',
      );
      previous.push(t);
      intervals.set(k, previous);
    });
  }
  function patch(scene, id, changes) {
    const d = Scene.validate(scene).motionDirector;
    if (!d || !isObject(changes)) throw Error('需要时间轴和轨道参数');
    const index = d.tracks.findIndex((t, i) => key(t, i) === id);
    if (index < 0) throw Error('未找到轨道 ' + id);
    if ('id' in changes) throw Error('不能修改轨道 id');
    const tracks = d.tracks.slice();
    tracks[index] = { ...tracks[index], ...changes };
    return Scene.patch(scene, scene.id, { motionDirector: { ...d, tracks } });
  }
  function value(t, p) {
    const u = clamp((p - t.start) / (t.end - t.start));
    return round(t.from + (t.to - t.from) * curves[t.ease ?? 'linear'](u));
  }
  function compile(d) {
    const groups = new Map();
    for (const t of d.tracks) {
      if (t.disabled) continue;
      if (!groups.has(t.target)) groups.set(t.target, new Map());
      const props = groups.get(t.target);
      if (!props.has(t.property)) props.set(t.property, []);
      props.get(t.property).push(t);
    }
    for (const props of groups.values())
      for (const tracks of props.values()) tracks.sort((a, b) => a.start - b.start);
    return groups;
  }
  function at(props, p) {
    const state = {};
    for (const [property, tracks] of props) {
      const t = tracks.findLast((x) => x.start <= p) ?? tracks[0];
      state[property] = value(t, p);
    }
    return state;
  }
  function create(host, d) {
    // Stop the old graphics clock before taking ownership of the same canvases.
    Graphics.play(host);
    const surfaces = [...host.querySelectorAll('canvas')].filter((c) => c.graphicAnimated);
    const targets = [];
    for (const [id, props] of compile(d)) {
      const el = host.querySelector('[data-id="' + id + '"]');
      if (!el) continue;
      const { transform, opacity, filter, clipPath, maskImage, maskComposite } = el.style;
      targets.push({
        id,
        el,
        props,
        base: { transform, opacity, filter, clipPath, maskImage, maskComposite },
        inert: el.inert,
      });
    }
    function seek(ms) {
      const p = clamp(ms / d.duration);
      const states = Object.create(null);
      for (const { id, el, props, base, inert } of targets) {
        const v = at(props, p),
          s = el.style;
        states[id] = v;
        // Stage-space translation precedes the original anchor transform.
        const tx = v.translateX ?? 0,
          ty = v.translateY ?? 0,
          r = v.rotate ?? 0,
          k = v.scale ?? 1;
        const parts = [];
        if (tx || ty) parts.push('translate(' + tx + 'px,' + ty + 'px)');
        if (base.transform) parts.push(base.transform);
        if (r) parts.push('rotate(' + r + 'deg)');
        if (k !== 1) parts.push('scale(' + k + ')');
        s.transform = parts.join(' ');
        if ('opacity' in v) s.opacity = String(round(Number(base.opacity || 1) * v.opacity));
        if ('blur' in v)
          s.filter = v.blur
            ? [base.filter, 'blur(' + v.blur + 'px)'].filter(Boolean).join(' ')
            : base.filter;
        const x = v.revealX ?? 1,
          y = v.revealY ?? 1;
        if ('revealX' in v || 'revealY' in v) {
          // Fade the leading edge of a reveal, especially on glowing ribbons.
          if (CSS.supports('mask-composite', 'intersect')) {
            const masks = [];
            for (const [progress, angle] of [
              [x, 90],
              [y, 180],
            ]) {
              if (progress >= 1) continue;
              const edge = progress * 120;
              masks.push(
                'linear-gradient(' +
                  angle +
                  'deg, black ' +
                  round(edge - 20) +
                  '%, transparent ' +
                  round(edge) +
                  '%)',
              );
            }
            s.maskImage = masks.join(',') || base.maskImage;
            s.maskComposite = masks.length === 2 ? 'intersect' : base.maskComposite;
          } else {
            s.clipPath =
              x === 1 && y === 1
                ? base.clipPath
                : 'inset(0 ' + round((1 - x) * 100) + '% ' + round((1 - y) * 100) + '% 0)';
          }
        }
        el.inert = inert || !x || !y || v.opacity === 0;
      }
      for (const canvas of surfaces) canvas.drawGraphics((p * d.duration) / 1000);
      host.dataset.motionProgress = String(round(p));
      return states;
    }
    function restore() {
      for (const { el, base, inert } of targets) {
        Object.assign(el.style, base);
        el.inert = inert;
      }
      for (const c of surfaces) c.drawGraphics(0);
      delete host.dataset.motionProgress;
    }
    return { seek, restore };
  }
  // The initial interval is timed, then the pinned interval and the natural page
  // scroll each map to their own part of the same timeline.
  function scrollProgress(d, offset, travel) {
    const start = d.intro ?? 0,
      stop = d.pin ? (d.pinUntil ?? 1) : start,
      hold = d.pin ? (d.pinDistance ?? 520) : 0;
    if (hold && offset < hold && travel > 0) return start + (stop - start) * clamp(offset / hold);
    if (!travel) return hold ? start + (1 - start) * clamp(offset / hold) : 1;
    return stop + (1 - stop) * clamp((offset - hold) / travel);
  }
  const sessions = new WeakMap();
  function runPage(host, d) {
    sessions.get(host)?.();
    const frame = create(host, d),
      wrapper = host.parentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController(),
      options = { signal: events.signal, passive: true };
    const initial = { position: host.style.position, top: host.style.top };
    const oldHeight = wrapper.style.height;
    let raf,
      done = false,
      travel = 0,
      loaded = false,
      hintTimeout;
    const style = Object.assign(document.createElement('style'), {
      textContent:
        '#motionProgress{position:fixed;top:0;left:0;right:0;height:3px;z-index:10;pointer-events:none;background:linear-gradient(90deg,#537fff,#87eaff,#ffd986);transform-origin:0 0}' +
        '#motionHint{position:fixed;z-index:9;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));font:500 12px/1.4 system-ui,sans-serif;letter-spacing:1px;color:#fff;padding:8px 16px;background:#0a143bde;box-shadow:0 2px 15px #02072455;border:1px solid #b4ceff70;border-radius:30px;width:auto;margin:0;cursor:pointer}' +
        '#motionHint[hidden],#motionProgress[hidden]{display:none}',
    });
    const hint = document.createElement('button'),
      line = document.createElement('div');
    hint.id = 'motionHint';
    hint.hidden = true;
    hint.type = 'button';
    hint.textContent = '向下滚动  ↓';
    line.id = 'motionProgress';
    line.hidden = true;
    document.head.append(style);
    document.body.append(line, hint);
    const draw = (p) => {
      frame.seek(clamp(p) * d.duration);
      line.style.transform = 'scaleX(' + clamp(p) + ')';
    };
    let scrollMode = false;
    function resetLayout() {
      Object.assign(host.style, initial);
      wrapper.style.height = oldHeight;
      hint.hidden = line.hidden = true;
      scrollMode = false;
    }
    function measure() {
      if (reduced.matches || d.trigger !== 'scroll') {
        resetLayout();
        return;
      }
      const height = host.offsetHeight;
      travel = Math.max(0, height - innerHeight);
      scrollMode = !!(travel || d.pin);
      if (scrollMode && d.pin) {
        wrapper.style.height = Math.max(height, innerHeight) + (d.pinDistance ?? 520) + 'px';
        Object.assign(host.style, { position: 'sticky', top: '0px' });
      }
      line.hidden = !scrollMode;
    }
    function onScroll() {
      if (!scrollMode || !loaded) return;
      if (!done && scrollY <= 0) return;
      done = true;
      cancelAnimationFrame(raf);
      hint.hidden = scrollY > 1 || !d.pin;
      clearTimeout(hintTimeout);
      if (!hint.hidden) hintTimeout = setTimeout(() => (hint.hidden = true), 3400);
      draw(scrollProgress(d, scrollY, travel));
    }
    function begin() {
      if (!loaded) return;
      cancelAnimationFrame(raf);
      measure();
      if (reduced.matches) {
        frame.restore();
        return;
      }
      done = false;
      if (scrollMode && scrollY > 0) return onScroll();
      const until = scrollMode ? (d.intro ?? 0) : 1;
      const start = performance.now();
      function tick(ts) {
        const p = Math.max(0, (ts - start) / d.duration);
        if (p >= until) {
          done = true;
          if (scrollMode) onScroll();
          else draw(1);
        } else {
          draw(p);
          raf = requestAnimationFrame(tick);
        }
      }
      tick(start);
    }
    hint.onclick = () =>
      scrollTo({ top: (d.pinDistance ?? 520) + Math.min(80, travel), behavior: 'smooth' });
    window.addEventListener('scroll', onScroll, options);
    window.addEventListener(
      'resize',
      () => {
        const wasScroll = scrollMode;
        measure();
        if (wasScroll !== scrollMode) begin();
        else if (scrollMode && done) onScroll();
      },
      options,
    );
    reduced.addEventListener('change', begin, options);
    if (!reduced.matches) draw(0);
    waitForArt(host).then(() => {
      if (!events.signal.aborted) {
        loaded = true;
        begin();
      }
    });
    sessions.set(host, () => {
      events.abort();
      clearTimeout(hintTimeout);
      cancelAnimationFrame(raf);
      resetLayout();
      line.remove();
      hint.remove();
      style.remove();
    });
  }
  return { properties, eases, key, validate, patch, create, scrollProgress, runPage };
})();
