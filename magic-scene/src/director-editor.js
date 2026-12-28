// A non-destructive editor. The scene contains the score, never the sampled styles.
const directorUI = (() => {
  const M = MotionDirector;
  let editing = false,
    active = null,
    player = null,
    ms = 0,
    raf = 0,
    filter = false;
  const config = () => current.motionDirector;
  const tracks = () => config()?.tracks || [];
  const index = () => tracks().findIndex((t, i) => M.key(t, i) === active);
  const selectedTrack = () => tracks()[index()];
  const label = (id) => Scene.find(current, id).name || id;
  const trim = (n, d = 4) => Number(n.toFixed(d));
  const pct = (n) => n * 100 + '%';
  const limit = (x, a, b) => Math.max(a, Math.min(x, b));
  const targetList = () => {
    const list = [];
    Scene.walk(current, (n, depth) => {
      if (depth) list.push([n.id, '　'.repeat(depth - 1) + (n.name || n.id) + ' · ' + n.id]);
    });
    return list;
  };
  const colors = {
    translateX: '#5659d9',
    translateY: '#5659d9',
    scale: '#087f8d',
    rotate: '#087f8d',
    revealX: '#c16613',
    revealY: '#c16613',
    opacity: '#944dce',
    blur: '#cf5378',
  };
  function pause() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    $('timelinePlay').replaceChildren(icon('play', 16));
    $('timelinePlay').title = '播放';
  }
  function seek(time, follow = false) {
    const d = config();
    if (!d || !player) return;
    ms = limit(time, 0, d.duration);
    const p = ms / d.duration;
    player.seek(ms);
    $('director').style.setProperty('--progress', pct(p));
    $('timelineTime').value = (ms / 1000).toFixed(2) + ' s';
    $('seek').value = ms;
    if (follow && d.trigger === 'scroll') {
      const stage = $('stage');
      const release = d.pin ? (d.pinUntil ?? 1) : (d.intro ?? 0);
      const travel = Math.max(0, stage.scrollHeight - stage.clientHeight);
      if (release < 1) stage.scrollTop = limit((p - release) / (1 - release), 0, 1) * travel;
    }
  }
  function play() {
    if (raf) return pause();
    if (!config()) return;
    const begin = performance.now(),
      start = ms >= config().duration ? 0 : ms;
    $('timelinePlay').replaceChildren(icon('pause', 16));
    $('timelinePlay').title = '暂停';
    let last = 0;
    function tick(now) {
      if (!config() || document.hidden || !$('library').hidden) return pause();
      if (now - last >= 32) {
        seek(start + now - begin, true);
        last = now;
        if (ms >= config().duration) return pause();
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  function leave() {
    editing = false;
    $('effectsTab').classList.remove('active');
  }
  function enter() {
    interactionUI.leave();
    editing = true;
    drawingUI.reset();
    $('effectsTab').classList.add('active');
    $('properties').classList.remove('active');
    $('json').classList.remove('active');
    $('inspector').hidden = false;
    $('editor').hidden = true;
  }
  function layer(id, trackId) {
    if (dirty) return toast('请先应用或放弃 JSON 草稿');
    pause();
    enter();
    selected = id;
    const i = tracks().findIndex((t) => t.target === id);
    const matches = tracks().some((t, j) => t.target === id && M.key(t, j) === trackId);
    active = matches ? trackId : i === -1 ? null : M.key(tracks()[i], i);
    tree();
    inspect();
    outline();
    lanes();
    $('inspector').scrollTop = 0;
    if (mobile() && !trackId) pane('right');
  }
  function open(scene = directorScene) {
    if (dirty) return toast('请先应用或放弃 JSON 草稿');
    width = scene.id === 'weekly' ? 390 : 768;
    $('width').value = String(width);
    pane('middle');
    enter();
    folded.clear();
    filter = false;
    zoom = null;
    if (scene.id === 'weekly') {
      for (const id of [
        'sky',
        'wake1',
        'wake2',
        'logo',
        'review',
        'macroSection',
        'allocationSection',
        'strategySection',
        'foot',
      ])
        folded.add(id);
    }
    const t = scene.motionDirector.tracks[0];
    active = M.key(t, 0);
    selected = t.target;
    ms = scene.id === 'weekly' ? 1980 : 2150;
    $('director').classList.remove('collapsed');
    save(scene);
    for (const id of ['stage', 'lanes', 'tree', 'inspector']) $(id).scrollTop = 0;
  }
  function update(patch) {
    try {
      save(Scene.patch(current, current.id, { motionDirector: { ...config(), ...patch } }));
      return true;
    } catch (e) {
      toast(e.message);
      redraw();
      return false;
    }
  }
  function patch(id, changes) {
    try {
      save(M.patch(current, id, changes));
      return true;
    } catch (e) {
      toast(e.message);
      redraw();
      return false;
    }
  }
  function add() {
    if (dirty) return toast('请先应用或放弃 JSON 草稿');
    const target = selected === current.id ? targetList()[0]?.[0] : selected;
    if (!target) return toast('请先添加一个子图层');
    const base = config() || { duration: 3000, trigger: 'auto', tracks: [] };
    const used = base.tracks.filter((t) => !t.disabled && t.target === target);
    const property =
      ['opacity', 'translateY', 'translateX', 'scale', 'rotate', 'revealX', 'revealY', 'blur'].find(
        (prop) => !used.some((t) => prop === t.property),
      ) ||
      used.find(
        (t) => t.end < 0.98 && !used.some((x) => x.property === t.property && x.end > t.end),
      )?.property;
    if (!property) return toast('当前图层没有空余轨道，请调整已有轨道');
    let i = 1;
    while (base.tracks.some((t) => t.id === 'track' + i)) i++;
    const [, , , from, to] = M.properties[property];
    const start = Math.max(
      ...used.filter((t) => t.property === property).map((t) => t.end),
      limit(trim(ms / base.duration), 0, 0.8),
    );
    const item = {
      id: 'track' + i,
      target,
      property,
      from,
      to,
      start,
      end: Math.min(1, trim(start + 0.2, 6)),
      ease: 'easeOut',
    };
    selected = target;
    active = item.id;
    enter();
    if (update({ ...base, tracks: [...base.tracks, item] })) {
      $('director').classList.remove('collapsed');
      $('lanes').scrollTop = $('lanes').scrollHeight;
      $('inspector').scrollTop = 0;
      if (mobile()) pane('right');
    }
  }
  function focusTarget(t) {
    const layer = $('scene').querySelector('[data-id="' + t.target + '"]');
    if (!layer) return;
    const stage = $('stage'),
      box = layer.getBoundingClientRect(),
      rect = stage.getBoundingClientRect();
    if (box.top < rect.top || box.bottom > rect.bottom)
      stage.scrollTop += box.top - rect.top - (rect.height - box.height) / 2;
  }
  function choose(t, i) {
    layer(t.target, M.key(t, i));
    seek((t.start + t.end) * 0.5 * config().duration);
    focusTarget(t);
  }
  function drag(e, t, i, bar) {
    if (e.button !== 0 || dirty) return;
    e.preventDefault();
    e.stopPropagation();
    pause();
    const mode = e.target.dataset.edge || 'move';
    const line = bar.parentElement,
      begin = e.clientX,
      width = line.clientWidth;
    const original = current;
    let changed = false,
      start = t.start,
      end = t.end;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (ev) => {
      if (current !== original) return;
      const dx = (ev.clientX - begin) / Math.max(1, width);
      if (Math.abs(ev.clientX - begin) < 3 && !changed) return;
      changed = true;
      if (mode === 'start') start = limit(trim(t.start + dx, 3), 0, t.end - 0.001);
      else if (mode === 'end') end = limit(trim(t.end + dx, 3), t.start + 0.001, 1);
      else {
        start = limit(trim(t.start + dx, 3), 0, 1 - t.end + t.start);
        end = trim(start + t.end - t.start, 6);
      }
      bar.style.left = pct(start);
      bar.style.width = pct(end - start);
      const pointer = mode === 'end' ? end : start;
      $('director').style.setProperty('--progress', pct(pointer));
      $('timelineTime').value = ((pointer * config().duration) / 1000).toFixed(2) + ' s';
    };
    bar.onpointerup = () => {
      bar.onpointermove = bar.onpointerup = bar.onpointercancel = null;
      if (current !== original) return;
      if (!changed) return choose(t, i);
      selected = t.target;
      active = M.key(t, i);
      enter();
      if (patch(active, { start: trim(start, 6), end: trim(end, 6) })) {
        seek((mode === 'end' ? end : start) * config().duration);
        focusTarget(t);
      }
    };
    bar.onpointercancel = () => {
      lanes();
      seek(ms);
    };
  }
  function lanes() {
    const d = config();
    if (!d) return;
    const list = $('lanes'),
      pos = list.scrollTop;
    list.replaceChildren();
    $('focusLayer').setAttribute('aria-pressed', filter);
    let count = 0;
    tracks().forEach((t, i) => {
      if (filter && selected !== t.target) return;
      count++;
      const id = M.key(t, i),
        row = elem('div', 'lane');
      row.dataset.track = id;
      row.style.setProperty('--track', colors[t.property]);
      row.classList.toggle('chosen', active === id);
      row.classList.toggle('muted', !!t.disabled);
      const name = btn(
        '',
        () => choose(t, i),
        null,
        label(t.target) + ' · ' + M.properties[t.property][0],
      );
      name.className = 'laneName';
      const shortLabel = {
        translateX: '横移',
        translateY: '纵移',
        opacity: '透明',
        scale: '缩放',
        rotate: '旋转',
        blur: '模糊',
        revealX: '横展',
        revealY: '纵展',
      };
      name.append(
        elem('i'),
        elem('span', '', label(t.target)),
        elem('small', '', M.properties[t.property][0]),
        elem('small', 'shortProperty', shortLabel[t.property]),
      );
      const line = elem('div', 'trackLine'),
        clip = elem('button', 'clip');
      clip.title =
        name.title +
        ' · ' +
        trim((t.start * d.duration) / 1000) +
        '–' +
        trim((t.end * d.duration) / 1000) +
        ' s';
      clip.setAttribute('aria-label', clip.title);
      const left = elem('i'),
        right = elem('i');
      left.dataset.edge = 'start';
      right.dataset.edge = 'end';
      clip.append(left, elem('span', '', t.from + ' → ' + t.to), right);
      clip.style.left = pct(t.start);
      clip.style.width = pct(t.end - t.start);
      clip.onpointerdown = (e) => drag(e, t, i, clip);
      clip.onclick = (e) => {
        e.stopPropagation();
        if (!e.detail) choose(t, i);
      };
      line.onclick = (e) => {
        if (e.target !== line) return;
        pause();
        seek(
          (d.duration * (e.clientX - line.getBoundingClientRect().left)) / line.clientWidth,
          true,
        );
      };
      line.append(clip);
      row.append(name, line);
      list.append(row);
    });
    $('laneCount').textContent = count + ' 条轨道';
    if (!count)
      list.append(elem('div', 'emptyTracks', '当前没有轨道。选中图层后点击「＋ 轨道」。'));
    list.scrollTop = pos;
  }
  function refresh() {
    pause();
    player = null;
    const d = config();
    $('director').hidden = !d;
    $('directorOpen').classList.toggle('isOn', !!d);
    if (!d) {
      active = null;
      filter = false;
      ms = 0;
      return;
    }
    if (selectedTrack()?.target !== selected) {
      const i = tracks().findIndex((t) => t.target === selected);
      active = i < 0 ? null : M.key(tracks()[i], i);
    }
    const ticks = $('ticks');
    ticks.replaceChildren();
    const steps = mobile() ? 4 : 8;
    $('director').style.setProperty('--division', 100 / steps + '%');
    for (let i = 0; i <= steps; i++) {
      const stamp = elem('span', '', trim((d.duration * i) / steps / 1000, 2) + 's');
      stamp.style.left = pct(i / steps);
      ticks.append(stamp);
    }
    const cursor = elem('input');
    cursor.id = 'seek';
    Object.assign(cursor, { type: 'range', min: 0, max: d.duration, step: 1 });
    cursor.setAttribute('aria-label', '时间轴位置');
    cursor.oninput = () => {
      pause();
      seek(+cursor.value, true);
    };
    ticks.append(cursor);
    $('timelineLength').textContent = '/ ' + (d.duration / 1000).toFixed(2) + ' s';
    lanes();
    player = M.create($('scene'), d);
    seek(ms);
  }
  function inspector(n, { group, row, field }) {
    const d = config(),
      t = selectedTrack();
    const top = group();
    const title = row(icon('director', 19), elem('h3', '', '动画导演'), elem('span', 'grow'));
    title.classList.add('directorTitle');
    top.append(title);
    const action = (text, fn, ico, klass = 'secondary') => {
      const b = btn(text, fn, ico);
      b.className = klass;
      return b;
    };
    if (!d) {
      top.append(
        elem('div', 'description', '为当前页面添加时间轴，按图层设置入场顺序与动画参数。'),
        action(
          '新建时间轴',
          () => update({ trigger: 'auto', duration: 3000, tracks: [] }),
          'plus',
          'primary',
        ),
      );
      group('载入示例').append(
        action('一周财富点睛 · 滚动', () => open(), 'phone'),
        action('逐日 · 自动播放', () => open(solarDirector), 'play'),
      );
      return;
    }
    const select = (name, list, current, fn) => {
      const input = elem('select');
      input.setAttribute('aria-label', name);
      for (const [key, text] of list) input.add(new Option(text, key));
      input.value = current;
      input.onchange = () => fn(input.value);
      return field(name, input);
    };
    const number = (name, v, fn, min, max, step = 0.01) => {
      const input = elem('input');
      Object.assign(input, { type: 'number', min, max, step, value: trim(v, 6) });
      input.setAttribute('aria-label', name);
      input.onchange = () => {
        if (!Number.isFinite(input.valueAsNumber)) {
          inspect();
          return;
        }
        fn(input.valueAsNumber);
      };
      return field(name, input);
    };
    const toggle = (text, on, fn) => {
      const label = elem('label', 'check'),
        input = elem('input');
      input.type = 'checkbox';
      input.checked = on;
      input.onchange = () => fn(input.checked);
      label.append(input, text);
      return label;
    };
    const mode = elem('div', 'layout');
    for (const [key, name] of [
      ['scroll', '滚动驱动'],
      ['auto', '自动播放'],
    ]) {
      const b = btn(name, () => update({ trigger: key }), key === 'scroll' ? 'vertical' : 'play');
      b.classList.toggle('active', key === d.trigger);
      mode.append(b);
    }
    top.append(mode);
    const duration = number(
      '总时长 (秒)',
      d.duration / 1000,
      (x) => {
        const old = ms;
        ms = (ms * x * 1000) / d.duration;
        if (!update({ duration: Math.round(x * 1000) })) seek(old);
      },
      0.1,
      120,
      0.1,
    );
    if (d.trigger === 'scroll') {
      top.append(
        row(
          duration,
          number('开场占比 %', (d.intro ?? 0) * 100, (x) => update({ intro: x / 100 }), 0, 95, 1),
        ),
      );
      top.append(toggle('首屏停驻', !!d.pin, (pin) => update({ pin })));
      if (d.pin)
        top.append(
          row(
            number(
              '停驻距离 (px)',
              d.pinDistance ?? 520,
              (x) => update({ pinDistance: x }),
              10,
              6000,
              10,
            ),
            number(
              '停驻结束 %',
              (d.pinUntil ?? 1) * 100,
              (x) => update({ pinUntil: x / 100 }),
              1,
              100,
              1,
            ),
          ),
        );
    } else top.append(duration);
    const g = group();
    if (!t) {
      g.append(
        elem('h3', '', n === current ? '选择子图层' : n.name || n.id),
        elem('div', 'description', '从左侧图层或下方时间轴选择对象。'),
        action('添加轨道', add, 'plus'),
      );
    } else {
      const edit = (changes) => patch(active, changes);
      const heading = row(
        elem('i', 'trackDot'),
        elem('h3', '', '轨道参数'),
        elem('span', 'grow'),
        toggle('启用', !t.disabled, (on) => edit({ disabled: !on })),
      );
      heading.style.setProperty('--track', colors[t.property]);
      g.append(heading);
      const [name, lo, hi] = M.properties[t.property];
      g.append(
        select('目标图层', targetList(), t.target, (target) => {
          selected = target;
          if (!edit({ target })) {
            selected = t.target;
            active = M.key(t, tracks().indexOf(t));
            redraw();
          }
        }),
      );
      g.append(
        row(
          select(
            '动画属性',
            Object.entries(M.properties).map(([k, v]) => [k, v[0]]),
            t.property,
            (property) => {
              const [, , , from, to] = M.properties[property];
              edit({ property, from, to });
            },
          ),
          select('缓动', Object.entries(M.eases), t.ease ?? 'linear', (ease) => edit({ ease })),
        ),
      );
      g.append(
        row(
          number('起始值', t.from, (x) => edit({ from: x }), lo, hi),
          number('结束值', t.to, (x) => edit({ to: x }), lo, hi),
        ),
      );
      const sec = d.duration / 1000;
      g.append(
        row(
          number('开始 (秒)', t.start * sec, (x) => edit({ start: trim(x / sec, 6) }), 0, sec),
          number('结束 (秒)', t.end * sec, (x) => edit({ end: trim(x / sec, 6) }), 0, sec),
        ),
      );
      const jump = action(
        '定位图层',
        () => {
          seek((d.duration * (t.start + t.end)) / 2);
          pane('middle');
          focusTarget(t);
        },
        'fit',
      );
      const del = action(
        '删除轨道',
        () => {
          const list = tracks().filter((x) => x !== t);
          update({ tracks: list });
        },
        'trash',
      );
      g.append(row(jump, del));
    }
    const footer = group('时间轴');
    footer.append(
      elem('div', 'description', '拖动色块移动时间，拖动两端调整长度。点击标尺跳转到指定画面。'),
    );
    footer.append(
      action(
        '移除时间轴',
        () => {
          leave();
          tab(false);
          change({ motionDirector: null }, current.id);
        },
        'trash',
      ),
    );
  }
  function setup() {
    $('effectsTab').onclick = () => layer(selected, selectedTrack() ? active : undefined);
    $('directorOpen').onclick = () => (config() ? layer(selected, active) : open());
    $('addTrack').onclick = add;
    $('timelinePlay').onclick = play;
    $('timelineReset').onclick = () => {
      pause();
      seek(0, true);
    };
    $('focusLayer').onclick = () => {
      filter = !filter;
      lanes();
    };
    $('collapseTimeline').onclick = () => {
      const small = $('director').classList.toggle('collapsed');
      $('collapseTimeline').replaceChildren(icon(small ? 'up' : 'down'));
      $('collapseTimeline').title = small ? '展开时间轴' : '折叠时间轴';
    };
    $('watch').onclick = () => {
      if (dirty) return toast('请先处理 JSON 草稿');
      pause();
      $('filmDialog').showModal();
      $('film').srcdoc = exportMarkup();
    };
    $('watchAgain').onclick = () => {
      $('film').srcdoc = exportMarkup();
    };
    $('filmDialog').addEventListener('close', () => {
      $('film').removeAttribute('srcdoc');
    });
    const route = () => {
      if (location.hash === '#director') open();
      if (location.hash === '#solar-director') open(solarDirector);
      if (location.hash === '#assets') pause();
    };
    window.addEventListener('hashchange', route);
    route();
  }
  return {
    open,
    setup,
    refresh,
    inspector,
    layer,
    leave,
    get editing() {
      return editing;
    },
    get milliseconds() {
      return ms;
    },
  };
})();
