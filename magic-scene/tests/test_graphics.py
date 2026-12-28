"""Regression tests for graphic node editing, animation, validation, reuse and export."""
import json
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'examples/screens'

def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'))
        page=browser.new_page(viewport={'width':1440,'height':920})
        errors=[]
        def error(exc):
            errors.append(str(exc))
            print('browser error',exc)
        page.on('pageerror',error)
        page.set_default_timeout(10000)
        page.route('**/*',lambda route:route.fulfill(content_type='text/html',body=(ROOT/'dist/index.html').read_text()))
        page.goto('http://localhost/#graphics')
        ev=page.evaluate
        click=page.click
        assert ev('current.id')=='tideScene'
        assert not page.locator('svg path[d=undefined]').count()
        click('#motionPlay')
        assert ev("$('motionPlay').title")== '播放'
        click('#motionReset')
        assert page.locator('[data-node]').count()==12
        page.screenshot(path=OUT/'graphics.png')
        page.locator('#frame').screenshot(path=OUT/'tide.png')
        raster="document.querySelector('#scene canvas').toDataURL()"
        t0=ev(raster)
        ev("$('motionPos').value=1.35;$('motionPos').dispatchEvent(new Event('input'))")
        assert ev(raster)!=t0
        click('#motionReset')
        assert ev(raster)==t0
        print('Deterministic animation OK')
        click('#pathEdit')
        dot=page.locator('[data-handle="1"]')
        box=dot.bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down()
        page.mouse.move(box['x']+84,box['y']+130,steps=6)
        page.mouse.up()
        assert ev("current.children[0].nodes.find(n=>n.id==='ribbon').path[1][1]")>10
        assert ev(raster)!=t0
        page.screenshot(path=OUT/'paths.png')
        click('#undo')
        assert ev('current')==json.loads((ROOT/'examples/tide.json').read_text())
        click('#pathEdit')
        ev("""let pick=document.querySelector('.swatches input');pick.value='#f77842';pick.dispatchEvent(new Event('change'))""")
        page.fill('input[aria-label="粒子数量"]','86')
        page.keyboard.press('Tab')
        changed=ev("current.children[0].nodes.find(n=>n.id==='ribbon')")
        assert changed['particles']==86 and changed['colors'][0]=='#f77842'
        click('[title="复制节点"]')
        assert page.locator('[data-node]').count()==13
        click('[title="下移一层"]')
        assert ev("current.children[0].nodes.at(-2).type")=='lightRibbon'
        click('[title="删除节点"]')
        assert page.locator('[data-node]').count()==12
        click('[data-node=ribbon] .eye')
        assert ev("current.children[0].nodes.find(n=>n.id==='ribbon').hidden")
        click('#undo')
        print('Path drag, undo, palette, numeric, duplicate, reorder, delete, visibility OK')
        for kind in ev('Object.keys(Graphics.names)'):
            click('#addGraphic')
            click('[data-type='+kind+']')
            assert ev('current.children[0].nodes.at(-1).type')==kind
            click('#undo')
        assert ev("""()=>{
         for(const bad of [{type:'eval'},{bad:1},{path:[[1,2]]},{colors:['url(bad)']},{particles:999999},{animation:{type:'js',speed:1}},{width:-1},{id:'illegal'}]){
           let refused=false;
           try{Graphics.patch(current,'tide','ribbon',bad)}catch{refused=true}
           if(!refused)return false;
         }
         return true;
        }""")
        print('All 12 node types and rejection cases OK')
        with page.expect_download() as result:click('#saveH5')
        exported=result.value.path().read_text()
        copy=browser.new_page(offline=True,viewport={'width':768,'height':600},reduced_motion='reduce')
        copy.on('pageerror',error)
        copy.set_content(exported)
        assert copy.evaluate('pageScene')==ev('current')
        assert copy.evaluate("document.querySelector('#host canvas').toDataURL()")==ev(raster)
        copy.close()
        click('[data-layer=tide] .label')
        click('.storeLayer')
        page.fill('#saveName','试验光带')
        click('#saveForm button[type=submit]')
        page.wait_for_selector('#library:not([hidden])')
        page.fill('#query','试验光带')
        click('.tileMedia')
        assert ev("opened.source.nodes.find(n=>n.id==='ribbon').particles")==86
        click('#editNodes')
        page.wait_for_selector('#library',state='hidden')
        assert ev("current.children[0].nodes.find(n=>n.id==='ribbon').particles")==86
        click('#libraryOpen')
        page.fill('#query','')
        click('#filters button:text-is("节点素材")')
        assert page.locator('.tile').count()==11
        click('[data-asset=ribbon-001] .tileMedia')
        click('#insert')
        page.wait_for_selector('#library',state='hidden')
        assert ev("Scene.find(current,selected).nodes.length")==6
        print('Standalone frame matches editor, save, edit and repeated use OK')
        page.set_viewport_size({'width':375,'height':800})
        click('#graphicsOpen')
        assert ev('document.documentElement.scrollWidth===innerWidth')
        page.wait_for_selector('#toast',state='hidden')
        page.screenshot(path=OUT/'graphics-mobile.png')
        click('[data-pane=left]')
        click('[data-node=ribbon]')
        click('#pathEdit')
        assert page.locator('.handles').is_visible()
        click('[data-pane=left]')
        click('[data-layer=tideScene] .label')
        click('[data-pane=left]')
        click('#addGraphic')
        assert ev('current.children.length')==2
        print('Mobile and new graph OK')
        page.goto('http://localhost/#assets')
        # The catalog screenshot should only include the built-in examples.
        ev('localStorage.clear()')
        page.reload()
        page.set_viewport_size({'width':1440,'height':920})
        click('#filters button:text-is("节点素材")')
        page.wait_for_selector('.tile canvas')
        assert page.locator('.tile').count()==10
        page.wait_for_timeout(600)
        page.screenshot(path=OUT/'node-assets.png')
        page.goto('http://localhost/#weekly-motion')
        page.reload()
        page.wait_for_selector('[data-id=wake2]')
        assert not page.locator('svg path[d=undefined]').count()
        page.evaluate('waitForArt()')
        assert ev("current.id==='weekly' && drawingUI.active==='beam'")
        assert not ev('report.issues')
        page.set_viewport_size({'width':1420,'height':900})
        click('#motionReset')
        page.screenshot(path=OUT/'motion-workspace.png')
        check=browser.new_page(viewport={'width':390,'height':800},offline=True)
        check.on('pageerror',error)
        check.set_content((ROOT/'dist/weekly-motion.html').read_text())
        check.evaluate("waitForArt()")
        assert not check.evaluate('Scene.measure(host).issues')
        check.locator('[data-id=cover]').screenshot(path=OUT/'weekly-motion.png')
        click_check=check.locator('[data-id=entry1]')
        click_check.click()
        assert check.locator('dialog').is_visible()
        check.close()
        assert not errors,errors
        browser.close()

if __name__=='__main__':
    main()
