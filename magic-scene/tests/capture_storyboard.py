"""Render four static timeline samples into a single reference sheet."""
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from bundle import ENGINE, ROOT


def main():
    scene = json.loads((ROOT / 'examples/weekly-director.json').read_text())
    labels = [(350, '骏马入场'), (750, '光带展开'), (1200, '主标题显现'), (2080, '开场完成')]
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(offline=True, viewport={'width': 840, 'height': 660}, device_scale_factor=2)
        page.set_content("""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
            <style>
            body{margin:0;display:inline-grid;grid-template-columns:390px 390px;gap:18px;
                 padding:20px;background:#090f25;color:#eff4ff;font:600 14px system-ui}
            article{overflow:hidden;border-radius:10px;background:#161e3a}
            section{overflow:clip}
            header{padding:10px 14px;display:flex;justify-content:space-between;align-items:center}
            time{font:600 14px ui-monospace,monospace;color:#a3caff}
            </style><body></body></html>""")
        page.evaluate("""async ([scene, labels]) => {
            """+ENGINE+"""
            for (const [ms,title] of labels) {
              const panel=document.createElement('article'),host=document.createElement('section'),
                    legend=document.createElement('header'),time=document.createElement('time');
              document.body.append(panel);
              panel.append(host,legend);
              time.textContent=(ms/1000).toFixed(2)+' s';
              legend.append(title,time);
              Scene.render(host,scene,390,renderArt);
              host.style.height=Scene.measure(host).layers.find(l=>l.id==='cover').height+'px';
              MotionDirector.create(host,scene.motionDirector).seek(ms);
            }
            await waitForArt();
        }""", [scene,labels])
        page.locator('body').screenshot(path=ROOT/'examples/screens/storyboard.png')
        browser.close()


if __name__=='__main__':
    main()
