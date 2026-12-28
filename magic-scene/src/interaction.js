// Interaction rules are data. No code, CSS selectors, HTML or navigation comes from an action.
const InteractionLayer = (() => {
  const triggers = { tap: '点击', longPress: '长按', drag: '拖拽' };
  const actions = {
    setState: '设置状态',
    increment: '数值累加',
    toggle: '切换开关',
    playAnimation: '播放动画',
    reset: '恢复初始状态',
  };
  const animations = { pulse: '脉冲', pop: '弹入', shake: '摇晃', burst: '星光绽放' };
  const compare = {
    eq: (a, b) => a === b,
    ne: (a, b) => a !== b,
    gte: (a, b) => a >= b,
    lte: (a, b) => a <= b,
  };
  const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const number = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  const scalar = (v) =>
    typeof v === 'boolean' || number(v, -1e6, 1e6) || (typeof v === 'string' && v.length <= 160);
  const name = (v) =>
    typeof v === 'string' &&
    /^[a-zA-Z][\w-]{0,47}$/.test(v) &&
    !Object.hasOwn(Object.prototype, v) &&
    v !== 'prototype';
  const allowed = (list, k) => typeof k === 'string' && Object.hasOwn(list, k);
  const getActions = (r) => (r.trigger === 'drag' ? r.onDrop.actions : r.actions);
  const matches = (state, when) =>
    (when || []).every((c) => compare[c.op ?? 'eq'](state[c.key], c.value));
  const tokens = /\{([a-zA-Z][\w-]{0,47})\}/g;
  const visual = (binding, state) =>
    binding.property === 'visible'
      ? matches(state, binding.when)
      : binding.template.replace(tokens, (_, k) => String(state[k]));
  function validate(cfg, scene) {
    const layers = new Map();
    Scene.walk(scene, (n) => {
      if (n !== scene) layers.set(n.id, n);
    });
    function check(ok, path) {
      if (!ok) throw Error('交互配置无效 · ' + path);
    }
    function fields(o, keys, path) {
      check(object(o), path);
      for (const k of Object.keys(o)) check(keys.includes(k), path + '.' + k);
    }
    fields(cfg, ['rules', 'bindings', 'state'], 'interactionLayer');
    const state = cfg.state;
    check(object(state) && Object.keys(state).length <= 40, 'state 最多 40 个状态');
    for (const [k, v] of Object.entries(state)) check(name(k) && scalar(v), '状态 ' + k);
    const valid = (k, v) => allowed(state, k) && scalar(v) && typeof state[k] === typeof v;
    function conditions(list, at) {
      check(Array.isArray(list) && list.length <= 8, at + ' 条件');
      for (const item of list) {
        fields(item, ['key', 'op', 'value'], at + ' 条件');
        const op = item.op === undefined ? 'eq' : item.op;
        check(
          allowed(compare, op) &&
            valid(item.key, item.value) &&
            (['eq', 'ne'].includes(op) || typeof item.value === 'number'),
          at + ' 条件或状态类型',
        );
      }
    }
    const ids = new Set(),
      events = new Set(),
      bindings = new Set();
    check(Array.isArray(cfg.rules) && cfg.rules.length <= 80, '最多 80 条规则');
    cfg.rules.forEach((r, i) => {
      const at = '第 ' + (i + 1) + ' 条规则';
      check(object(r) && allowed(triggers, r.trigger), at + ' trigger');
      const drag = r.trigger === 'drag';
      fields(
        r,
        [
          'id',
          'target',
          'trigger',
          'label',
          'disabled',
          'when',
          ...(drag ? ['constraints', 'onDrop', 'tapToDrop'] : ['actions']),
          ...(r.trigger === 'longPress' ? ['duration'] : []),
        ],
        at,
      );
      check(name(r.id) && !ids.has(r.id), at + ' id 重复或无效');
      ids.add(r.id);
      check(layers.has(r.target), at + ' 目标图层不存在');
      if ('label' in r) check(typeof r.label === 'string' && r.label.length <= 80, at + ' label');
      if ('disabled' in r) check(typeof r.disabled === 'boolean', at + ' disabled');
      if ('when' in r) conditions(r.when, at);
      if (!r.disabled) {
        check(!events.has(r.target), at + ' 同一图层已有启用的交互');
        events.add(r.target);
      }
      if ('duration' in r)
        check(
          Number.isInteger(r.duration) && number(r.duration, 200, 5000),
          at + ' 长按时长 200–5000 毫秒',
        );
      if (drag) {
        if ('tapToDrop' in r) check(typeof r.tapToDrop === 'boolean', at + ' tapToDrop');
        if ('constraints' in r) {
          fields(r.constraints, ['axis', 'bounds'], at + ' constraints');
          if ('axis' in r.constraints)
            check(['both', 'x', 'y'].includes(r.constraints.axis), at + ' axis');
          if ('bounds' in r.constraints)
            check(['none', 'parent'].includes(r.constraints.bounds), at + ' bounds');
        }
        fields(r.onDrop, ['target', 'actions'], at + ' onDrop');
        check(layers.has(r.onDrop.target) && r.target !== r.onDrop.target, at + ' 放置目标无效');
      }
      const sequence = getActions(r);
      check(
        Array.isArray(sequence) && sequence.length > 0 && sequence.length <= 16,
        at + ' 需要 1–16 个动作',
      );
      for (const a of sequence) {
        check(object(a) && allowed(actions, a.type), at + ' 动作类型');
        if (a.type === 'reset') {
          fields(a, ['type'], at);
          continue;
        }
        if (a.type === 'playAnimation') {
          fields(a, ['type', 'target', 'effect'], at);
          check(
            layers.has(a.target) && (!('effect' in a) || allowed(animations, a.effect)),
            at + ' 动画目标或效果',
          );
          continue;
        }
        fields(a, a.type === 'toggle' ? ['type', 'key'] : ['type', 'key', 'value'], at);
        check(allowed(state, a.key), at + ' 状态 ' + a.key);
        if (a.type === 'toggle') check(typeof state[a.key] === 'boolean', at + ' 需要布尔值');
        else
          check(
            valid(a.key, a.value) && (a.type !== 'increment' || typeof a.value === 'number'),
            at + ' 动作值类型',
          );
      }
    });
    if ('bindings' in cfg)
      check(Array.isArray(cfg.bindings) && cfg.bindings.length <= 100, '最多 100 条绑定');
    for (const b of cfg.bindings || []) {
      check(
        object(b) && layers.has(b.target) && ['visible', 'text'].includes(b.property),
        '绑定目标或属性',
      );
      const k = b.target + '.' + b.property;
      check(!bindings.has(k), '重复绑定 ' + k);
      bindings.add(k);
      if (b.property === 'visible') {
        fields(b, ['target', 'property', 'when'], k);
        conditions(b.when, k);
      } else {
        fields(b, ['target', 'property', 'template'], k);
        check(
          layers.get(b.target).component === 'text' &&
            typeof b.template === 'string' &&
            b.template.length <= 240,
          k + ' 需要文字图层与模板',
        );
        for (const m of b.template.matchAll(tokens))
          check(allowed(state, m[1]), k + ' 未知状态 ' + m[1]);
      }
    }
  }
  function patch(scene, id, changes) {
    const cfg = Scene.validate(scene).interactionLayer;
    if (!cfg || !object(changes) || 'id' in changes) throw Error('请指定可编辑的交互规则字段');
    const i = cfg.rules.findIndex((r) => r.id === id);
    if (i < 0) throw Error('找不到交互规则 ' + id);
    const rules = cfg.rules.slice();
    rules[i] = { ...rules[i], ...changes };
    return Scene.patch(scene, scene.id, { interactionLayer: { ...cfg, rules } });
  }
  function reduce(cfg, state, event) {
    const miss = (reason) => ({ state, reason, accepted: false, effects: [] });
    const r = cfg.rules.find((x) => !x.disabled && x.target === event.target);
    if (!r || !matches(state, r.when)) return miss('inactive');
    const tap = r.trigger === 'drag' && r.tapToDrop && event.type === 'tap';
    if (!tap && r.trigger !== event.type) return miss('trigger');
    if (r.trigger === 'drag' && !tap && event.dropTarget !== r.onDrop.target)
      return miss('outside');
    if (
      r.trigger === 'longPress' &&
      (!Number.isFinite(event.duration) || event.duration < (r.duration ?? 700))
    )
      return miss('tooShort');
    let next = { ...state };
    const effects = [];
    for (const a of getActions(r)) {
      if (a.type === 'reset') next = { ...cfg.state };
      if (a.type === 'setState') next[a.key] = a.value;
      if (a.type === 'toggle') next[a.key] = !next[a.key];
      if (a.type === 'increment')
        next[a.key] = Math.min(1e6, Math.max(-1e6, next[a.key] + a.value));
      if (a.type === 'playAnimation') effects.push(a);
    }
    return { state: next, accepted: true, rule: r.id, effects };
  }
  const layer = (host, id) => host.querySelector('[data-id="' + id + '"]');
  function visible(el) {
    return (
      !!el && !el.closest('[data-interaction-hidden],[inert]') && el.getClientRects().length > 0
    );
  }
  function paint(host, cfg, state = cfg.state) {
    const output = {};
    for (const b of cfg.bindings || []) {
      const el = layer(host, b.target);
      if (!el) continue;
      const v = visual(b, state);
      output[b.target + '.' + b.property] = v;
      if (b.property === 'text') {
        if (el.textContent !== v) el.textContent = v;
      } else {
        el.style.visibility = v ? '' : 'hidden';
        el.toggleAttribute('data-interaction-hidden', !v);
        if (!v) el.setAttribute('aria-hidden', 'true');
        else el.removeAttribute('aria-hidden');
      }
    }
    return output;
  }
  function session(host, cfg, initial) {
    let state = { ...(initial ?? cfg.state) };
    let values = paint(host, cfg, state);
    const dispatch = (event) => {
      if (!object(event) || !allowed(triggers, event.type) || typeof event.target !== 'string')
        throw Error('无效的交互事件');
      const rule = cfg.rules.find((r) => !r.disabled && r.target === event.target);
      if (
        rule &&
        (!visible(layer(host, rule.target)) ||
          (rule.trigger === 'drag' && !visible(layer(host, rule.onDrop.target))))
      )
        return { state, accepted: false, reason: 'hidden', effects: [] };
      const result = reduce(cfg, state, event);
      state = result.state;
      values = paint(host, cfg, state);
      return result;
    };
    return {
      dispatch,
      get state() {
        return { ...state };
      },
      get values() {
        return values;
      },
    };
  }
  function simulate(host, cfg, events) {
    if (!cfg || !Array.isArray(events) || events.length > 80)
      throw Error('需要交互配置及最多 80 个事件');
    const sim = session(host, cfg);
    const steps = events.map((e) => sim.dispatch(e));
    return { steps, state: sim.state, bindings: sim.values };
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(el, effect, overlay) {
    if (!el || reduced()) return;
    const frames = {
      shake: [
        { translate: '0' },
        { translate: '-5px' },
        { translate: '4px' },
        { translate: '-2px' },
        { translate: '0' },
      ],
      pulse: [{ scale: 1 }, { scale: 1.09 }, { scale: 0.99 }, { scale: 1 }],
      pop: [{ scale: 0.73, opacity: 0.45 }, { scale: 1.08 }, { scale: 0.98 }, { scale: 1 }],
    };
    el.animate(frames[effect] || frames.pop, {
      duration: effect === 'shake' ? 280 : 490,
      easing: 'ease-out',
    });
    if (effect !== 'burst') return;
    const b = el.getBoundingClientRect(),
      size = Math.min(b.width, b.height);
    for (let i = 0; i < 32; i++) {
      const dot = document.createElement('i'),
        a = (2 * Math.PI * i) / 32,
        d = size * (0.34 + ((i * 17) % 23) / 38);
      Object.assign(dot.style, {
        position: 'fixed',
        zIndex: 10000,
        pointerEvents: 'none',
        left: b.left + b.width / 2 + 'px',
        top: b.top + b.height * 0.46 + 'px',
        width: ((i % 4) + 1) * 3 + 'px',
        height: ((i % 4) + 1) * 3 + 'px',
        background: ['#FFFED8', '#FFC843', '#88FCFF', '#FF9E52'][i % 4],
        clipPath: 'polygon(50% 0,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0 50%,36% 36%)',
      });
      overlay.append(dot);
      const end = 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px)';
      const anim = dot.animate(
        [
          { transform: 'scale(0)' },
          { opacity: 1, offset: 0.6 },
          { transform: end + ' rotate(210deg)', opacity: 0 },
        ],
        { duration: 610 + (i % 5) * 92, easing: 'cubic-bezier(.12,.52,.4,1)' },
      );
      anim.onfinish = () => dot.remove();
    }
  }
  // Project client-space motion onto the element's translated coordinate system.
  // This also covers CSS zoom, editor scale and rotated parents.
  function projector(el, box) {
    const read = (x, y) => {
      el.style.translate = x + 'px ' + y + 'px';
      const b = el.getBoundingClientRect();
      return [(b.left - box.left) / 100, (b.top - box.top) / 100];
    };
    const [a, b] = read(100, 0),
      [c, d] = read(0, 100),
      det = a * d - b * c || 1;
    el.style.translate = '';
    return (x, y) => (x * d - y * c) / det + 'px ' + (y * a - x * b) / det + 'px';
  }
  const activeSessions = new WeakMap();
  function mount(host, cfg, { initial, onChange } = {}) {
    activeSessions.get(host)?.destroy();
    const model = session(host, cfg, initial),
      controller = new AbortController(),
      restore = [];
    const overlay = document.createElement('div'),
      announcement = document.createElement('span');
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      pointerEvents: 'none',
      overflow: 'hidden',
    });
    Object.assign(announcement.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(100%)',
    });
    announcement.setAttribute('aria-live', 'polite');
    document.body.append(overlay, announcement);
    let pointer = null;
    const controls = [];
    const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: controller.signal });
    const available = (el, r) =>
      visible(el) &&
      matches(model.state, r.when) &&
      (r.trigger !== 'drag' || visible(layer(host, r.onDrop.target)));
    function sync() {
      for (const [el, r] of controls) {
        const active = available(el, r);
        el.tabIndex = active ? 0 : -1;
        el.setAttribute('aria-disabled', String(!active));
        el.style.cursor = !active ? 'default' : r.trigger === 'drag' ? 'grab' : 'pointer';
        el.style.touchAction = active && r.trigger !== 'tap' ? 'none' : 'manipulation';
      }
    }
    function fire(el, r, event) {
      if (!available(el, r)) return;
      const result = model.dispatch(event);
      if (!result.accepted) return;
      sync();
      for (const a of result.effects) animate(layer(host, a.target), a.effect || 'pulse', overlay);
      announcement.textContent =
        Object.entries(model.values)
          .filter(([k]) => k.endsWith('.text') && visible(layer(host, k.split('.')[0])))
          .map(([, v]) => v)
          .join('，') ||
        r.label ||
        r.id;
      onChange?.(model.state, result);
    }
    function tap(el, r, keyboard = false) {
      if (r.trigger === 'drag' && !keyboard && !r.tapToDrop) return;
      const type = keyboard ? r.trigger : 'tap';
      fire(el, r, {
        type,
        target: r.target,
        duration: r.duration ?? 700,
        dropTarget: r.onDrop?.target,
      });
    }
    function release() {
      const g = pointer;
      if (!g) return;
      pointer = null;
      clearTimeout(g.timer);
      g.progress?.remove();
      if (g.el.hasPointerCapture(g.id)) g.el.releasePointerCapture(g.id);
      g.el.style.zIndex = g.z;
      g.el.style.translate = g.translate;
      if (g.drop) g.drop.style.outline = g.outline;
      sync();
      return g;
    }
    const bounded = (val, lo, hi) => Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), val));
    function move(e) {
      const g = pointer;
      if (!g || e.pointerId !== g.id) return;
      let x = e.clientX - g.x,
        y = e.clientY - g.y;
      if (g.rule.trigger === 'longPress') {
        if (Math.hypot(x, y) > 14) release();
        return;
      }
      const { axis = 'both', bounds = 'parent' } = g.rule.constraints || {};
      const { parent: p, box: b } = g;
      if (Math.hypot(x, y) > 5) g.moved = true;
      if (!g.moved) return;
      if (bounds === 'parent') {
        x = bounded(x, p.left - b.left, p.right - b.right);
        y = bounded(y, p.top - b.top, p.bottom - b.bottom);
      }
      if (axis === 'x') y = 0;
      if (axis === 'y') x = 0;
      g.el.style.translate = g.delta(x, y);
      const pos = g.el.getBoundingClientRect(),
        d = g.drop.getBoundingClientRect(),
        cx = pos.left + pos.width / 2,
        cy = pos.top + pos.height / 2;
      g.hit = cx >= d.left && cx <= d.right && cy >= d.top && cy <= d.bottom;
      g.drop.style.outline = g.hit ? '2px dashed #FFDB75' : g.outline;
    }
    function down(e, el, r) {
      if (pointer || !e.isPrimary || e.button !== 0 || !available(el, r)) return;
      e.stopPropagation();
      e.preventDefault();
      const box = el.getBoundingClientRect();
      const g = (pointer = {
        el,
        rule: r,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        box,
        z: el.style.zIndex,
        translate: el.style.translate,
      });
      el.setPointerCapture(e.pointerId);
      if (r.trigger === 'longPress') {
        const ms = r.duration ?? 700,
          bar = document.createElement('div'),
          fill = document.createElement('div');
        Object.assign(bar.style, {
          position: 'fixed',
          left: box.left + box.width * 0.18 + 'px',
          top: box.bottom - 10 + 'px',
          height: '6px',
          width: box.width * 0.64 + 'px',
          borderRadius: '9px',
          background: '#13122fd9',
          overflow: 'hidden',
          boxShadow: '0 0 8px #15154488',
        });
        Object.assign(fill.style, {
          background: 'linear-gradient(90deg,#ff9c16,#fff8b2)',
          height: '100%',
          transformOrigin: '0 0',
        });
        bar.append(fill);
        overlay.append(bar);
        g.progress = bar;
        fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
          duration: ms,
          fill: 'forwards',
        });
        g.timer = setTimeout(() => {
          if (pointer !== g) return;
          release();
          fire(el, r, { type: 'longPress', target: r.target, duration: ms });
        }, ms);
      } else {
        g.drop = layer(host, r.onDrop.target);
        g.outline = g.drop.style.outline;
        g.parent = el.parentElement.getBoundingClientRect();
        g.delta = projector(el, box);
        el.style.zIndex = 99;
        el.style.cursor = 'grabbing';
      }
    }
    const stop = (ev) => {
      if (pointer?.id === ev.pointerId) release();
    };
    for (const r of cfg.rules) {
      const el = layer(host, r.target);
      if (!el || r.disabled) continue;
      const attrs = ['role', 'aria-label', 'aria-disabled', 'tabindex'];
      const old = attrs.map((a) => el.getAttribute(a));
      const { pointerEvents, touchAction, userSelect, cursor } = el.style;
      restore.push(() => {
        attrs.forEach((a, i) =>
          old[i] === null ? el.removeAttribute(a) : el.setAttribute(a, old[i]),
        );
        Object.assign(el.style, { pointerEvents, touchAction, userSelect, cursor });
      });
      controls.push([el, r]);
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', r.label || el.textContent || r.target);
      Object.assign(el.style, { pointerEvents: 'auto', userSelect: 'none' });
      listen(el, 'keydown', (e) => {
        if (e.target === el && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat && !pointer) tap(el, r, true);
        }
      });
      listen(el, 'click', (e) => {
        e.stopPropagation();
        if (!pointer && (r.trigger === 'tap' || e.detail === 0)) tap(el, r, e.detail === 0);
      });
      if (r.trigger === 'tap') continue;
      listen(el, 'contextmenu', (e) => e.preventDefault());
      listen(el, 'pointerdown', (e) => down(e, el, r));
      listen(el, 'pointermove', move);
      listen(el, 'pointerup', (e) => {
        if (pointer?.id !== e.pointerId) return;
        move(e);
        const g = release();
        if (!g) return;
        if (r.trigger === 'longPress') {
          animate(el, 'shake', overlay);
          return;
        }
        if (!g.moved) tap(el, r);
        else if (g.hit)
          fire(el, r, { type: 'drag', target: r.target, dropTarget: r.onDrop.target });
        else animate(el, 'shake', overlay);
      });
      listen(el, 'pointercancel', stop);
      listen(el, 'lostpointercapture', stop);
    }
    listen(window, 'blur', release);
    listen(document, 'visibilitychange', () => {
      if (document.hidden) release();
    });
    sync();
    const api = {
      get state() {
        return model.state;
      },
      destroy() {
        release();
        controller.abort();
        overlay.remove();
        announcement.remove();
        for (const fn of restore) fn();
        activeSessions.delete(host);
      },
    };
    activeSessions.set(host, api);
    return api;
  }
  return {
    validate,
    patch,
    paint,
    mount,
    simulate,
    triggers,
    actions,
    animations,
    getActions,
    matches,
  };
})();
