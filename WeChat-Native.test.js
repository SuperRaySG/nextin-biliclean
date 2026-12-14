const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const load=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const wx=load('WeChat-Clean.sgmodule'),all=load('Personal-Nextin-Clean.sgmodule'),bili=load('Nextin-BiliClean.sgmodule');
const parse=s=>Array.from(s.matchAll(/^(\^https:\/\/.*?) url reject-200$/gm),m=>new RegExp(m[1]));
const count=(s,u)=>parse(s).filter(r=>r.test(u)).length;
const host='https://mp.weixin.qq.com';
let n=0;
function test(name,fn){fn();n++;console.log('PASS '+name);}
for(const s of [wx,all]){
 const label=s===wx?'WeChat':'Combined';
 for(const endpoint of ['getappmsgad','cps_product_info'])
  for(const suffix of ['', '?a=1'])
   for(const origin of [host,host+':443'])
    test(label+' blocks '+origin+'/mp/'+endpoint+suffix,()=>assert.equal(count(s,origin+'/mp/'+endpoint+suffix),1));
 for(const p of ['/s/vm0Y2wqfucHd29QxAs0idg','/s?__biz=example','/mp/getappmsgext','/mp/getappmsgadOther','/mp/getappmsgad/other','/mp/relatedarticle','/mp/masonryfeed','/mp/relatedsearchword','/mp/jsmonitor','/mp/profile_ext','/mp/verify','/mp/appmsgreport'])
  test(label+' leaves '+p,()=>assert.equal(count(s,host+p),0));
 for(const origin of ['https://mp.weixin.qq.com.evil.test','https://pay.weixin.qq.com','https://api.mch.weixin.qq.com','https://mp.weixin.qq.com:444'])
  test(label+' excludes '+origin,()=>assert.equal(count(s,origin+'/mp/getappmsgad'),0));
 for(const h of ['wxsmw.wxs.qq.com','wximg.wxs.qq.com','wxsnsdy.wxs.qq.com','wxsnsdythumb.wxs.qq.com','wxsmsdy.video.qq.com'])
  test(label+' existing media '+h,()=>assert.equal(count(s,'https://'+h+'/ad.jpg'),1));
 test(label+' native rewrite count',()=>assert.equal(parse(s).length,2));
 test(label+' no overlapping WeChat response script',()=>assert(!/WeChatArticleAds\s*=/.test(s)));
 test(label+' includes exact MITM host',()=>assert(s.match(/^hostname = .*$/m)[0].split(/[=,]/).map(v=>v.trim()).includes('mp.weixin.qq.com')));
}
test('Bili script unchanged in combined',()=>assert.equal(all.match(/^BiliClean = .*$/m)[0],bili.match(/^BiliClean = .*$/m)[0]));
test('standalone no empty script section',()=>assert(!/\[Script\]/.test(wx)));
console.log('TOTAL '+n+' PASS');
