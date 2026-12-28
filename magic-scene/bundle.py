"""Shared engine and offline JSON catalog for HTML builds and stdio."""
from pathlib import Path
import json
import base64

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
DEMO = json.loads((ROOT / 'examples/cycle.json').read_text())


def read_assets():
    data = json.loads((ROOT / 'assets/catalog.json').read_text())
    for path in sorted((ROOT / 'assets/custom').glob('*.json')):
        row = json.loads(path.read_text())
        data.extend(row if isinstance(row, list) else [row])
    return data


def literal(data):
    return json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')).replace('<', '\\u003c')


HORSE = base64.b64encode((ROOT/'assets/chrome-horse.png').read_bytes()).decode('ascii')
RUNTIME = '\n'.join((SRC / name).read_text() for name in ['creative-text.js','type-art.js','shader-code.js','shader.js','graphics.js','composer.js','director.js','interaction.js','treasure-art.js','weekly-art.js','fund-art.js','inline-marks.js','presets.js','scene.js','art.js','assets.js'])
CALENDAR = base64.b64encode((ROOT/'assets/dividend-calendar.webp').read_bytes()).decode('ascii')
CALENDAR_ENGINE = "const fundCalendarData='data:image/webp;base64," + CALENDAR + "';\n" + RUNTIME
ENGINE = "const chromeHorseData='data:image/png;base64," + HORSE + "';\n" + CALENDAR_ENGINE


def export_shaders(folder):
    """Make editable scenes and standalone pages for the built-in shader backgrounds."""
    folder.mkdir(parents=True, exist_ok=True)
    template = (SRC / 'graphics.html').read_text().replace('/* ENGINE */', RUNTIME)
    catalog = json.loads((ROOT / 'assets/catalog.json').read_text())
    for asset in catalog:
        if asset['renderer'] != 'shaderRender':
            continue
        scene = json.loads((ROOT / 'examples/spectra.json').read_text())
        scene['name'] = asset['name']
        scene['background'] = {k: v for k, v in asset['source'].items() if k not in ('width', 'height')}
        name = asset['assetId']
        (folder / (name + '.json')).write_text(json.dumps(scene, ensure_ascii=False, indent=2) + '\n')
        (folder / (name + '.html')).write_text(template.replace('/* WEEKLY */', literal(scene)))


def export_lettering(folder):
    """Bundle portable typography scenes without the embedded photo."""
    folder.mkdir(parents=True, exist_ok=True)
    template = (SRC / 'graphics.html').read_text().replace('/* ENGINE */', RUNTIME)
    for path in sorted((ROOT/'examples').glob('type-*.json')):
        scene = json.loads(path.read_text())
        (folder / path.name).write_text(path.read_text())
        (folder / (path.stem + '.html')).write_text(template.replace('/* WEEKLY */', literal(scene)))


def bundled_engine():
    return ENGINE + '\nconst builtins=Library.catalog(JSON.parse(' + literal(literal(read_assets())) + '));\n'
