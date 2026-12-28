"""Check that every premade shader page can be reopened offline and matches its JSON."""
import json
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def test():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        files = sorted((ROOT / 'dist/effects').glob('*.html'))
        assert len(files)==5
        for file in files:
            page = browser.new_page(offline=True, viewport={'width': 410, 'height': 340})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.set_content(file.read_text())
            assert page.evaluate('pageScene')==json.loads(file.with_suffix('.json').read_text())
            page.keyboard.press('Space')
            assert not page.evaluate('running')
            assert page.evaluate("host.querySelector('canvas').toDataURL().length > 10000")
            assert page.evaluate("""() => {
              const c=host.querySelector('canvas');
              Graphics.play(host,0); const first=c.toDataURL();
              Graphics.play(host,1.75); return c.toDataURL()!==first;
            }""")
            assert not errors,errors
            print(file.name,'OK')
            page.close()
        browser.close()


if __name__=='__main__':
    test()
