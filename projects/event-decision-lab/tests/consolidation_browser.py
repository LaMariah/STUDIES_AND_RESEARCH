"""Integration checks for the unified Lab, legacy entry and shared learning page."""
from pathlib import Path
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
repo=Path(__file__).resolve().parents[3]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(repo)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('EVENT_LAB_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--no-zygote','--single-process'])
 page=b.new_page(viewport={'width':1440,'height':1200},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin+'/projects/event-decision-lab/');page.wait_for_selector('#kpis .kpi')
 # Required data are unknown until a supplier supplies them.
 page.get_by_label('Minimum setup hours',exact=True).fill('8');assert 'No feasible plan' in page.locator('#recommendation').inner_text();assert 'required information is missing' in page.locator('#recommendation').inner_text()
 page.get_by_text('Edit illustrative supplier rates',exact=True).click();page.locator('#quotes summary').filter(has_text='City studio').click();page.get_by_label('City studio · Setup hours available',exact=True).fill('8');assert 'Passes all modelled checks' in page.locator('#recommendation').inner_text()
 page.get_by_role('button',name='Reset example').click();page.get_by_label('Example dataset').select_option('guide');page.wait_for_function("document.querySelector('#kpis').textContent.includes('44,200')")
 assert page.locator('#plan-select option').count()==9;assert 'one per 3' in page.locator('#dataset-note').inner_text()
 page.get_by_label('Attendees',exact=True).fill('151');assert '€47,372' in page.locator('#kpis').inner_text()
 page.get_by_label('Travelers (% of attendees)',exact=True).fill('0');assert '0 rooms' in page.locator('#kpis').inner_text()
 # Legacy URL enters the same UI and dataset.
 page.goto(origin+'/projects/event-cost-solver/solver/');page.wait_for_url('**/event-decision-lab/?preset=guide#lab');page.wait_for_function("document.querySelector('#kpis').textContent.includes('44,200')")
 # Learning page has no independent runtime calculator and retains all lesson anchors.
 page.goto(origin+'/projects/event-cost-solver/');assert page.locator('script').count()==0
 for anchor in ['flow','costs','capacity','scenarios','vehicles','model']:assert page.locator('#'+anchor).count()==1
 page.goto(origin+'/projects/event-decision-lab/');page.wait_for_selector('#kpis .kpi')
 for width in [360,768,1440]:
  page.set_viewport_size({'width':width,'height':1000});page.wait_for_function("Math.abs(document.querySelector('#cost-chart svg').viewBox.baseVal.width-document.querySelector('#cost-chart').clientWidth)<1")
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  assert not page.evaluate("""() => [...document.querySelectorAll('svg.chart text')].filter(t=>{const b=t.getBBox(),v=t.closest('svg').viewBox.baseVal;return b.x<-.5||b.x+b.width>v.width+.5}).map(t=>t.textContent)""")
 page.set_viewport_size({'width':360,'height':1000});page.wait_for_function("Math.abs(document.querySelector('#cost-chart svg').viewBox.baseVal.width-document.querySelector('#cost-chart').clientWidth)<1");page.locator('#capacity-chart').scroll_into_view_if_needed();page.screenshot(path=str(repo/'projects/event-decision-lab/preview-mobile-chart.png'));page.set_viewport_size({'width':1440,'height':1800});page.wait_for_function("Math.abs(document.querySelector('#cost-chart svg').viewBox.baseVal.width-document.querySelector('#cost-chart').clientWidth)<1");page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(repo/'projects/event-decision-lab/preview-desktop.png'))
 page.locator('#cost-chart').scroll_into_view_if_needed();page.screenshot(path=str(repo/'projects/event-decision-lab/preview-charts.png'))
 assert not errors,errors
 b.close()
server.shutdown()
print('PASS unified browser: missing required information, supplier confirmation, both presets, traveler-rule editing, legacy redirect, linked lessons, responsive charts and no page errors.')
