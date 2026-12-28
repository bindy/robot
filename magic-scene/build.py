"""Bundle the editor and the standalone weekly page for offline use."""
import json
from bundle import DEMO, ENGINE, CALENDAR_ENGINE, ROOT, SRC, literal, read_assets, export_shaders, export_lettering

dist = ROOT / 'dist'
dist.mkdir(exist_ok=True)
export_shaders(dist / 'effects')
export_lettering(dist / 'lettering')
shader_engine = '\n'.join((SRC / name).read_text() for name in ('shader-code.js','shader.js'))
(dist/'shader.html').write_text((SRC/'gallery.html').read_text().replace('/* SHADERS */',shader_engine))
weekly = json.loads((ROOT / 'examples/weekly.json').read_text())
template = (SRC / 'weekly.html').read_text()
motion = json.loads((ROOT / 'examples/weekly-motion.json').read_text())
(dist/'weekly-motion.html').write_text(template.replace('/* ENGINE */', ENGINE).replace('/* WEEKLY */', literal(motion)))
standalone = template.replace('/* ENGINE */', ENGINE).replace('/* WEEKLY */', literal(weekly))
(dist/'weekly.html').write_text(standalone)
tide = json.loads((ROOT / 'examples/tide.json').read_text())
graphics_template=(SRC/'graphics.html').read_text()
(dist/'tide.html').write_text(graphics_template.replace('/* ENGINE */',ENGINE).replace('/* WEEKLY */',literal(tide)))
js = 'const tideScene='+literal(tide)+', graphicsTemplate='+literal(graphics_template)+';\n'
for name, var in [('solar','solarScene'), ('weekly-image','composedWeekly'), ('weekly-director','directorScene'), ('solar-director','solarDirector'), ('treasure','treasureScene'), ('spectra','spectraScene'), ('weekly-shader','shaderWeekly'), ('weekly-type','letterWeekly'),('dividend','dividendScene')]:
    scene = json.loads((ROOT / ('examples/'+name+'.json')).read_text())
    shell = template if name.startswith('weekly-') else graphics_template
    engine = CALENDAR_ENGINE if name=='dividend' else ENGINE
    (dist/(name+'.html')).write_text(shell.replace('/* ENGINE */',engine).replace('/* WEEKLY */',literal(scene)))
    js += 'const '+var+'='+literal(scene)+';\n'
js += 'const typePosters=' + literal([json.loads((ROOT/f'examples/type-{key}.json').read_text()) for key in ('gold','silver','neon','ink','pop')])+';\n'
js += 'const motionScene='+literal(motion)+';\n'
js += 'const weeklyScene=' + literal(weekly) + ', weeklyTemplate=' + literal(template) + ';\n'
js += 'const showcase = '+ literal(json.loads((ROOT/'examples/gallop.json').read_text()))+';\n'
js += 'const demo = ' + literal(DEMO) + ';\n'
js += 'const builtins=Library.catalog(JSON.parse(' + literal(literal(read_assets())) + '));\n'
js += '\n'.join((SRC / file).read_text() for file in ('graphics-editor.js','composer-editor.js','director-editor.js','interaction-editor.js','shader-editor.js','type-editor.js','article-editor.js','studio.js','library.js'))
css = '\n'.join((SRC / file).read_text() for file in ('studio.css', 'library.css','graphics.css','composer.css','director.css','interaction.css','shader.css','type.css','article.css'))
js += '\ndrawingUI.setup();\n' + (SRC/'weekly-editor.js').read_text() + '\ncomposerUI.setup();\ndirectorUI.setup();\ninteractionUI.setup();\nshaderUI.setup();\ntypeUI.setup();\narticleUI.setup();\n'
page = (SRC / 'template.html').read_text().replace('<!-- TYPE -->',(SRC/'type.html').read_text()).replace('/* CSS */', css).replace('/* ENGINE */',ENGINE).replace('/* JS */', js)
(dist / 'index.html').write_text(page)
(dist / 'type.html').write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=index.html#type"><title>字造 · 魔方艺术字工坊</title><a href="index.html#type">进入艺术字工坊</a>')
