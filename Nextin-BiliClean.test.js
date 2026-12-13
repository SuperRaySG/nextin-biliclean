const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname,'Nextin-BiliClean.js'),'utf8');
const script = new vm.Script(code);
const config = fs.readFileSync(path.join(__dirname,'Nextin-BiliClean.sgmodule'),'utf8');
const re = new RegExp(config.match(/pattern=(.*?), requires-body=/)[1]);
const app='https://app.bilibili.com', live='https://api.live.bilibili.com';
const feed=app+'/x/v2/feed/index', story=feed+'/story', cart=story+'/cart';
const lf=live+'/xlive/app-interface/v2/index/feed', lr=live+'/xlive/app-room/v1/index/getInfoByRoom';
const splash=app+'/x/v2/splash/list';
function run(url, raw) { let result, calls=0; script.runInNewContext({$request:{url},$response:{body:raw},$done:x=>{result=x;calls++;}},{timeout:5000}); assert.equal(calls,1); return result.body===undefined?raw:result.body; }
function wrap(data){return JSON.stringify({code:0,data});}
function items(xs, url=story){return JSON.parse(run(url,wrap({items:xs}))).data.items;}
const groups = {};
function test(group,name,fn){let r=groups[group]??={pass:0,fail:0};try{fn();r.pass++;console.log('PASS',group,name);}catch(e){r.fail++; console.log('FAIL',group,name,e.message);}}
const a={card_goto:'vertical_ad_av'}, n={card_goto:'vertical_av',id:2};
for (const u of [feed,story,cart,splash,app+'/x/v2/splash/show',app+'/x/v2/splash/brand/list',app+'/x/v2/splash/event/list2',lf,lr,feed+'?foo=1',feed.replace('.com/','.com:443/')]) test('URL','match '+u,()=>assert(re.test(u)));
for (const u of [feed+'/relate/story',feed+'/other',app+'/x/resource/show/tab/v2',app+'/x/v2/account/myinfo',app+'/x/v2/splash/listOther','https://grpc.biliapi.net/bilibili.app.viewunite.v1.View/View','https://app.bilibili.com.evil.test/x/v2/feed/index','https://app.bilibili.com:444/x/v2/feed/index',app+'/x/v2/feed/index/story/cartExtra',app+'/x/v2/feed/index2']) test('URL','exclude '+u,()=>assert(!re.test(u)));
for (const [label,ad] of Object.entries({vertical:a,live:{card_goto:'vertical_ad_live'},picture:{card_goto:'vertical_ad_picture'},home:{card_goto:'ad_av'},nested:{ad_info:{is_ad:true}},flag:{is_ad:true},numeric:{is_ad:1},creative:{ad_info:{creative_id:'1200076899473178624'}},type:{card_type:'ad_web_s'}})) test('Ads',label,()=>assert.deepEqual(items([n,ad]),[n]));
test('Ads','all advertisements',()=>assert.deepEqual(items([a,a]),[]));
test('Ads','home feed',()=>assert.deepEqual(items([n,{goto:'ad_av'}],feed),[n]));
test('Ads','cart advertising anchor',()=>assert.deepEqual(JSON.parse(run(cart,wrap({anchor:{ad_info:{creative_id:123}},other:1}))).data,{other:1}));
for (const end of ['list','show','brand/list','event/list2']) test('Ads','splash '+end,()=>assert.deepEqual(JSON.parse(run(app+'/x/v2/splash/'+end,wrap({list:[1],show:[2],keep_ids:[3],pull_interval:900}))).data,{list:[],show:[],keep_ids:[],pull_interval:900}));
test('Ads','live ad card',()=>assert.deepEqual(JSON.parse(run(lf,wrap({card_list:[{is_ad:true},n]}))).data.card_list,[n]));
test('Ads','live game ad',()=>assert.deepEqual(JSON.parse(run(lr,wrap({ad_livegame_info:{is_ad:true},room_info:{id:1}}))).data,{room_info:{id:1}}));
const normal={card_goto:'live',ad_info:{is_ad_loc:true,resource:1890}};
for (const [label,record] of Object.entries({normal:n,normalLive:normal,zero:{ad_info:{creative_id:0}},falseFlag:{is_ad:false},nullInfo:{ad_info:null},title:{title:'红果短剧 普通讨论'},unknown:{type:'other'},null:null})) test('Regression',label,()=>assert.deepEqual(items([a,record]),[record]));
test('Regression','large ID exact',()=>{let raw='{"code":0,"data":{"items":[{"id":1200076899473178624,"ratio":1.234567890123456789,"card_goto":"vertical_av"},{"card_goto":"vertical_ad_av"}]}}';let out=run(story,raw);assert(out.includes('1200076899473178624'));assert(out.includes('1.234567890123456789'));assert(!out.includes('vertical_ad_av'));});
test('Regression','marker collision',()=>{let raw=wrap({items:[a,{title:'__NX_BILI_NUM_0',id:3}]});assert.deepEqual(JSON.parse(run(story,raw)).data.items,[{title:'__NX_BILI_NUM_0',id:3}]);});
test('Regression','escaped marker collision',()=>{let raw='{"code":0,"data":{"items":[{"title":"\\u005f_NX_BILI_NUM_0","id":4},{"card_goto":"ad_av"}]}}';assert.deepEqual(JSON.parse(run(feed,raw)).data.items,[{title:'__NX_BILI_NUM_0',id:4}]);});
for (const raw of ['{broken','<html>','',wrap({items:[n]}),'{"code":-101,"data":{"items":[{"is_ad":true}]}}','{"code":0,"data":null}']) test('Regression','passthrough '+raw.slice(0,40),()=>assert.equal(run(feed,raw),raw));
for (const u of [app+'/x/resource/show/tab/v2',app+'/x/v2/account/myinfo',app+'/x/v2/feed/index/relate/story','https://app.bilibili.com.evil.test/x/v2/feed/index']) test('Regression','untargeted '+u,()=>{let raw=wrap({items:[a]});assert.equal(run(u,raw),raw);});
test('Regression','nonad cart',()=>{let raw=wrap({anchor:{id:1},other:2});assert.equal(run(cart,raw),raw);});
test('Regression','large payload guard',()=>{let raw=wrap({items:[a],padding:'x'.repeat(3145728)});assert.equal(run(feed,raw),raw);});
test('Regression','safety fields retained',()=>{let input={items:[a,n],teenagers_mode:1,content_filter:{enabled:true},account:{id:9}};assert.deepEqual(JSON.parse(run(story,wrap(input))).data,{...input,items:[n]});});
test('Regression','idempotence',()=>{let raw=wrap({items:[a,n]});let once=run(story,raw);assert.equal(run(story,once),once);});
for (const [label,ad] of Object.entries({badge:{badge:{text:'创作推广'}},reason:{rcmd_reason_style:{text:'广告'}},badgeArray:{cover_badge:[{text:'创作推广'}]},creative:{creative_id:123},creativeContent:{ad_info:{creative_content:{title:'红果短剧'}}}})) test('NewAds',label,()=>assert.deepEqual(items([n,ad]),[n]));
for (const record of [{title:'红果短剧',rcmd_reason_style:{text:'热门'}},{title:'创作推广教程'},{badge:{text:'推广技巧'}},{ad_info:{creative_content:{}}},{creative_id:0}]) test('NewRegression',JSON.stringify(record),()=>assert.deepEqual(items([a,record]),[record]));
console.log('SUMMARY',JSON.stringify(groups));if(Object.values(groups).some(x=>x.fail))process.exitCode=1;
