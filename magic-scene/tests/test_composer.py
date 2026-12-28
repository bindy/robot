"""Exercise the same image layers in the editor, local library and exported H5."""
import base64
import json
import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'examples/screens'


def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(viewport={'width': 1440, 'height': 940}, reduced_motion='reduce')
        page.set_default_timeout(12000)
        page.route('**/*', lambda route:route.fulfill(content_type='text/html',body=(ROOT/'dist/index.html').read_text()))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.goto('http://localhost/#composer')
        click, ev = page.click, page.evaluate
        wait = lambda: ev('waitForArt()')
        def pixels():
            wait()
            return ev("document.querySelector('[data-component=imageComposer] canvas').toDataURL()")
        def fill(label,value):
            page.fill(f'input[aria-label="{label}"]',str(value))
            page.keyboard.press('Tab')
        def upload(button,source,label='sample'):
            with page.expect_file_chooser() as fc:
                click(button)
            fc.value.set_files({'name':label+'.png','mimeType':'image/png','buffer':base64.b64decode(source.split(',')[1])})
        assert ev('current')==json.loads((ROOT/'examples/solar.json').read_text())
        assert not ev('report.issues')
        gold=pixels()
        page.screenshot(path=OUT/'composer.png')
        page.locator('#frame').screenshot(path=OUT/'solar.png')
        click('#compare')
        wait()
        page.locator('#frame').screenshot(path=OUT/'comparison.png')
        box=page.locator('.compareSlider').bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down()
        page.mouse.move(box['x']+box['width']*.3,box['y']+box['height']/2,steps=4)
        page.mouse.up()
        assert 25<int(page.locator('.compareSlider input').input_value())<36
        assert ev("document.querySelector('.compareOriginal').toDataURL()")!=gold
        assert pixels()==gold
        with page.expect_download() as result:click('#saveImage')
        assert result.value.path().read_bytes()==base64.b64decode(gold.split(',')[1])
        click('#compare')
        assert not page.locator('.compareSlider').count()
        for preset in ['冰川','原色','极光']:
            click('[data-look='+preset+']')
            assert pixels()!=gold
        click('[data-look=鎏金]')
        assert pixels()==gold
        fill('光源角度',95)
        assert pixels()!=gold
        click('#undo')
        assert pixels()==gold
        fill('阴影强度',0)
        assert pixels()!=gold
        click('#undo')
        click('[data-composer=调色]')
        fill('映射强度',24)
        assert pixels()!=gold and ev('current.children[0].effects.tone')==24
        click('#undo')
        click('[data-composer=构图]')
        fill('左右倾斜',30)
        assert pixels()!=gold
        before=pixels()
        fill('虚化',4)
        assert pixels()!=before
        click('#undo')
        click('#undo')
        print('Presets, rim, shadow, tone, perspective, blur and PNG with original comparison OK')
        click('[data-composer=蒙版]')
        click('button:text-is("径向")')
        assert pixels()!=gold
        click('button:text-is("线性")')
        fill('起点 %',20)
        assert pixels()!=gold
        click('button:text-is("关闭")')
        assert pixels()==gold
        # Known local raster fixtures, white on the left and black or clear on the right.
        white,mask,alpha,offset=ev("""() => {
          const canvas=document.createElement('canvas'); canvas.width=390;canvas.height=270;
          const ctx=canvas.getContext('2d');
          ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,390,270);
          const white=canvas.toDataURL();
          ctx.fillStyle='#000000';ctx.fillRect(195,0,195,270);
          const mask=canvas.toDataURL();ctx.clearRect(195,0,195,270);
          const alpha=canvas.toDataURL();ctx.clearRect(0,0,390,270);
          ctx.fillRect(236,28,130,124);
          return [white,mask,alpha,canvas.toDataURL()];
        }""")
        click('[data-look=原色]')
        upload('#replacePhoto',white)
        eventually(page, "current.children[0].name==='sample'")
        upload('#replaceMask',mask)
        eventually(page, "current.children[0].effects.maskChannel==='luma'")
        def samples():
            wait()
            return ev("""() => {
              const c=document.querySelector('[data-component=imageComposer] canvas');
              const ctx=c.getContext('2d');
              return [.25,.75].map(x=>ctx.getImageData(c.width*x,c.height/2,1,1).data[3])
            }""")
        assert samples()==[255,0],samples()
        click('label.check')
        assert samples()==[0,255]
        upload('#replaceMask',alpha)
        eventually(page, "current.children[0].effects.maskChannel==='alpha'")
        assert samples()==[255,0]
        click('#compare')
        with page.expect_download() as result:click('#saveH5')
        exported=result.value.path().read_text()
        other=browser.new_page(offline=True,viewport={'width':768,'height':600},reduced_motion='reduce')
        other.on('pageerror',lambda e:errors.append(str(e)))
        other.set_content(exported)
        other.evaluate('waitForArt()')
        assert other.evaluate('pageScene')==ev('current')
        assert other.evaluate("document.querySelector('[data-component=imageComposer] canvas').toDataURL()")==pixels()
        assert not other.locator('.compareSlider').count()
        click('#compare')
        print('Local upload, alpha and luminance masks, inversion and exact offline H5 round-trip OK')
        click('.storeLayer')
        page.fill('#saveName','本地图片复用')
        click('#saveForm button[type=submit]')
        page.wait_for_selector('#library:not([hidden])')
        click('#filters button:text-is("图片合成")')
        assert page.locator('.tile').count()==4
        click('.tileMedia')
        click('#editImage')
        page.wait_for_selector('#library',state='hidden')
        assert samples()==[255,0]
        upload('#replacePhoto',offset,'crop')
        eventually(page, "current.children[0].name==='crop'")
        assert not ev("current.children[0].mask")
        click('[data-composer=构图]')
        click('#findSubject')
        eventually(page, "current.children[0].effects.zoom>100")
        assert samples()==[255,255],samples()
        click('[data-layer=assetPreview]')
        upload('#addPhoto',white,'new')
        eventually(page, 'current.children.length===2')
        assert ev("Scene.find(current,selected).name==='new'")
        assert page.is_visible('#saveH5')
        click('#undo')
        for values in [{'image':'file:///etc/none'},{'image':'data:image/svg+xml;base64,AAAA'},
                       {'mask':'https://invalid.example/path'},{'effects':{'fadeEnd':0}},
                       {'effects':{'shadowColor':'url(x)'}},{'effects':{'unknown':1}}]:
            assert ev("""changes=>{
              try{Scene.patch(solarScene,'stallion',changes);return false}catch{return true}
            }""",values)
        print('Save, edit, framing, new layer and invalid input handling OK')
        page.goto('http://localhost/#composer')
        page.reload()
        click('#compare')
        for w in [320,375,390,430,476,720,885,1024]:
            page.set_viewport_size({'width':w,'height':805})
            assert ev("document.documentElement.scrollWidth===innerWidth && document.querySelector('.toolbar').scrollWidth<=document.querySelector('.toolbar').clientWidth"),w
            if w==375:
                wait()
                page.screenshot(path=OUT/'composer-mobile.png')
                click('[data-pane=right]')
                click('[data-composer=蒙版]')
                click('button:text-is("线性")')
                assert ev("current.children[0].effects.fade==='linear'")
                click('[data-pane=middle]')
        page.goto('http://localhost/#weekly-image')
        page.reload()
        wait()
        assert ev("selected==='horse' && Scene.find(current,'horse').component==='imageComposer'")
        assert not ev('report.issues')
        other.close()
        other=browser.new_page(offline=True,viewport={'width':390,'height':800},reduced_motion='reduce')
        other.on('pageerror',lambda e:errors.append(str(e)))
        other.set_content((ROOT/'dist/weekly-image.html').read_text())
        other.evaluate('waitForArt()')
        assert not other.evaluate('Scene.measure(host).issues')
        other.locator('[data-id=cover]').screenshot(path=OUT/'weekly-image.png')
        other.click('[data-id=contact]')
        assert other.locator('dialog').is_visible()
        assert not errors,errors
        print('Mobile, offline weekly page and interaction checks OK')
        browser.close()


if __name__=='__main__':
    main()
