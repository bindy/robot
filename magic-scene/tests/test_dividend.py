"""Check the editable lesson against the standalone page, offline, in Chromium."""
import json
import os
import shutil
import struct
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT/'dist'
OUT = ROOT/'examples/screens'


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))

        def new(width,height,scale=1):
            tab = browser.new_page(offline=True,viewport=dict(width=width,height=height),
                                   device_scale_factor=scale)
            tab.on('pageerror',lambda e:(print(e,e.stack),errors.append(str(e))))
            tab.set_default_timeout(20000)
            return tab

        view=new(313,780,2)
        view.set_content((DIST/'dividend.html').read_text())
        expected=json.loads((ROOT/'examples/dividend.json').read_text())
        assert view.evaluate('pageScene')==expected
        for w in [313,320,375,390,414,430,480,1280]:
            view.set_viewport_size(dict(width=w,height=790))
            eventually(view,'prev==='+str(min(480,w)))
            view.evaluate('waitForArt()')
            info=view.evaluate('Scene.measure(host)')
            assert not info['issues'], (w,info['issues'])
            assert view.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert view.locator('[data-mark=circle]').all_text_contents()==['盈利情况','合同约定']
            assert view.evaluate("Array.from(host.querySelectorAll('[data-mark=circle]')).every(el=>el.getClientRects().length===1 && el.offsetHeight<31)")
            assert view.evaluate("host.querySelector('[data-id=calendar] canvas').toDataURL().length>200000")
            assert not view.locator('button').count()
            print(w,'px',info['layers'][0]['height'],len(info['layers']),'layers')
            if w==313:
                view.screenshot(path=OUT/'dividend-mobile.png',scale='css',full_page=True)
            if w==390:
                view.locator('#host').screenshot(path=OUT/'dividend.png')
        view.close()
        page=new(1390,940)
        page.route('**/*',lambda r:r.fulfill(content_type='text/html',body=(DIST/'index.html').read_text()))
        page.goto('http://localhost/#dividend')
        ev=page.evaluate
        click=page.click
        page.wait_for_selector('#fundPng')
        ev("waitForArt($('scene'))")
        assert ev("current")==expected
        page.screenshot(path=OUT/'dividend-editor.png')
        check="document.querySelector('.toolbar').scrollWidth<=document.querySelector('.toolbar').clientWidth"
        for w in [320,350,375,390,415,440,480,640,880,881,912,1041,1180,1440]:
            page.set_viewport_size(dict(width=w,height=925))
            eventually(page,check)
            eventually(page,"$('frame').offsetWidth<=$('stage').clientWidth")
        with page.expect_download() as d:
            click('#fundPng')
        image=d.value.path().read_bytes()
        size=struct.unpack('>II',image[16:24])
        assert size[0]==780 and 2700<size[1]<3700 and len(image)>600000
        print('Exported PNG',size)
        click('[data-layer=lead] .label')
        before=ev("report.layers.find(l=>l.id==='payoutLabel').y")
        sentence='分红安排请以公告为准。'
        copy='场内基金也会分红。'+sentence*8+'<b>公告</b>'
        page.fill('#inspector textarea',copy)
        page.keyboard.press('Tab')
        assert ev("report.layers.find(l=>l.id==='payoutLabel').y")>before+60
        assert not ev("report.issues")
        click('#undo')
        assert ev("report.layers.find(l=>l.id==='payoutLabel').y")==before
        click('#redo')
        assert not page.locator('#scene [data-id=lead] b').count()
        page.fill('#newKeyword','公告')
        page.locator('#inspector .markLine select').last.select_option('marker')
        click('#addKeyword')
        assert page.locator('#scene [data-id=lead] [data-mark=marker]').count()==9
        assert ev("""() => {
          for(const bad of [[{match:'',style:'marker'}],[{match:'文字',style:'html'}],
            [{match:'哈哈',style:'circle',html:'x'}],Array(17).fill({match:'词',style:'circle'})]){
            try{Scene.patch(current,'lead',{marks:bad});return false}catch{}
          }
          return true;
        }""")
        with page.expect_download() as d:
            click('#fundPng')
        assert struct.unpack('>II',d.value.path().read_bytes()[16:24])[1]>size[1]+100
        with page.expect_download() as d:
            click('#saveH5')
        edited=new(390,840)
        edited.set_content(d.value.path().read_text())
        edited.evaluate('waitForArt()')
        assert edited.evaluate('pageScene')==ev('current')
        assert edited.locator('[data-id=lead]').text_content()==copy
        assert not edited.evaluate('Scene.measure(host).issues')
        assert edited.locator('[data-id=lead] [data-mark=marker]').count()==9
        click('#reset')
        assert ev("current")==expected
        click('#libraryOpen')
        page.fill('#query','基金分红')
        assert page.locator('.tile').count()==5
        click('[data-asset=fund-calendar] .tileMedia')
        click('#editImage')
        eventually(page,"$('library').hidden")
        assert ev("Scene.find(current,selected).image==='fundCalendar'")
        page.goto('http://localhost/')
        page.reload()
        click('#fundOpen')
        assert ev('current.id')=='dividend'
        assert not errors,errors
        print('Auto height, inline marks, undo, PNG and H5 round trip, library and deep link OK')
        browser.close()


if __name__=='__main__':
    test()
