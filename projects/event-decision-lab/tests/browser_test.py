from pathlib import Path
import os,threading,http.server,functools,tempfile
from playwright.sync_api import sync_playwright
repo=Path(__file__).resolve().parents[3]
out=repo/'projects/event-decision-lab'
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(repo)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/projects/event-decision-lab/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('EVENT_LAB_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':1800},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url);page.wait_for_selector('#kpis .kpi')
 assert '€34,216' in page.locator('#kpis').inner_text();assert page.locator('#plan-select option').count()==216
 assert page.locator('#scenario-table tbody tr').count()==6
 page.screenshot(path=str(out/'preview-desktop.png'),full_page=False)
 # Real interaction: no feasible option under a restrictive budget.
 page.get_by_label('Total budget (EUR)').fill('1000');assert 'No feasible plan' in page.locator('#recommendation').inner_text()
 page.get_by_role('button',name='Reset example').click();page.get_by_label('Attendees',exact=True).fill('180');assert '180' in page.locator('#attendees-value').inner_text();assert 'Garden hall' in page.locator('#recommendation').inner_text()
 page.get_by_role('button',name='Save in this browser').click();page.reload();page.wait_for_selector('#kpis .kpi');assert page.get_by_label('Attendees',exact=True).input_value()=='180'
 with page.expect_download() as d:page.get_by_role('button',name='Download plan JSON').click()
 f=Path('/tmp/exported-event-plan.json');d.value.save_as(f)
 page.get_by_role('button',name='Reset example').click();page.get_by_label('Load plan JSON').set_input_files(f);page.wait_for_function("document.querySelector('#attendees').value === '180'")
 # Import rejects invalid data, keeping last valid plan.
 Path('/tmp/bad-event-plan.json').write_text('{"version":1,"inputs":{}}');page.get_by_label('Load plan JSON').set_input_files('/tmp/bad-event-plan.json');page.wait_for_function("document.querySelector('#error').textContent.includes('Unable to load')");assert page.get_by_label('Attendees',exact=True).input_value()=='180'
 page.get_by_role('button',name='Reset example').click();page.get_by_text('Edit illustrative supplier rates',exact=True).click();page.locator('#quotes summary').filter(has_text='City studio').click();page.get_by_label('City studio · Venue hire',exact=True).fill('10000');assert '€34,216' not in page.locator('#kpis').inner_text()
 page.get_by_role('button',name='Reset example').click()
 for width in [360,768,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_function("document.querySelector('#cost-chart svg').viewBox.baseVal.width <= document.querySelector('#cost-chart').clientWidth + 1")
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'overflow at {width}'
  if width==360:page.screenshot(path=str(out/'preview-mobile.png'),full_page=True)
 assert not errors,errors
 print('PASS browser: initial render, no feasible state, attendance, saved state, export/import, invalid import, quote editing, responsive widths 360/768/1440, zero JavaScript errors.')
 browser.close()
server.shutdown()
