const interactionUI = (() => {
  const engine = InteractionLayer;
  let editing = false,
    trial = null,
    active = null;
  const config = () => current.interactionLayer;
  function status(state, rule) {
    const cfg = config();
    $('interactionBar').hidden = !cfg;
    $('interactionOpen').classList.toggle('isOn', !!cfg);
    $('trial').querySelector('span').textContent = trial ? '结束试玩' : '画布试玩';
    $('restartTrial').hidden = !trial;
    if (!cfg) return;
    const msg = $('interactionStatus');
    if (trial) {
      const values = Object.entries(state).map(([k, v]) => k + ' = ' + String(v));
      msg.textContent = (rule ? rule + ' · ' : '') + (values.join('  ·  ') || '试玩中');
    } else
      msg.textContent =
        cfg.rules.filter((r) => !r.disabled).length +
        ' 条交互 · ' +
        Object.keys(cfg.state).length +
        ' 个状态';
    msg.title = msg.textContent;
  }
  function stop() {
    if (!trial) return;
    trial.destroy();
    trial = null;
    if (config()) engine.paint($('scene'), config());
    status();
    outline();
  }
  function start() {
    if (dirty) return toast('请先处理 JSON 草稿');
    stop();
    trial = engine.mount($('scene'), config(), {
      onChange: (state, result) => status(state, result.rule),
    });
    status(trial.state);
    outline();
  }
  function refresh() {
    trial?.destroy();
    trial = null;
    status();
    if (current.id === 'treasure') $('motionBar').hidden = true;
    for (const rule of config()?.rules || []) {
      const el = $('scene').querySelector('[data-id="' + rule.target + '"]');
      if (el) el.style.pointerEvents = 'auto';
    }
  }
  function leave() {
    stop();
    editing = false;
    $('interactionTab').classList.remove('active');
  }
  function enter() {
    tab(false);
    drawingUI.reset();
    editing = true;
    $('interactionTab').classList.add('active');
    $('properties').classList.remove('active');
  }
  function layer(id, ruleId) {
    if (dirty) return toast('请先处理 JSON 草稿');
    enter();
    selected = id;
    active = ruleId;
    tree();
    inspect();
    outline();
    $('inspector').scrollTop = 0;
    if (mobile()) pane('right');
  }
  function open() {
    if (dirty) return toast('请先处理 JSON 草稿');
    enter();
    selected = 'coin1';
    active = null;
    width = 390;
    $('width').value = '390';
    zoom = null;
    pane('middle');
    folded.clear();
    save(treasureScene);
    for (const id of ['stage', 'tree', 'inspector']) $(id).scrollTop = 0;
  }
  function inspector(node, { group, row, field }) {
    const cfg = config() || { state: {}, rules: [], bindings: [] };
    const { rules, state } = cfg;
    const targets = [];
    Scene.walk(current, (n) => {
      if (n !== current) targets.push([n.id, n.name || n.id]);
    });
    const rule =
      rules.find((r) => r.target === selected && r.id === active) ||
      rules.find((r) => r.target === selected && !r.disabled) ||
      rules.find((r) => r.target === selected);
    active = rule?.id;
    const replace = (next) => change({ interactionLayer: next }, current.id);
    const update = (next) => replace({ ...cfg, rules: rules.map((r) => (r === rule ? next : r)) });
    const edit = (patch) => update({ ...rule, ...patch });
    const selectField = (label, opts, value, fn, id) => {
      const input = elem('select');
      if (id) input.id = id;
      for (const [v, text] of Array.isArray(opts) ? opts : Object.entries(opts))
        input.add(new Option(text, v));
      input.value = value;
      input.onchange = () => fn(input.value);
      return field(label, input);
    };
    const typed = (label, value, fn, id) => {
      if (typeof value === 'boolean')
        return selectField(
          label,
          { true: '是', false: '否' },
          String(value),
          (v) => fn(v === 'true'),
          id,
        );
      const t = elem('input');
      if (id) t.id = id;
      const numeric = typeof value === 'number';
      t.type = numeric ? 'number' : 'text';
      t.value = value;
      t.onchange = () => fn(numeric ? t.valueAsNumber : t.value);
      return field(label, t);
    };
    const check = (label, checked, fn) => {
      const t = elem('input');
      t.type = 'checkbox';
      t.checked = !!checked;
      t.onchange = () => fn(t.checked);
      const l = field(label, t);
      l.classList.add('check');
      l.prepend(t);
      return l;
    };
    function add() {
      let i = 1;
      while (rules.some((r) => r.id === 'rule' + i)) i++;
      active = 'rule' + i;
      const r = {
        id: active,
        trigger: 'tap',
        target: selected,
        label: node.name || selected,
        actions: [{ type: 'playAnimation', target: selected, effect: 'pulse' }],
      };
      replace({ ...cfg, rules: [...rules, r] });
    }
    const top = group();
    const header = row(icon('pointer', 18), elem('h3', '', '交互工坊'), elem('span', 'grow'));
    header.classList.add('ruleHeader');
    top.append(header);
    if (rules.length) {
      const opts = rules.map((r) => [
        r.id,
        (r.disabled ? '已停用 · ' : '') +
          engine.triggers[r.trigger] +
          ' · ' +
          (r.label || r.target) +
          '  /  ' +
          r.id,
      ]);
      if (!rule) opts.unshift(['', '选择一条规则']);
      top.append(
        selectField(
          '场景交互',
          opts,
          rule?.id || '',
          (id) => {
            const r = rules.find((x) => x.id === id);
            if (r) layer(r.target, id);
          },
          'chooseRule',
        ),
      );
    }
    if (!rule) {
      top.append(
        elem(
          'div',
          'description',
          node === current
            ? '从图层列表中选择一个子图层，为它添加交互。'
            : '当前图层「' + (node.name || selected) + '」还没有交互。',
        ),
      );
      if (node !== current) {
        const button = btn('添加交互', add, 'plus');
        button.id = 'newRule';
        button.className = 'primary';
        top.append(button);
      }
    } else {
      const del = btn(
        '',
        () => replace({ ...cfg, rules: rules.filter((r) => r !== rule) }),
        'trash',
        '删除规则',
      );
      del.id = 'deleteRule';
      header.append(
        check('启用', !rule.disabled, (v) => edit({ disabled: !v })),
        del,
      );
      const others = targets.filter(([id]) => id !== selected);
      const changeTrigger = (trigger) => {
        const actions = engine.getActions(rule);
        const next = { ...rule, trigger };
        for (const k of ['duration', 'tapToDrop', 'constraints', 'actions', 'onDrop'])
          delete next[k];
        if (trigger === 'drag') {
          if (!others.length) {
            toast('需要另一个接收拖拽的图层');
            inspect();
            return;
          }
          const target =
            others.find(([id]) => rules.some((r) => r.target === id))?.[0] ?? others[0][0];
          next.onDrop = { target, actions };
          next.constraints = { axis: 'both', bounds: 'parent' };
        } else {
          if (trigger === 'longPress') next.duration = 700;
          next.actions = actions;
        }
        update(next);
      };
      const available = targets.filter(
        ([id]) =>
          id === selected ||
          (!rules.some((r) => r !== rule && !r.disabled && r.target === id) &&
            id !== rule.onDrop?.target),
      );
      top.append(
        row(
          selectField(
            '触发图层',
            available,
            selected,
            (id) => {
              selected = id;
              edit({ target: id });
            },
            'ruleTarget',
          ),
          selectField('触发方式', engine.triggers, rule.trigger, changeTrigger, 'ruleTrigger'),
        ),
      );
      if (rule.trigger === 'longPress')
        top.append(
          typed(
            '长按时长（毫秒）',
            rule.duration ?? 700,
            (duration) => edit({ duration }),
            'ruleDuration',
          ),
        );
      if (rule.trigger === 'drag') {
        top.append(
          selectField(
            '拖入目标',
            others,
            rule.onDrop.target,
            (target) => edit({ onDrop: { ...rule.onDrop, target } }),
            'dropTarget',
          ),
        );
        const constraints = rule.constraints || {};
        const constrain = (patch) => edit({ constraints: { ...constraints, ...patch } });
        top.append(
          row(
            selectField(
              '移动方向',
              { both: '自由', x: '水平', y: '垂直' },
              constraints.axis ?? 'both',
              (axis) => constrain({ axis }),
              'dragAxis',
            ),
            selectField(
              '拖动范围',
              { parent: '父容器内', none: '不限' },
              constraints.bounds ?? 'parent',
              (bounds) => constrain({ bounds }),
            ),
          ),
        );
        top.append(check('允许轻点完成拖放', rule.tapToDrop, (v) => edit({ tapToDrop: v })));
      }
      const seq = engine.getActions(rule);
      const setActions = (actions) =>
        rule.onDrop ? edit({ onDrop: { ...rule.onDrop, actions } }) : edit({ actions });
      const keys = (type) =>
        Object.keys(state).filter((k) =>
          type === 'toggle'
            ? typeof state[k] === 'boolean'
            : type === 'increment'
              ? typeof state[k] === 'number'
              : true,
        );
      const newAction = (type, key = keys(type)[0]) => {
        if (type === 'reset') return { type };
        if (type === 'playAnimation') return { type, target: rule.target, effect: 'pulse' };
        if (type === 'toggle') return { type, key };
        return { type, key, value: type === 'increment' ? 1 : state[key] };
      };
      const types = Object.entries(engine.actions).filter(
        ([t]) => ['reset', 'playAnimation'].includes(t) || keys(t).length,
      );
      const actionsGroup = group('触发后按顺序执行');
      seq.forEach((a, index) => {
        const set = (next) => setActions(seq.map((item, i) => (i === index ? next : item)));
        const card = elem('div', 'actionCard');
        const head = row(
          elem('b', 'actionNumber', String(index + 1)),
          selectField('', types, a.type, (t) => set(newAction(t))),
        );
        head.querySelector('select').setAttribute('aria-label', '动作 ' + (index + 1));
        if (index > 0)
          head.append(
            btn(
              '',
              () => {
                const next = seq.slice();
                next.splice(index, 1);
                next.splice(index - 1, 0, a);
                setActions(next);
              },
              'up',
              '上移',
            ),
          );
        if (seq.length > 1)
          head.append(
            btn('', () => setActions(seq.filter((_, i) => i !== index)), 'close', '删除动作'),
          );
        card.append(head);
        if (a.type === 'playAnimation') {
          card.append(
            row(
              selectField('播放图层', targets, a.target, (target) => set({ ...a, target })),
              selectField('效果', engine.animations, a.effect || 'pulse', (effect) =>
                set({ ...a, effect }),
              ),
            ),
          );
        } else if (a.key) {
          const detail = row(
            selectField(
              '状态',
              keys(a.type).map((k) => [k, k]),
              a.key,
              (k) => set(newAction(a.type, k)),
            ),
          );
          if ('value' in a)
            detail.append(
              typed(a.type === 'increment' ? '增量' : '值', a.value, (value) =>
                set({ ...a, value }),
              ),
            );
          card.append(detail);
        }
        actionsGroup.append(card);
      });
      const more = btn('添加动作', () => setActions([...seq, newAction('playAnimation')]), 'plus');
      more.className = 'secondary';
      more.id = 'addAction';
      more.disabled = seq.length >= 16;
      actionsGroup.append(more);
    }
    const settings = group('条件和状态绑定');
    if (rule) settings.append(typed('辅助朗读标签', rule.label || '', (label) => edit({ label })));
    const json = elem('textarea', 'ruleJson');
    json.spellcheck = false;
    json.value = JSON.stringify(
      { ...(rule ? { when: rule.when || [] } : {}), state, bindings: cfg.bindings || [] },
      null,
      2,
    );
    const error = elem('div', 'ruleError');
    const apply = btn('应用条件与绑定', () => {
      try {
        const data = JSON.parse(json.value);
        const next = { ...data, rules };
        if (rule) {
          next.rules = rules.map((r) => (r === rule ? { ...r, when: data.when ?? [] } : r));
          delete next.when;
        }
        save(Scene.patch(current, current.id, { interactionLayer: next }));
        toast('已更新交互配置');
      } catch (e) {
        error.textContent = e.message;
      }
    });
    apply.className = 'secondary';
    settings.append(
      elem(
        'div',
        'description',
        '在 JSON 中设置当前规则的触发条件和全局状态、显隐及文字绑定。编辑后请先应用。',
      ),
      field('交互参数', json),
      error,
      apply,
    );
    if (config()) settings.append(btn('移除全部交互', () => replace(null), 'trash'));
  }
  function setup() {
    $('interactionTab').onclick = () => layer(selected, active);
    $('interactionOpen').onclick = () =>
      current.id === 'treasure' ? layer(selected, active) : open();
    $('trial').onclick = () => (trial ? stop() : start());
    $('restartTrial').onclick = start;
    $('tryInteraction').onclick = () => {
      stop();
      $('watch').click();
    };
    const route = () => {
      if (location.hash === '#interaction') open();
      if (location.hash === '#assets') stop();
    };
    window.addEventListener('hashchange', route);
    route();
  }
  return {
    setup,
    refresh,
    leave,
    open,
    layer,
    inspector,
    get editing() {
      return editing;
    },
    get playing() {
      return !!trial;
    },
  };
})();
