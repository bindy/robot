"""Run with python tests/test_studio.py after building dist/index.html."""
import json
import os
import shutil
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT = Path(__file__).resolve().parents[1]


def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(viewport={'width':1360,'height':860}, offline=True)
        page.set_default_timeout(18000)
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.set_content((ROOT/'dist/index.html').read_text())
        eventually(page, 'report.layers.length===13')
        evaluate = page.evaluate
        click = page.click
        sample = json.loads((ROOT/'examples/cycle.json').read_text())
        out = os.environ.get('CAPTURE_DIR')
        if out:
            Path(out).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=f'{out}/studio.png')
        for width in [320, 768, 1024, 390]:
            page.select_option('#width', str(width))
            def layers():
                assert not evaluate('report.issues'), evaluate('report.issues')
                return {r['id']:r for r in evaluate('report.layers')}
            before = layers()
            assert before['page']['width']==width
            assert before['issue']['x']+before['issue']['width']==width-26
            assert (before['intro']['x']==before['copy']['x'])==(width<640)
            if out and width==390:
                page.locator('#frame').screenshot(path=f'{out}/short.png')
            click('.try')
            after = layers()
            dy = round(after['page']['height']-before['page']['height'],2)
            assert dy>0 and abs(after['cta']['y']-before['cta']['y']-dy)<0.05
            assert after['mountains']==before['mountains']
            print(width, before['page']['height'], after['page']['height'], 'CTA delta', dy)
            if out and width==390:
                click('#zoom')
                page.locator('#frame').screenshot(path=f'{out}/long.png')
                click('#fit')
            click('#undo')
            assert evaluate('current')==sample
        click('#redo')
        assert evaluate('current')!=sample
        click('#reset')
        click('[data-layer=title] .eye')
        assert 'title' not in layers()
        click('#undo')
        click('[data-id=title]')
        page.fill('#inspector textarea','新标题')
        page.keyboard.press('Tab')
        assert page.inner_text('[data-id=title]')=='新标题'
        with page.expect_download() as download:
            click('#export')
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'scene.json'
            download.value.save_as(path)
            assert json.loads(path.read_text())==evaluate('current')
        click('#json')
        bad = dict(sample, children=[sample['children'][0]]*2)
        page.fill('#source',json.dumps(bad))
        click('#apply')
        assert '唯一' in page.inner_text('#error')
        assert page.inner_text('[data-id=title]')=='新标题'
        click('#discard')
        # Intentional overlay, out-of-bounds position and a clipped line.
        test = {'version':1,'component':'sceneContainer','id':'root','height':140,'layout':'free',
                'background':{'id':'bg','component':'art','preset':'contours','fit':'cover'},
                'children':[{'id':'a','component':'text','text':'one','width':120,'height':50},
                            {'id':'b','component':'text','text':'two','offset':[20,4],'width':70,'height':9},
                            {'id':'c','component':'text','text':'<script>alert(1)</script>','offset':[-15,90]}]}
        page.fill('#source',json.dumps(test))
        click('#apply')
        assert set(i['type'] for i in evaluate('report.issues'))=={'text-clipped','outside','overlap'}
        assert evaluate('report.layers[1].height')==140
        assert not page.locator('#scene script').count()
        click('#reset')
        click('#properties')
        page.set_viewport_size({'width':375,'height':740})
        click('[data-pane=left]')
        click('[data-layer=page]')
        click('.try')
        eventually(page, '!isNaN(report.layers[0].height)')
        assert layers()['page']['height']>700
        assert evaluate('document.querySelector("[data-id=mountains] canvas").width')>0
        click('#reset')
        if out:
            page.wait_for_selector('#toast',state='hidden')
            page.screenshot(path=f'{out}/mobile.png')
        assert not errors, errors
        print('history, hide, edit, export, invalid draft, detection, mobile rendering OK')
        browser.close()


if __name__=='__main__':
    main()
