"""Check timeline authoring, scrolling, accessibility, standalone exports and legacy scenes."""
import json
import os
from pathlib import Path
import shutil
import time
from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = ROOT / 'examples/screens'


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))

        def new(w=1440, h=940, reduced='no-preference'):
            page = browser.new_page(viewport={'width': w, 'height': h}, reduced_motion=reduced, offline=True)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text[:240]) if m.type == 'error' else None)
            page.set_default_timeout(20000)
            return page

        def wait(page,expr,timeout=12):
            end = time.monotonic()+timeout
            while not page.evaluate(expr):
                if time.monotonic()>end:
                    raise AssertionError(expr)
                page.wait_for_timeout(40)

        page = new()
        page.route('**/*', lambda r:r.fulfill(content_type='text/html', body=(DIST/'index.html').read_text()))
        page.goto('http://localhost/#director')
        ev, click = page.evaluate, page.click
        ev('waitForArt()')
        original = json.loads((ROOT/'examples/weekly-director.json').read_text())
        assert ev('current') == original and not ev('report.issues')
        assert page.locator('.lane').count()==32
        assert ev("current.motionDirector.tracks.length") == 32
        assert not page.locator('#motionBar').is_visible()
        page.screenshot(path=OUT/'director.png')

        def seek(ms):
            ev("ms=>{$('seek').value=ms;$('seek').dispatchEvent(new Event('input'))}",ms)

        def fill(label, value):
            page.fill('input[aria-label="'+label+'"]', str(value))
            page.keyboard.press('Tab')

        def frame():
            return ev("""() => ['horse','title','wake2'].map(id => {
              const n=$('scene').querySelector('[data-id="'+id+'"]');
              return [n.style.cssText,n.querySelector('canvas')?.toDataURL()]
            })""")

        seek(0)
        assert ev("document.querySelector('[data-id=horse]').style.opacity==='0'")
        assert ev("document.querySelector('[data-id=horse]').inert")
        seek(650)
        first=frame()
        assert ev("document.querySelector('[data-id=wake1]').style.maskImage.includes('linear-gradient')")
        seek(1800)
        assert first!=frame()
        seek(650)
        assert first==frame()
        assert ev('current')==original
        seek(7900)
        assert ev("$('stage').scrollTop>400")
        click('#timelineReset')
        assert ev("directorUI.milliseconds===0 && $('stage').scrollTop===0")
        click('#timelinePlay')
        eventually(page,"directorUI.milliseconds>100")
        click('#timelinePlay')
        paused=ev('directorUI.milliseconds')
        page.wait_for_timeout(100)
        assert ev('directorUI.milliseconds')==paused
        print('Seek, playback, scroll follow, pause, deterministic image and graphic frames OK')

        for edit in [
            {'target':'missing'}, {'property':'script'}, {'start':-1}, {'end':0},
            {'ease':'random'}, {'from':-9000}, {'disabled':'no'}, {'custom':'#fff'},
        ]:
            assert ev("""edit=>{try{MotionDirector.patch(current,'horse-translateX',edit); return false}catch{return true}}""",edit)
        assert ev("""() => {
          const scene=structuredClone(current),d=scene.motionDirector,t=d.tracks[0];
          for(const change of [{duration:0},{intro:.45},{trigger:'click'},{pin:'yes'},{tracks:[t,t]}]){
             try{Scene.patch(scene,scene.id,{motionDirector:{...d,...change}});return false}catch{}
          }
          delete t.id;
          const result=MotionDirector.patch(scene,'@0',{from:300});
          return result.motionDirector.tracks[0].from===300 && scene.motionDirector.tracks[0].from===-126;
        }""")
        click('#focusLayer')
        assert page.locator('.lane').count()==5
        click('[data-track=horse-translateX] .laneName')
        fill('起始值',-150)
        assert ev('current.motionDirector.tracks[0].from')==-150
        page.select_option('[aria-label=缓动]','sine')
        assert ev('current.motionDirector.tracks[0].ease')=='sine'
        click('#undo')
        click('#undo')
        assert ev('current')==original

        def drag(selector,dx):
            box=page.locator(selector).bounding_box()
            x=box['x']+box['width']/2
            y=box['y']+box['height']/2
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+dx,y,steps=4)
            page.mouse.up()

        drag('[data-track=horse-translateX] .clip',60)
        moved=ev("current.motionDirector.tracks[0]")
        assert moved['start']>.06 and abs(moved['end']-moved['start']-.16375)<1e-5,moved
        drag('[data-track=horse-translateX] [data-edge=end]',28)
        extended=ev("current.motionDirector.tracks[0]")
        assert extended['start']==moved['start'] and extended['end']>moved['end']
        click('#undo')
        click('#undo')
        click('#addTrack')
        assert ev("current.motionDirector.tracks.at(-1).target==='horse'")
        assert page.locator('.lane').count()==6
        click('button:text-is("删除轨道")')
        assert ev("current.motionDirector.tracks.length") == 32
        click('#focusLayer')
        click('[data-track=title-blur] .laneName')
        click('label:has-text("启用") input')
        assert ev("current.motionDirector.tracks.find(t=>t.id==='title-blur').disabled")
        click('#undo')
        fill('总时长 (秒)',6)
        assert ev('current.motionDirector.duration')==6000
        click('#undo')
        click('button:text-is("自动播放")')
        assert ev("current.motionDirector.trigger==='auto'")
        click('#undo')
        assert ev('current')==original
        print('Track validation, filter, edits, drag, resize, enable, remove, undo and trigger change OK')
        click('#watch')
        preview=page.frame_locator('#film')
        preview.locator('[data-id=horse]').wait_for()
        click('#watchAgain')
        preview.locator('[data-id=title]').wait_for()
        click('#filmDialog .close')
        with page.expect_download() as download:
            click('#saveH5')
        markup=download.value.path().read_text()
        assert 'motionDirector' in markup
        assert not page.locator('path[d=undefined]').count()
        page.set_viewport_size({'width':375,'height':790})
        seek(1980)
        eventually(page,"$('frame').getBoundingClientRect().width<=351.1")
        assert ev("document.documentElement.scrollWidth===innerWidth")
        page.screenshot(path=OUT/'director-mobile.png')
        click('[data-pane=right]')
        assert page.locator('#effectsTab').is_visible()
        click('[data-pane=middle]')
        click('#collapseTimeline')
        assert not page.locator('#lanes').is_visible()
        page.close()

        page=new(390,800)
        page.set_content(markup)
        page.evaluate('waitForArt()')
        assert page.evaluate('pageScene')==original
        wait(page,"+host.dataset.motionProgress===.26")
        page.screenshot(path=OUT/'weekly-director.png')
        def scroll(y,expected=None):
            page.evaluate('y=>scrollTo(0,y)',y)
            if expected is not None:
                wait(page,"Math.abs(+host.dataset.motionProgress-"+str(expected)+")<.001")
            else:
                page.wait_for_timeout(220)
        scroll(80,.305)
        assert abs(page.evaluate('host.getBoundingClientRect().top'))<1
        scroll(160,.35)
        assert abs(page.evaluate('host.getBoundingClientRect().top'))<1
        scroll(460)
        assert abs(page.evaluate('host.getBoundingClientRect().top')+300)<1
        assert .47<page.evaluate('+host.dataset.motionProgress')<.56
        scroll(9999,1)
        assert page.evaluate("get('entry5').style.opacity")== '1'
        page.click('[data-id=entry4]')
        assert page.locator('dialog').is_visible()
        page.click('#dismiss')
        scroll(0,.26)
        assert not page.evaluate("get('horse').inert")
        page.emulate_media(reduced_motion='reduce')
        wait(page,"!host.dataset.motionProgress")
        assert page.evaluate("host.style.position==='' && !get('horse').inert && get('horse').style.opacity==='1' && get('wake1').style.clipPath==='' && get('wake1').style.maskImage===''")
        assert page.evaluate("document.body.scrollHeight===host.offsetHeight")
        page.close()
        print('Exported H5, live preview, mobile, intro, pin, reverse scroll, dialogs and reduced motion OK')

        auto = new(768,560)
        auto.set_content((DIST/'solar-director.html').read_text())
        wait(auto,"+host.dataset.motionProgress===1")
        assert auto.evaluate("document.querySelector('[data-id=stallion]').style.opacity==='1'")
        auto.close()
        simple=new()
        simple.route('**/*',lambda r:r.fulfill(content_type='text/html',body=(DIST/'index.html').read_text()))
        simple.goto('http://localhost/#studio')
        simple.click('[data-layer=title]')
        simple.click('#effectsTab')
        simple.click('button:text-is("新建时间轴")')
        simple.click('#addTrack')
        assert simple.evaluate("current.motionDirector.tracks[0].target==='title'")
        assert simple.is_visible('#saveH5')
        simple.click('button:text-is("移除时间轴")')
        assert not simple.is_visible('#director')
        simple.click('#undo')
        assert simple.is_visible('#director')
        simple.click('#graphicsOpen')
        assert simple.is_visible('#motionBar') and not simple.is_visible('#director')
        assert not errors, errors
        print('Standalone autoplay, adding to existing pages, removal, undo and legacy clock OK')
        browser.close()


if __name__ == '__main__':
    test()
