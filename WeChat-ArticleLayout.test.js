const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/WeChat-ArticleLayout.js','utf8');
const url='https://mp.weixin.qq.com/s/test-id';
const fixture='<!doctype html><html><head><title>Sample</title></head><body><div id="js_content"><img id="normal_image" src="data:,x"><p>Text</p></div><div id="js_bottom_ad_area" style="height:240px;margin:10px 0;padding:5px">Ad placeholder</div><div id="comments">Comments</div><div id="js_bottom_ad_area_extra">Other</div><div id="safety_notice">Notice</div></body></html>';
const style='<style id="nextin-wx-layout-14">#js_bottom_ad_area,#gdt_area,.js_ad_link[data-aid][data-pt],#js_content #js_ad_area,#js_content mp-common-ad,#js_comment_ad_area,#js_cmt_ad_area{display:none!important}</style>';
function run(u,b,headers={'Content-Type':'text/html; charset=utf-8'},statusCode=200){let result,calls=0;vm.runInNewContext(code,{$request:{url:u},$response:{body:b,headers,statusCode},$done:x=>{result=x;calls++}},{timeout:1000});assert.equal(calls,1);return result.body===undefined?b:result.body;}
let n=0;function test(name,f){f();n++;console.log('PASS '+name);}
const patched=run(url,fixture);
test('only inject exact style',()=>assert.equal(patched.replace(style,''),fixture));
test('style after head',()=>assert(patched.includes('<head>'+style)));
test('idempotence',()=>assert.equal(run(url,patched),patched));
for(const u of ['https://mp.weixin.qq.com/s?__biz=sample','https://mp.weixin.qq.com:443/s/abc_DEF-1?x=1','https://mp.weixin.qq.com/s/abc'])test('route '+u,()=>assert(run(u,fixture).includes(style)));
for(const u of ['https://mp.weixin.qq.com/mp/getappmsgext','https://mp.weixin.qq.com/mp/getappmsgad','https://mp.weixin.qq.com.evil.test/s/abc','https://mp.weixin.qq.com/s/abc/other','https://pay.weixin.qq.com/s/abc','https://mp.weixin.qq.com/something','http://mp.weixin.qq.com/s/abc'])test('exclude '+u,()=>assert.equal(run(u,fixture),fixture));
for(const b of ['{"hello":1}','<html><head></head><body>Safety page</body></html>',fixture.replace('id="js_content"','data-id="js_content"'),fixture.replace('</head>',''),fixture.replace('<head>','')])test('unmodified invalid or nonarticle',()=>assert.equal(run(url,b),b));
for(const t of ['application/json','text/plain','image/png'])test('content type '+t,()=>assert.equal(run(url,fixture,{'content-type':t}),fixture));
for(const s of [302,401,500])test('status '+s,()=>assert.equal(run(url,fixture,{},s),fixture));
test('absent header',()=>assert(run(url,fixture,{}).includes(style)));
test('large response unchanged',()=>{const b=fixture+' '.repeat(8388608);assert.equal(run(url,b),b);});
fs.writeFileSync(__dirname+'/fixture-before.html',fixture);fs.writeFileSync(__dirname+'/fixture-after.html',patched);
console.log('TOTAL '+n+' PASS');
