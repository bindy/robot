"""Offline lettering lab, round-trip export, layout checks and asset reuse."""
import json
import os
import shutil
import struct
from pathlib import Path

from playwright.sync_api import sync_playwright
from browser_checks import eventually

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = os.environ.get('CAPTURE_DIR')


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))

        def new(w=1380, h=918, touch=False):
            page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=touch,
                                    reduced_motion='reduce', offline=True)
            page.set_default_timeout(25000)
            page.on('pageerror', lambda e: (print(e, e.stack), errors.append(str(e))))
            return page

        def shot(page, name, **kwargs):
            if OUT:
                page.screenshot(path=Path(OUT) / (name+'.png'), **kwargs)

        page = new()
        ev, click = page.evaluate, page.click
        page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=(DIST/'index.html').read_text()))
        page.goto('http://localhost/#type')
        page.wait_for_selector('#typeChoices canvas')
        assert page.locator('#typeChoices canvas').count() == 5
        assert ev("document.querySelector('main').inert")
        shot(page, 'type-studio')
        for width in (320,350,375,390,430,540,580,680,755,815,830,885,930,960,1015,1110,1130,1200,1260,1321,1440):
            page.set_viewport_size({'width':width, 'height':900})
            assert ev("document.querySelector('header').scrollWidth <= innerWidth && $('typeLab').scrollWidth<=innerWidth"), width
            if width==390:
                eventually(page,"Math.abs($('typeStage').getBoundingClientRect().width-$('typePaper').clientWidth)<1")
                shot(page, 'type-mobile')
        assert not errors, errors
        play = "$('typeStage').querySelector('[data-component=creativeText] canvas')"
        assert ev(play+'.typeInfo.shape')=='arc'
        assert ev(play+'.typeInfo.glyphCount')==4
        with page.expect_download() as d:
            click('#typePNG')
        raw=d.value.path().read_bytes()
        assert struct.unpack('>II',raw[16:24])==(1536,896)
        click('#typeAlpha')
        with page.expect_download() as d:
            click('#typePNG')
        assert d.value.suggested_filename=='type-gold-alpha.png'
        assert len(d.value.path().read_bytes()) < len(raw)
        click('#typeAlpha')
        click('#typePlay')
        eventually(page,"Number($('typeTimeline').value)>.1")
        click('#typePlay')
        ev("$('typeTimeline').value=1.22;$('typeTimeline').dispatchEvent(new Event('input'))")
        assert ev("$('typeTime').textContent==='1.22 s'")
        page.fill('#typeWords', ' ')
        assert page.is_disabled('#typeEdit') and page.is_disabled('#typePNG')
        page.fill('#typeWords','年度策略 ETF 2026，财富观察')
        click('[data-material=silver]')
        assert ev(play+".getAttribute('aria-label')")=='年度策略 ETF 2026，财富观察'
        ev("$('type-maxLines').value=2;$('type-maxLines').dispatchEvent(new Event('input'))")
        info=ev(play+'.typeInfo')
        assert info['lineCount']==2 and not info['clipped']
        click('[data-material=ink]')
        click('[data-material=pop]')
        click('[data-material=neon]')
        click('#typeReset')
        assert page.input_value('#typeWords')=='霓虹夜游'
        path=page.locator('#typePath g').nth(1)
        box=path.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+8,y+36,steps=3)
        page.mouse.up()
        page.fill('#typeWords','财富周报')
        page.select_option('#typeMotion','pulse')
        click('#typeEdit')
        page.wait_for_selector('#saveType')
        assert ev("current.children[0].path[1][1]>.2 && current.children[0].motion==='pulse'")
        assert ev("!document.querySelector('main').inert && current.children[0].text==='财富周报'")
        assert ev("current.children[0].component==='creativeText' && !report.issues.length")
        print('Style changes, mobile widths, transparent PNG, curve handles and scene transfer OK')
        with page.expect_download() as d:
            click('#saveType')
        assert struct.unpack('>II',d.value.path().read_bytes()[16:24])==(1268,472)
        area='[aria-label="艺术字内容"]'
        word='ETF 👩‍💻 </script> 年度策略'
        page.fill(area,word)
        page.keyboard.press('Tab')
        assert ev('current.children[0].text')==word
        click('#undo')
        assert ev("current.children[0].text==='财富周报'")
        click('#redo')
        with page.expect_download() as d:
            click('#saveH5')
        view=new(768,448)
        view.set_content(d.value.path().read_text())
        assert view.evaluate('pageScene')==ev('current')
        assert view.evaluate("host.querySelector('[data-component=creativeText] canvas').typeInfo.glyphCount")==17
        view.close()
        assert ev("""() => {
          const doc=typePosters[0], update=v=>CreativeText.patch(doc,'lettering',v);
          for(const v of [{text:' '},{text:'字'.repeat(101)},{material:'__proto__'},
            {shape:'custom'},{path:[[0,0],[1,0],[.4,1],[1,1]]},{speed:10},{motion:'custom'},
            {font:'url(x)'},{color:'red'},{width:1},{autoFit:1},{maxLines:1.4}]){
            try{update(v);return false}catch{}
          }
          try{Scene.patch(doc,'lettering',{responsive:[{min:0,text:' '}]});return false}catch{}
          const host=document.createElement('div');document.body.append(host);
          const s=update({autoFit:false,text:'超长测试文字内容未开启自动缩放'});
          Scene.render(host,s,390,renderArt);
          const report=Scene.measure(host);
          host.remove();
          const custom=Library.extract(s,'lettering','my-title','标题',['示例']);
          const {scene,id}=Library.insert(demo,custom,{params:{text:'新标题',autoFit:true}});
          return report.issues.some(i=>i.type==='text-clipped') && Scene.find(scene,id).text==='新标题'
           && doc.children[0].autoFit;
        }""")
        print('Inspector changes, history, standalone H5, graphemes, validation, clipping and reuse OK')
        click('#typeOpen')
        click('[data-material=silver]')
        page.fill('#typeWords','一周财富点睛')
        click('#typeWeekly')
        eventually(page,"current.id==='weekly' && selected==='title'")
        assert ev("Scene.find(current,'title').material==='silver'")
        assert ev("!report.issues.some(i=>i.id==='title')")
        y=ev("report.layers.find(l=>l.id==='sub').y")
        page.fill(area,'全球市场周报与 ETF 配置策略')
        page.keyboard.press('Tab')
        assert ev("report.layers.find(l=>l.id==='sub').y")==y
        assert not ev("report.layers.find(l=>l.id==='title').typography.clipped")
        click('#reset')
        assert ev("Scene.find(current,'title').text==='一周财富点睛'")
        click('#libraryOpen')
        click('#filters button:text-is("艺术字")')
        assert page.locator('.tile').count()==5
        click('[data-asset=type-ink] .tileMedia')
        click('[aria-label="配色 2"]')
        click('#editType')
        eventually(page,"current.id==='typePoster' && selected==='lettering'")
        assert ev("current.children[0].color.toUpperCase()==='#F58835'")
        click('#typeOpen')
        click('#typeBack')
        eventually(page,"$('typeLab').hidden")
        assert ev("current.children[0].material==='ink'")
        page.goto('http://localhost/#weekly-type')
        eventually(page,"current.id==='weekly' && selected==='title'")
        page.goto('http://localhost/#lettering')
        eventually(page,"current.id==='typePoster'")
        click('#tree .item >> nth=0')
        click('#addType')
        assert ev("Scene.find(current,selected).component==='creativeText'")
        assert not errors, errors
        print('Weekly preview, reset, stable subtitle, catalog, deep links and insertion OK')
        page.close()
        page=new(390,844,True)
        page.route('**/*',lambda r:r.fulfill(content_type='text/html',body=(DIST/'index.html').read_text()))
        page.goto('http://localhost/#type')
        page.tap('[data-material=neon]')
        page.locator('#typeWeekly').scroll_into_view_if_needed()
        assert 58<=page.evaluate("$('typePaper').getBoundingClientRect().top")<70
        page.tap('#typeWeekly')
        eventually(page,"current.id==='weekly' && selected==='title'")
        page.close()
        files=sorted((DIST/'lettering').glob('*.html'))
        assert len(files)==5
        page=new(390,844)
        for file in files:
            page.set_content(file.read_text())
            assert page.evaluate('pageScene')==json.loads(file.with_suffix('.json').read_text())
            assert page.evaluate("""() => {
              const c=host.querySelector('[data-component=creativeText] canvas');
              return !c.typeInfo.clipped && c.toDataURL().length>30000;
            }""")
            page.goto('about:blank')
        page.set_content((DIST/'weekly-type.html').read_text())
        page.evaluate("waitForArt()")
        assert page.evaluate("host.querySelector('[data-id=title] canvas').typeInfo.glyphCount===6")
        shot(page, 'weekly-type',full_page=True)
        assert not errors, errors
        browser.close()
        print('Touch, offline poster/JSON pairs and weekly page OK')


if __name__=='__main__':
    test()
