function openWeekly(scene = weeklyScene) {
  if (dirty) return toast('请先处理 JSON 草稿');
  selected = scene === motionScene ? 'wake2' : scene.id;
  folded.clear();
  zoom = Math.max(0.5, Math.min(1, ($('stage').clientWidth - 46) / width));
  tab(false);
  save(scene);
  if (scene === motionScene) drawingUI.focus(Scene.find(scene, 'wake2'), { id: 'beam' }, false);
  pane('middle');
  $('inspector').scrollTop = 0;
  $('stage').scrollTop = 0;
}
$('weeklyOpen').onclick = () => openWeekly();
if (location.hash === '#weekly-motion') openWeekly(motionScene);
function exportMarkup() {
  const src = $('engine').textContent;
  const data = JSON.stringify(current).replaceAll('<', '\\u003c');
  const isWeekly = current.id === 'weekly';
  return (isWeekly ? weeklyTemplate : graphicsTemplate)
    .replace('/* ENGINE */', () => src)
    .replace('/* WEEKLY */', () => data);
}
$('saveH5').onclick = () => {
  if (dirty) return toast('请先应用或放弃 JSON 草稿');
  const markup = exportMarkup();
  downloadBlob(
    new Blob([markup], { type: 'text/html;charset=utf-8' }),
    current.id + (current.motionDirector ? '-director' : '') + '.html',
  );
};
if (location.hash === '#weekly') openWeekly();
window.addEventListener('hashchange', () => {
  if (location.hash === '#weekly-motion') openWeekly(motionScene);
  if (location.hash === '#weekly') openWeekly();
});
