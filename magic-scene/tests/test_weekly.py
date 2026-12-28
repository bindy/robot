"""Render the standalone and exported H5 offline, then test editing and interaction."""
import os
from pathlib import Path
import shutil
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
dist = ROOT / 'dist'
out = ROOT / 'examples/screens'

def main():
    errors = []
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page=b.new_page(viewport={'width':390,'height':824},device_scale_factor=2)
        page.set_default_timeout(10000)
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        page.route('**/*',lambda route: route.fulfill(content_type='text/html',body=(dist/'index.html').read_text()))
        page.set_content((dist/'weekly.html').read_text())
        page.evaluate('waitForArt()')
        for width in [252,320,375,390,430,480,1024]:
            page.set_viewport_size({'width':width,'height':824})
            page.evaluate('() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
            assert page.evaluate('prev')==min(width,480)
            rpt=page.evaluate('Scene.measure(host)')
            assert not rpt['issues'], rpt['issues']
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            print(width,len(rpt['layers']),rpt['layers'][0]['height'])
            if width==390:
                page.screenshot(path=out/'weekly.png',full_page=True)
            if width==252:
                page.screenshot(path=out/'weekly-reference-size.png',full_page=True,scale='css')
        for k in [f'entry{i}' for i in range(1,6)]+['contact','more']:
            page.locator(f'[data-id={k}]').click()
            assert page.locator('dialog').is_visible()
            if k=='more':
                assert page.locator('#dialogBody button').count()==5
                page.locator('#dialogBody button').first.click()
            else:page.click('#dismiss')
        page.set_viewport_size({'width':1360,'height':860})
        page.goto('http://localhost/#weekly')
        page.wait_for_selector('#saveH5')
        page.evaluate('waitForArt()')
        page.screenshot(path=out/'weekly-editor.png',scale='css')
        assert page.evaluate('current')==json.loads((ROOT/'examples/weekly.json').read_text())
        page.click('[data-layer=briefCopy] .label')
        message='市场回顾。'*24
        page.fill('#inspector textarea',message)
        page.keyboard.press('Tab')
        with page.expect_download() as d:page.click('#saveH5')
        exported=d.value.path().read_text()
        verify=b.new_page(viewport={'width':390,'height':824},offline=True)
        verify.on('pageerror',lambda exc:errors.append(str(exc)))
        verify.set_content(exported)
        verify.evaluate('waitForArt()')
        assert verify.inner_text('[data-id=briefCopy]')==message
        assert verify.evaluate('Scene.measure(host).layers[0].height')>2000
        assert not verify.evaluate('Scene.measure(host).issues')
        assert not errors,errors
        print('Weekly cards, contact, navigation and standalone export OK')
        b.close()


if __name__=='__main__':
    main()
