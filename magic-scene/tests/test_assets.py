"""Browser workflow over the offline bundle. No network requests."""
import json
import os
from pathlib import Path
import shutil
import tempfile

from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT=Path(__file__).resolve().parents[1]
OUT=os.environ.get('CAPTURE_DIR')


def main():
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page=browser.new_page(viewport={'width':1400,'height':1140})
        errors=[]
        page.on('pageerror',lambda exc:(print('Browser error',exc),errors.append(str(exc))))
        page.set_default_timeout(15000)
        # An intercepted origin also exercises localStorage and hash routing.
        page.route('**/*',lambda route:route.fulfill(content_type='text/html',body=(ROOT/'dist/index.html').read_text()))
        page.goto('http://localhost/#assets')
        click=page.click
        ev=page.evaluate
        eventually(page, "document.querySelectorAll('.tile canvas').length>=20")
        assert ev('builtins.length')>=45
        assert ev("['vault-coin','vault-open','vault-closed'].every(id=>builtins.some(a=>a.assetId===id))")
        assert ev('Array.from(document.querySelectorAll(".tile canvas")).every(c=>c.width&&c.height)')
        assert ev("""builtins.every(a=>{
          const s=Library.insert(demo,a);
          const copy=Scene.find(s.scene,s.id);
          return a.source.nodes ? JSON.stringify(copy.nodes)===JSON.stringify(a.source.nodes) : copy.preset===a.source.preset;
        })""")
        if OUT:
            page.screenshot(path=OUT+'/library.png')
        page.set_viewport_size({'width':1360,'height':860})
        click('[data-asset=crystal-horse-001] .tileMedia')
        if OUT:
            page.wait_for_timeout(350)
            page.screenshot(path=OUT+'/detail.png')
        click('[aria-label="配色 2"]')
        click('#clearBG')
        with page.expect_download() as d:click('#downloadPng')
        assert d.value.path().read_bytes().startswith(b'\x89PNG')
        with page.expect_download() as d:click('#downloadAsset')
        path=Path(tmp)/'my-horse.json'
        d.value.save_as(path)
        assert json.loads(path.read_text())['source']['color']=='#E8622B'
        page.select_option('#parentId','cover')
        page.select_option('#assetAnchor','bottom-left')
        click('#insert')
        page.wait_for_selector('#library',state='hidden')
        assert ev("Scene.find(current,'crystal-horse-001').anchor")== 'bottom-left'
        assert ev("Scene.find(current,'crystal-horse-001').color")=='#E8622B'
        click('#undo')
        assert ev('current===demo')
        click('#libraryOpen')
        click('[data-asset=coins-001] .favorite')
        page.reload()
        click('#filters button:text-is("收藏")')
        assert page.locator('.tile').count()==1
        click('#filters button:text-is("全部")')
        page.fill('#query','HOrSe 金融')
        assert page.locator('.tile').count()==2
        page.fill('#query','nosuchthing1234')
        assert page.locator('#empty').is_visible()
        click('#empty button')
        page.set_input_files('#importFile',str(path))
        eventually(page, "localItems.length===1")
        assert ev('localItems[0].assetId.startsWith("copy-")')
        bad=json.loads(path.read_text())
        bad['source']['preset']='unsafe'
        page.set_input_files('#importFile',{'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
        eventually(page, "document.getElementById('toast').textContent.includes('未导入')")
        assert ev('localItems.length===1')
        click('#back')
        click('[data-layer=heading]')
        click('.storeLayer')
        page.fill('#saveName','标题复用')
        page.fill('#saveTags','合成, test')
        click('#saveForm button[type=submit]')
        eventually(page, "localItems.length===2")
        page.reload()
        page.fill('#query','标题复用')
        click('.tileMedia')
        click('#insert')
        page.wait_for_selector('#library',state='hidden')
        assert ev("Scene.find(current,selected).children.length===3")
        assert ev("Scene.find(current,selected).children[0].color==='#0C2338'")
        click('#libraryOpen')
        click('#showcase')
        page.wait_for_selector('#library',state='hidden')
        assert ev("current.id==='gallop' && report.issues.length===0")
        if OUT:page.locator('#frame').screenshot(path=OUT+'/gallop.png')
        page.set_viewport_size({'width':375,'height':780})
        click('#libraryOpen')
        page.fill('#query','')
        click('#filters button:text-is("科技")')
        assert page.locator('.tile').count()==6
        assert ev("$('shelf').scrollWidth===$('shelf').clientWidth")
        page.wait_for_selector('#toast',state='hidden')
        page.wait_for_selector('.tile canvas')
        if OUT:page.screenshot(path=OUT+'/library-mobile.png')
        click('[data-asset=chip-001] .tileMedia')
        page.select_option('#assetRole','background')
        assert page.locator('#insert').is_disabled()
        page.select_option('#assetRole','decorations')
        click('#insert')
        page.wait_for_selector('#library',state='hidden')
        assert ev("selected==='chip-001'")
        assert not errors,errors
        print('45 assets, search, storage, PNG, JSON round-trip, grouped layers, mobile and history OK')
        browser.close()


if __name__=='__main__':
    main()
