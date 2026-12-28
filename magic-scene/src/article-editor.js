// In-flow cards and inline marks can also be used in other sceneContainer templates.
const articleUI = (() => {
  function open() {
    if (dirty) return toast('请先处理 JSON 草稿');
    width = 390;
    $('width').value = String(width);
    drawingUI.reset();
    tab(false);
    pane('middle');
    folded.clear();
    selected = dividendScene.id;
    zoom = null;
    save(structuredClone(dividendScene));
    $('stage').scrollTop = $('inspector').scrollTop = $('tree').scrollTop = 0;
  }
  function setup() {
    $('fundOpen').onclick = open;
    $('fundPng').onclick = download;
    function route() {
      if (location.hash === '#dividend') open();
    }
    window.addEventListener('hashchange', route);
    route();
  }
  function refresh() {
    const active = current.id === 'dividend';
    $('fundPng').hidden = !active;
    $('fundOpen').hidden = $('weeklyOpen').hidden || active;
    if (active) {
      $('weeklyOpen').hidden = true;
      $('saveH5').hidden = false;
    }
  }
  function chapterLinks(group) {
    const jump = group('快速编辑');
    const labels = { headline: '主标题', calendar: '分红日历' };
    for (const id of ['taxLabel', 'payoutLabel', 'scheduleLabel']) {
      const label = $('scene').querySelector('[data-id="' + id + '"]');
      if (label) labels[id] = label.textContent;
    }
    for (const [id, label] of Object.entries(labels)) {
      if (!report.layers.some((n) => n.id === id)) continue;
      const b = btn(
        label,
        () => {
          select(id);
          $('inspector').scrollTop = 0;
          $('scene')
            .querySelector('[data-id="' + id + '"]')
            .scrollIntoView({ block: 'center' });
        },
        id === 'calendar' ? 'imageComposer' : 'text',
      );
      b.className = 'lessonLink';
      jump.append(b);
    }
    jump.append(
      elem('div', 'description', '点击正文可改文案和关键词标注。卡片会根据内容自动调整高度。'),
    );
  }
  function marks(n, { group, row, pick }, area) {
    const list = n.marks || [];
    const g = group('关键词标注');
    function edit(i, data) {
      const next = list.slice();
      if (!data) next.splice(i, 1);
      else next[i] = { ...next[i], ...data };
      change({ marks: next.length ? next : null }, n.id);
    }
    function addField(mark, i) {
      const word = elem('input');
      word.value = mark.match;
      word.maxLength = 60;
      word.placeholder = '正文关键词';
      word.setAttribute('aria-label', '关键词 ' + (i + 1));
      const style = elem('select');
      style.setAttribute('aria-label', '标注样式 ' + (i + 1));
      for (const [k, label] of Object.entries(InlineMarks.names)) style.add(new Option(label, k));
      style.value = mark.style;
      const commit = () => {
        const match = word.value.trim();
        if (!match) return toast('请填写关键词');
        if (!n.text.includes(match)) return toast('正文中未找到该词');
        if (list.some((m, j) => j !== i && m.match === match)) return toast('该词已有标注');
        edit(i, { match, style: style.value });
      };
      const isNew = i === list.length;
      const action = isNew
        ? btn('', commit, 'plus', '添加关键词')
        : btn('', () => edit(i, null), 'trash', '删除标注');
      const line = row(word, style, action);
      line.classList.add('markLine');
      if (!isNew) {
        word.onchange = commit;
        style.onchange = commit;
        if (!n.text.includes(mark.match)) {
          word.className = 'markMissing';
          word.title = '正文中未找到该词';
        }
      } else {
        word.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.isComposing) commit();
        };
        word.id = 'newKeyword';
        action.id = 'addKeyword';
        area.onselect = () => {
          word.value = area.value.slice(area.selectionStart, area.selectionEnd).trim().slice(0, 60);
        };
      }
      g.append(line);
    }
    list.forEach(addField);
    if (list.length < 16) addField({ match: '', style: 'accent' }, list.length);
    if (list.length)
      g.append(
        pick('强调色', Scene.token(n.accent, current.theme || {}) || '#D94418', (accent) =>
          change({ accent }),
        ),
      );
    g.append(
      elem(
        'div',
        'description',
        '输入正文中的词语或选中文字，选择样式后点加号。标注会跟随文字移动。',
      ),
    );
  }
  // Export from the rendered scene only. The editor outline and viewport zoom stay outside the image.
  async function download() {
    if (dirty) return toast('请先处理 JSON 草稿');
    const button = $('fundPng'),
      host = $('scene');
    const active = current,
      source = host.firstElementChild;
    button.disabled = true;
    try {
      await waitForArt(host);
      if (active !== current || source !== host.firstElementChild)
        throw Error('画布已变化，请重新导出');
      const w = source.offsetWidth,
        h = source.offsetHeight + 1;
      if (!w || !h || h > 8192 || w * h > 8000000)
        throw Error('长图超出导出范围，请缩短内容或降低画布宽度');
      const clone = source.cloneNode(true);
      clone.style.zoom = '1';
      const canvases = source.querySelectorAll('canvas');
      clone.querySelectorAll('canvas').forEach((canvas, i) => {
        const image = elem('img');
        image.src = canvases[i].toDataURL('image/png');
        image.style.cssText = canvas.style.cssText;
        canvas.replaceWith(image);
      });
      const html = new XMLSerializer().serializeToString(clone);
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w * 2 +
        '" height="' +
        h * 2 +
        '" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '"><foreignObject width="100%" height="100%">' +
        html +
        '</foreignObject></svg>';
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await image.decode();
      const png = elem('canvas');
      png.width = w * 2;
      png.height = h * 2;
      const c = png.getContext('2d');
      c.fillStyle = active.color ? Scene.token(active.color, active.theme || {}) : '#FFC793';
      c.fillRect(0, 0, png.width, png.height);
      c.drawImage(image, 0, 0);
      const blob = await new Promise((resolve) => png.toBlob(resolve));
      if (!blob) throw Error('导出失败');
      downloadBlob(blob, 'dividend.png');
    } catch (e) {
      toast('长图导出失败，' + e.message + '。建议使用新版 Chrome');
    } finally {
      button.disabled = false;
    }
  }
  return { open, setup, refresh, chapterLinks, marks };
})();
