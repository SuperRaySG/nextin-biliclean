const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'WeChat-Clean.js'),'utf8');
const moduleText=fs.readFileSync(path.join(__dirname,'WeChat-Clean.sgmodule'),'utf8');
const rx=new RegExp(moduleText.match(/pattern=(.*?), requires-body=/)[1]);
const media=new RegExp(moduleText.match(/^(\^https:\/\/.*?) url reject-200$/m)[1]);
const base='https://mp.weixin.qq.com/mp/getappmsgad';
function run(url,body,statusCode){let r,calls=0;vm.runInNewContext(code,{$request:{url},$response:{body,statusCode},$done:x=>{r=x;calls++;}},{timeout:3000});assert.equal(calls,1);return r.body===undefined?body:r.body;}
const input='{"appid":"abc","id":9223372036854775807,"advertisement_num":2,"advertisement_info":[{"ad":1},{"ad":2}],"nested":{"advertisement_num":7},"teenagers_mode":1}';
const expected=input.replace('"advertisement_num":2','"advertisement_num":0').replace('[{"ad":1},{"ad":2}]','[]');
let n=0;
function test(name,f){f();n++;console.log('PASS '+name);}
test('article cleanup and exact 64-bit ID',()=>assert.equal(run(base,input,200),expected));
test('idempotence',()=>assert.equal(run(base,expected,200),expected));
test('query',()=>assert.equal(run(base+'?x=1',input),expected));
test('port',()=>assert.equal(run(base.replace('.com/','.com:443/'),input),expected));
test('escaped key',()=>assert.equal(run(base,'{"advertisement_\\u006eum":1,"advertisement_info":[1]}'),'{"advertisement_\\u006eum":0,"advertisement_info":[]}'));
test('reverse ordering',()=>assert.equal(run(base,' { "advertisement_info" : [1], "advertisement_num": 1 } '),' { "advertisement_info" : [], "advertisement_num": 0 } '));
for(const x of ['{broken','[]','null','{"advertisement_num":1}','{"advertisement_num":1,"advertisement_info":{}}','{"advertisement_num":"1","advertisement_info":[1]}','{"advertisement_num":-1,"advertisement_info":[1]}','{"advertisement_num":1,"advertisement_num":2,"advertisement_info":[1]}','{"base_resp":{"ret":-1},"advertisement_num":1,"advertisement_info":[1]}','{"ret":1,"advertisement_num":1,"advertisement_info":[1]}','{"code":1,"advertisement_num":1,"advertisement_info":[1]}'])test('unchanged '+x,()=>assert.equal(run(base,x),x));
for(const u of ['https://mp.weixin.qq.com/s','https://mp.weixin.qq.com/mp/getappmsgadOther','https://mp.weixin.qq.com.evil.test/mp/getappmsgad','https://pay.weixin.qq.com/mp/getappmsgad','https://api.mch.weixin.qq.com/mp/getappmsgad'])test('exclude '+u,()=>{assert.equal(run(u,input),input);assert(!rx.test(u));});
for(const status of [302,401,500,'200'])test('status '+status,()=>assert.equal(run(base,input,status),input));
for(const h of ['wxsmw.wxs.qq.com','wximg.wxs.qq.com','wxsnsdy.wxs.qq.com','wxsnsdythumb.wxs.qq.com','wxsmsdy.video.qq.com'])test('media '+h,()=>assert(media.test('https://'+h+'/ad.jpg')));
for(const h of ['wxs.qq.com','wxa.wxs.qq.com','mmbiz.qpic.cn','wx.qlogo.cn','mp.weixin.qq.com','pay.weixin.qq.com','api.mch.weixin.qq.com','wximg.wxs.qq.com.evil.test'])test('media exclude '+h,()=>assert(!media.test('https://'+h+'/photo.jpg')));
const ext='https://mp.weixin.qq.com/mp/getappmsgext';
test('active ext script route',()=>assert(rx.test(ext+'?x=1')));
test('ext response preserves stats and token bytes',()=>{
 const raw='{"advertisement_info":[{"ad":1}],"advertisement_num":1,"appmsgstat":{"read_num":288,"like_num":12},"base_resp":{"wxtoken":2045685972},"reward_head_imgs":[],"id":9223372036854775807}';
 assert.equal(run(ext,raw,200),raw.replace('[{"ad":1}]','[]').replace('"advertisement_num":1','"advertisement_num":0'));
});
test('ext query',()=>assert.equal(run(ext+'?foo=1',input,200),expected));
test('ext error preserved',()=>{const s='{"base_resp":{"ret":-1},"advertisement_num":1,"advertisement_info":[1]}';assert.equal(run(ext,s,200),s);});
test('ext no ad fields untouched',()=>{const s='{"appmsgstat":{"read_num":123}}';assert.equal(run(ext,s),s);});
test('ext unrelated nested data retained',()=>{const s='{"advertisement_num":1,"advertisement_info":[1],"data":{"advertisement_info":[2]},"content_filter":{"enabled":true}}';assert.equal(run(ext,s),s.replace('"advertisement_num":1','"advertisement_num":0').replace('"advertisement_info":[1]','"advertisement_info":[]'));});
test('ext zero unchanged',()=>assert.equal(run(ext,expected),expected));
test('ext nonjson unchanged',()=>assert.equal(run(ext,'<html>error</html>'),'<html>error</html>'));
test('ext suffix excluded',()=>{assert(!rx.test(ext+'Other'));assert.equal(run(ext+'Other',input),input);});
test('native ad route remains distinct',()=>{const native=new RegExp(moduleText.split('\n').find(x=>x.includes('getappmsgad|cps_product_info')).split(' url ')[0]);assert(native.test(base));assert(!native.test(ext));assert(!rx.test(base));});
console.log('TOTAL '+n+' PASS');
