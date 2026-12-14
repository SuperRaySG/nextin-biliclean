from pathlib import Path
from playwright.sync_api import sync_playwright
import re
# Run node WeChat-ArticleLayout.test.js before this test.
fixture=Path(__file__).with_name('fixture-after.html').read_text()
css=re.search(r'<style id="nextin-wx-layout-15">(.*?)</style>',fixture,re.S).group(1)
html='''<!doctype html><html><head><style> .box{height:240px;min-height:210px;margin:15px;padding:12px;border:2px solid red} </style><style>'''+css+'''</style></head><body>
<div id="js_content"><p id="normal_text">Normal</p><img id="normal_image" src="data:,normal"><div id="body_wrap" class="ad-wrapper box"><mp-common-ad></mp-common-ad></div><div id="mixed" class="ad-wrapper box"><mp-common-ad></mp-common-ad><p id="keep_text">Normal paragraph</p></div><div id="generic" class="box"><mp-common-ad></mp-common-ad><p>Normal</p></div><section id="media_wrap" class="ad-container box"><img data-src="https://wximg.wxs.qq.com/a.jpg"></section><section id="host_spoof" class="ad-container box"><img data-src="https://wximg.wxs.qq.com.evil.test/a.jpg"></section></div>
<div id="historical" class="rich_media_extra box"><div class="line_tips_wrp">Promotion</div><a class="js_ad_link" data-aid="42" data-pt="2">Ad</a></div>
<div id="normal_extra" class="rich_media_extra box"><a class="js_ad_link">Normal</a></div>
<div id="js_bottom_ad_area" class="box">Ad</div><mp-common-ad id="outside_custom" class="box"></mp-common-ad>
<div id="comments"><div id="comment_wrap" class="ad_placeholder box"><div class="js_cmt_ad_area">Ad</div></div><p id="normal_comment">A comment about advertising</p><div id="unknown_comment" class="comment_advice box">Advice</div><div id="safety_mix" class="ad-wrapper box"><div id="js_comment_ad_area">Ad</div><div id="safety_notice" role="alert">Safety</div></div></div>
<div id="inline_override" class="js_comment_ad_area box" style="display:block!important">Ad</div>
</body></html>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=b.new_page();page.route('**/*',lambda route:route.abort());page.set_content(html)
    assert page.evaluate('CSS.supports("selector(:has(> *))")')
    n=0
    for sel in ['#body_wrap','#media_wrap','#historical','#js_bottom_ad_area','#outside_custom','#comment_wrap','#inline_override']:
        state=page.locator(sel).evaluate('(e)=>{const s=getComputedStyle(e);return [e.getBoundingClientRect().height,parseFloat(s.marginTop),parseFloat(s.marginBottom),parseFloat(s.paddingTop),parseFloat(s.paddingBottom)]}')
        assert state==[0,0,0,0,0],(sel,state);n+=1
    for sel in ['#normal_text','#normal_image','#mixed','#keep_text','#generic','#host_spoof','#normal_extra','#comments','#normal_comment','#unknown_comment','#safety_mix','#safety_notice']:
        assert page.locator(sel).evaluate('(e)=>getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden"'),sel;n+=1
    page.evaluate('''()=>{document.querySelector('#comments').insertAdjacentHTML('beforeend','<div id="dynamic_parent" class="ad-container box"><div id="js_cmt_ad_area"></div></div>')}''')
    assert page.locator('#dynamic_parent').evaluate('(e)=>e.getBoundingClientRect().height')==0;n+=1
    page.evaluate('''()=>document.querySelector('#dynamic_parent').insertAdjacentHTML('beforeend','<p>ordinary new comment</p>')''')
    assert page.locator('#dynamic_parent').evaluate('(e)=>e.getBoundingClientRect().height')>0;n+=1
    print('Chromium',n,'PASS');b.close()
