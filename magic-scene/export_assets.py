"""Offline batch export of the built-in art presets. Writes no server catalog data."""
from base64 import b64decode
import json
import os
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

from bundle import ENGINE, ROOT, export_shaders, export_lettering


def export(output):
    output.mkdir(parents=True, exist_ok=True)
    catalog = json.loads((ROOT / 'assets/catalog.json').read_text())
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(offline=True)
        page.set_content('<style>body{margin:0}</style><div id="host"></div>')
        for item in catalog:
            image = page.evaluate("""async asset => {
            """ + ENGINE + """
            const node = Library.preview(asset,{},true);
            const layer=node.children[0];
            layer.height=540;
            if(layer.component==='creativeText'){
              layer.size*=2;
              layer.tracking*=2;
            }
            Scene.render(document.querySelector('#host'),node,780,renderArt);
            await waitForArt();
            return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
            }""", item)
            name = item['assetId'] + '.png'
            (output / name).write_bytes(b64decode(image))
        browser.close()
    shutil.copy(ROOT / 'assets/catalog.json',output)
    export_shaders(output / 'effects')
    export_lettering(output / 'lettering')
    print('Exported',len(catalog),'PNG files, type and shader pages and catalog.json')


if __name__=='__main__':
    export(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'png')
