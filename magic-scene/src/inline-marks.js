// Match literal phrases without storing offsets that become stale when the copy changes.
const InlineMarks = (() => {
  const names = { accent: '强调色', marker: '荧光笔', circle: '手绘圈' };
  function valid(list) {
    return (
      Array.isArray(list) &&
      list.length <= 16 &&
      list.every(
        (m) =>
          m &&
          typeof m === 'object' &&
          !Array.isArray(m) &&
          Object.keys(m).every((k) => k === 'match' || k === 'style') &&
          typeof m.match === 'string' &&
          m.match.trim().length &&
          m.match.length <= 60 &&
          typeof m.style === 'string' &&
          Object.hasOwn(names, m.style),
      )
    );
  }
  function render(el, text, marks, accent = '#D94418') {
    if (!marks?.length) {
      el.textContent = text;
      return;
    }
    let offset = 0;
    // First occurrence wins. At equal offsets prefer the longer phrase.
    while (offset < text.length) {
      let start = text.length,
        winner;
      for (const mark of marks) {
        const i = text.indexOf(mark.match, offset);
        if (i >= 0 && (i < start || (i === start && mark.match.length > winner.match.length))) {
          start = i;
          winner = mark;
        }
      }
      if (start > offset) el.append(text.slice(offset, start));
      if (!winner) break;
      const word = document.createElement('span');
      word.dataset.mark = winner.style;
      word.textContent = winner.match;
      const s = word.style;
      s.boxDecorationBreak = 'clone';
      s.webkitBoxDecorationBreak = 'clone';
      if (winner.style === 'circle') {
        // A CSS background lets the loop follow line breaks without changing line metrics.
        const ring =
          '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="30" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M69 3C28 0 1 5 2 16S25 29 61 27Q100 25 98 13Q96 1 44 2" fill="none" stroke="#c250a3" stroke-width="1.65" stroke-linecap="round"/></svg>';
        s.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(ring) + '")';
        if (winner.match.length <= 10) {
          s.display = 'inline-block';
          s.maxWidth = '100%';
          s.lineHeight = '1.25';
        }
        s.backgroundSize = '100% 100%';
        s.padding = '0.17em 0.25em';
        s.margin = '0 -0.11em';
      } else {
        s.color = accent;
        s.fontWeight = '700';
        if (winner.style === 'marker')
          s.backgroundImage = 'linear-gradient(transparent 53%,#FFE07F 53% 88%,transparent 88%)';
      }
      el.append(word);
      offset = start + winner.match.length;
    }
  }
  return { names, valid, render };
})();
