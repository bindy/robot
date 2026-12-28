"""Playwright regression tests for the shader gallery, editor and standalone renderers."""
import json
import os
from pathlib import Path
import shutil
import struct
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = ROOT / 'examples/screens'


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))

        def new(w, h, **opts):
            page = browser.new_page(offline=True, reduced_motion='reduce', viewport=dict(width=w, height=h), **opts)
            page.set_default_timeout(25000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text[:220]) if m.type == 'error' else None)
            return page

        def serve(r):
            name = r.request.url.split('/')[-1].split('#')[0] or 'index.html'
            assert name in ('index.html', 'shader.html', 'weekly-shader.html', 'spectra.html'), name
            r.fulfill(content_type='text/html', body=(DIST / name).read_text())

        page = new(1280,800)
        page.route('**/*', serve)
        page.goto('http://localhost/shader.html')
        ev, click = page.evaluate, page.click
        assert not ev('playing')
        assert ev('art.dataset.backend') in ['webgl','canvas']
        assert page.locator('#strip canvas').count() == 5
        print('Gallery rendering via',ev('art.dataset.backend'))
        page.screenshot(path=OUT/'shader-gallery.png')
        page.set_viewport_size(dict(width=390,height=844))
        page.wait_for_timeout(500)
        page.screenshot(path=OUT/'shader-mobile.png')
        assert ev('art.toDataURL().length>60000'), 'Paused canvas must repaint after resize'
        with page.expect_download() as png:
            click('#download')
        assert struct.unpack('>II',png.value.path().read_bytes()[16:24]) == (390,844)
        click('#hide')
        assert not page.locator('footer').is_visible()
        page.keyboard.press('Escape')
        assert page.locator('footer').is_visible()
        page.set_viewport_size(dict(width=1280,height=800))
        click('#next')
        assert ev("effects[chosen]==='liquidMetal'")
        click('#toggle')
        page.wait_for_timeout(420)
        click('#toggle')
        assert ev('!playing && elapsed>0')
        click('#prev')
        assert not errors, errors
        print('Responsive gallery, pause, clean mode, switch and PNG export OK')
        click('#edit')
        page.wait_for_selector('#saveShader')
        assert ev("current.background.effect==='energyVortex' && current.id==='spectra'")
        page.set_viewport_size(dict(width=1360,height=960))
        page.wait_for_timeout(200)
        page.screenshot(path=OUT/'shader-editor.png')
        for width in (320,350,375,390,430,540,680,755,815,885,960,1015,1130,1200,1321,1440):
            page.set_viewport_size(dict(width=width,height=900))
            assert ev("document.querySelector('header').scrollWidth <= innerWidth"), width
        click('[data-effect=silk]')
        page.fill('[aria-label=扭曲强度数值]', '0.42')
        page.keyboard.press('Tab')
        assert ev("current.background.distortion") == .42
        click('#undo')
        assert ev("current.background.distortion") == .75
        click('#redo')
        click('button:text-is("反转")')
        assert ev("current.background.colors[3]===ShaderRender.defaults.silk.colors[0]")
        click('#applyToWeekly')
        assert ev("current.id==='weekly' && Scene.find(current,'shaderSky').effect==='silk'")
        assert not ev('report.issues')
        click('#undo')
        assert ev("current.id==='spectra'")
        click('[data-layer=surface]')
        with page.expect_download() as dl:
            click('#saveH5')
        edited = ev('current')
        other = new(600,500)
        other.set_content(dl.value.path().read_text())
        assert other.evaluate('pageScene') == edited
        assert other.evaluate('host.querySelector("canvas").graphicAnimated')
        other.close()
        print('Editor, undo, palette, weekly composition, H5 round trip OK')

        for patch in ({'effect':'unknown'}, {'colors':['#112233']*3}, {'noise':{'octaves':3.5}},
                      {'noise':{'script':'bad'}}, {'speed':5}, {'fragment':'bad'}, {'interaction':'click'}):
            assert ev("""value=>{try {Scene.patch(current,'surface',value);return false}catch{return true}}""",patch)
        click('.storeLayer')
        page.fill('#saveName','自定义丝绸')
        page.press('#saveName','Enter')
        assert ev("localItems.length===1 && localItems[0].source.effect==='silk'")
        page.wait_for_selector('#library')
        click('#filters button:text-is("动态特效")')
        assert page.locator('.tile').count()==6
        page.wait_for_selector('[data-asset=fx-starTunnel] canvas')
        click('[data-asset=fx-starTunnel] .tileMedia')
        click('[aria-label="配色 3"]')
        assert ev('params.colors.length===4 && params.colors[0]===opened.palettes[2][0]')
        click('#editShader')
        assert ev("current.background.effect==='starTunnel' && current.background.colors[0]==='#100514'")
        page.goto('http://localhost/#weekly-shader')
        page.wait_for_selector('[data-id=shaderSky] canvas')
        assert not ev('report.issues')
        page.close()
        print('Invalid input, saved materials, asset filter, shader editing and deep link OK')

        page = new(390,830,has_touch=True,is_mobile=True)
        page.route('**/*',serve)
        page.goto('http://localhost/weekly-shader.html')
        ev=page.evaluate
        ev('waitForArt()')
        page.locator('[data-id=cover]').screenshot(path=OUT/'weekly-shader.png')
        assert not ev('Scene.measure(host).issues')
        cdp = page.context.new_cdp_session(page)
        def finger(kind, points):
            cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
            page.wait_for_timeout(280)
        before = ev('host.querySelector("[data-id=shaderSky] canvas").toDataURL()')
        finger('touchStart',[{'x':100,'y':80}])
        assert before != ev('host.querySelector("[data-id=shaderSky] canvas").toDataURL()')
        finger('touchEnd',[])
        assert before == ev('host.querySelector("[data-id=shaderSky] canvas").toDataURL()')
        page.tap('[data-id=contact]')
        assert page.is_visible('dialog')
        page.close()
        print('Mobile finger input, weekly page layout and old actions OK')
        for fallback in (False,True):
            page = new(420,350)
            page.route('**/*',serve)
            if fallback:
                page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(k,...args){
                  return k==='webgl'?null:get.call(this,k,...args)
                }""")
            page.goto('http://localhost/spectra.html')
            checks = page.evaluate("""()=>{
              const c=document.createElement('canvas');
              c.width=220;c.height=150;
              const results=[];
              for(const effect of Object.keys(ShaderRender.names)){
                ShaderRender.mount(c,{effect});
                const a=c.toDataURL();
                c.drawGraphics(1.3);const b=c.toDataURL();
                c.drawGraphics(0); const d=c.toDataURL();
                results.push([effect,c.dataset.backend,a!==b,a===d,a.length]);
              }
              return results
            }""")
            print('Fallback' if fallback else 'Default',checks)
            for effect,backend,animated,repeatable,size in checks:
                assert animated and repeatable and size>4000, (effect,backend)
                if fallback:
                    assert backend=='canvas'
            page.close()
        browser.close()
        assert not errors,errors
        print('Five reproducible animated styles including Canvas fallback OK')


if __name__=='__main__':
    test()
