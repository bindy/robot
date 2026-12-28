"""Exercise rule editing, mouse, touch and keyboard input, previews and offline H5 export."""
import json
import os
import shutil
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = ROOT / 'examples/screens'
VAULT = json.loads((ROOT / 'examples/treasure.json').read_text())


def center(page, layer):
    box = page.locator(f'[data-id="{layer}"]').bounding_box()
    return box['x'] + box['width']/2, box['y'] + box['height']/2


def drag(page, coin, outside=False):
    x, y = center(page, coin)
    page.mouse.move(x, y)
    page.mouse.down()
    if outside:
        page.mouse.move(-50, y-30, steps=3)
        left = page.locator(f'[data-id="{coin}"]').bounding_box()['x']
        assert left >= page.locator('[data-id=treasure]').bounding_box()['x']-1
    else:
        page.mouse.move(*center(page, 'chest'), steps=4)
    page.mouse.up()


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'))

        def new(w, h, **kwargs):
            page = browser.new_page(viewport={'width': w, 'height': h}, offline=True, **kwargs)
            page.set_default_timeout(20000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text[:220]) if m.type == 'error' else None)
            return page

        page = new(1440, 980)
        page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=(DIST/'index.html').read_text()))
        page.goto('http://localhost/#interaction')
        ev, click = page.evaluate, page.click
        ev('waitForArt()')
        assert ev('current') == VAULT and not ev('report.issues')
        assert ev('interactionUI.editing') and page.input_value('#chooseRule') == 'collect1'
        page.screenshot(path=OUT/'interaction.png')
        for width in [320, 375, 450, 550, 680, 815, 882, 1024, 1100, 1220, 1440]:
            page.set_viewport_size({'width': width, 'height': 980})
            overflow = ev('''[...document.querySelectorAll("header,#right .tabs,#interactionBar")].map(el=>el.scrollWidth-el.clientWidth)''')
            if width == 375:
                page.screenshot(path=OUT/'interaction-mobile.png')
            assert max(overflow) <= 1, (width, overflow)
        click('#trial')
        drag(page, 'coin1')
        assert 'count = 1' in page.inner_text('#interactionStatus'), page.inner_text('#interactionStatus')
        click('#restartTrial')
        assert page.is_visible('[data-id=coin1]')
        click('#trial')
        assert ev('current') == VAULT
        page.select_option('#dragAxis', 'x')
        assert ev('current.interactionLayer.rules[0].constraints.axis') == 'x'
        click('#undo')
        page.select_option('#ruleTrigger', 'tap')
        original_actions = VAULT['interactionLayer']['rules'][0]['onDrop']['actions']
        assert ev('current.interactionLayer.rules[0].actions') == original_actions
        click('#addAction')
        assert len(ev('current.interactionLayer.rules[0].actions')) == len(original_actions) + 1
        click('#undo')
        click('#undo')
        page.select_option('#chooseRule', 'openVault')
        page.fill('#ruleDuration', '500')
        page.press('#ruleDuration', 'Tab')
        assert ev('current.interactionLayer.rules[3].duration') == 500
        click('#undo')
        assert ev('current') == VAULT
        click('#redo')
        click('#tryInteraction')
        film = page.frame_locator('#film')
        film.locator('[data-id=coin1]').click()
        assert '1 / 3' in film.locator('[data-id=progress]').inner_text()
        click('#filmDialog .close')
        with tempfile.TemporaryDirectory() as tmp:
            with page.expect_download() as download:
                click('#saveH5')
            path = Path(tmp)/'vault.html'
            download.value.save_as(path)
            exported = path.read_text()
        edited = ev('current')
        click('[data-layer=label]')
        click('#newRule')
        assert ev('current.interactionLayer.rules.at(-1).target') == 'label'
        click('#deleteRule')
        assert ev('current') == edited
        for patch in [{'duration':100}, {'target':'coin1'}, {'when':[{'key':'fake','value':True}]},
                      {'actions':[{'type':'script'}]}, {'target':'missing'}, {'id':'bad'}]:
            assert ev('''changes=>{try{InteractionLayer.patch(current,'openVault',changes);return false}catch{return true}}''', patch)
        example = json.loads((ROOT/'INTERACTION.md').read_text().split('```json')[1].split('```')[0])
        click('#json')
        page.fill('#source',json.dumps(example))
        click('#apply')
        assert ev('current') == example, page.inner_text('#error')
        click('#trial')
        click('[data-id=button]')
        assert page.is_visible('[data-id=tip]')
        click('[data-id=button]')
        assert not page.is_visible('[data-id=tip]')
        assert not errors, errors
        page.close()
        print('Editor, responsive toolbar, canvas trial, rule authoring, validation, undo and H5 dialog OK')

        page = new(390,700,device_scale_factor=2)
        page.set_content((DIST/'treasure.html').read_text())
        page.evaluate('waitForArt()')
        state = lambda: page.evaluate('interaction.state')
        assert state() == VAULT['interactionLayer']['state']
        page.screenshot(path=OUT/'treasure.png')
        drag(page,'coin1',True)
        assert state()['count'] == 0
        page.wait_for_timeout(350)
        drag(page,'coin1')
        assert state()['count'] == 1
        # Use raw input because the disabled chest must reject attempts before the goal.
        page.mouse.click(*center(page, 'chest'), delay=900)
        assert not state()['opened']
        drag(page,'coin2')
        page.click('[data-id=coin3]')
        assert state()['count'] == 3 and not state()['opened']
        page.wait_for_timeout(600)
        page.click('[data-id=chest]', delay=80)
        assert not state()['opened']
        page.wait_for_timeout(350)
        page.click('[data-id=chest]', delay=960)
        assert state()['opened']
        page.wait_for_timeout(300)
        page.screenshot(path=OUT/'treasure-open.png')
        page.click('[data-id=again]')
        assert state() == VAULT['interactionLayer']['state']
        for key, layer in zip(['Enter','Space','Enter','Space'], ['coin1','coin2','coin3','chest']):
            page.press('[data-id='+layer+']',key)
        assert state()['opened']
        page.close()
        print('Mouse hit test, bounds, short and long presses, reset and keyboard OK')

        page = new(320,640,has_touch=True,is_mobile=True,reduced_motion='reduce')
        page.set_content(exported)
        assert page.evaluate('pageScene') == edited
        cdp = page.context.new_cdp_session(page)
        def touch(kind, layer=None):
            points = []
            if layer:
                x,y = center(page, layer)
                points.append({'x': x, 'y': y})
            cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
        touch('touchStart','coin1')
        touch('touchMove','chest')
        touch('touchCancel')
        assert state()['count'] == 0
        touch('touchStart','coin1')
        touch('touchMove','chest')
        touch('touchEnd')
        assert state()['count'] == 1, state()
        for width in [320,375,480]:
            page.set_viewport_size({'width':width,'height':900})
            page.wait_for_timeout(250)
            assert page.evaluate('host.clientWidth') == width, page.evaluate('[innerWidth,innerHeight,host.clientWidth]')
            assert not page.evaluate('Scene.measure(host).issues')
            assert state()['count'] == 1
        page.tap('[data-id=coin2]')
        page.tap('[data-id=coin3]')
        assert state()['count'] == 3
        touch('touchStart','chest')
        page.wait_for_timeout(625)
        assert state()['opened']
        touch('touchEnd')
        page.tap('[data-id=restart]')
        assert state()['count'] == 0
        assert not errors, errors
        browser.close()
        print('Touch drag, pointer cancellation, responsive resize, edited H5, reduced motion OK')


if __name__ == '__main__':
    test()
