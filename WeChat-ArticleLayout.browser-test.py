from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path('fixture-after.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page()
 page.set_content(html)
 # Add synthetic ad containers and ordinary comments, not real WeChat DOM.
 page.evaluate('''() => {document.querySelector('#js_content').insertAdjacentHTML('beforeend','<div id="js_ad_area" style="height:120px">Ad</div><mp-common-ad style="display:block;height:120px">Ad</mp-common-ad>');document.querySelector('#comments').insertAdjacentHTML('beforeend','<div id="js_comment_ad_area" style="height:150px">Ad</div><div id="js_cmt_ad_area" style="height:150px">Ad</div><div id="normal_comment">正常评论：这是一条广告分析留言</div><div id="normal_similar" class="comment_advice">Advice</div><a id="normal_link" class="js_ad_link" href="#">Ordinary link missing ad data</a><a id="ad_link" class="js_ad_link" data-aid="1" data-pt="2" style="display:block;height:50px">Ad</a>');document.body.insertAdjacentHTML('beforeend','<div id="gdt_area" style="height:200px">Ad</div>')}''')
 for selector in ['#js_bottom_ad_area','#gdt_area','#ad_link','#js_content #js_ad_area','#js_content mp-common-ad','#js_comment_ad_area','#js_cmt_ad_area']:
  assert page.locator(selector).evaluate('(e)=>getComputedStyle(e).display')=='none',selector
  assert page.locator(selector).evaluate('(e)=>e.getBoundingClientRect().height')==0,selector
  print('PASS hidden/zero height',selector)
 for selector in ['#js_content','#normal_image','#comments','#normal_comment','#normal_similar','#normal_link','#js_bottom_ad_area_extra','#safety_notice']:
  assert page.locator(selector).evaluate('(e)=>getComputedStyle(e).display')!='none',selector
  print('PASS preserved',selector)
 b.close()
