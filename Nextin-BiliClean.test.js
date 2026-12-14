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
for (const u of [feed+'/relate/story',feed+'/other',app+'/x/v2/account/myinfo',app+'/x/v2/splash/listOther','https://grpc.biliapi.net/bilibili.app.viewunite.v1.View/View','https://app.bilibili.com.evil.test/x/v2/feed/index','https://app.bilibili.com:444/x/v2/feed/index',app+'/x/v2/feed/index/story/cartExtra',app+'/x/v2/feed/index2']) test('URL','exclude '+u,()=>assert(!re.test(u)));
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
for (const u of [app+'/x/v2/account/myinfo',app+'/x/v2/feed/index/relate/story','https://app.bilibili.com.evil.test/x/v2/feed/index']) test('Regression','untargeted '+u,()=>{let raw=wrap({items:[a]});assert.equal(run(u,raw),raw);});
test('Regression','nonad cart',()=>{let raw=wrap({anchor:{id:1},other:2});assert.equal(run(cart,raw),raw);});
test('Regression','large payload guard',()=>{let raw=wrap({items:[a],padding:'x'.repeat(3145728)});assert.equal(run(feed,raw),raw);});
test('Regression','safety fields retained',()=>{let input={items:[a,n],teenagers_mode:1,content_filter:{enabled:true},account:{id:9}};assert.deepEqual(JSON.parse(run(story,wrap(input))).data,{...input,items:[n]});});
test('Regression','idempotence',()=>{let raw=wrap({items:[a,n]});let once=run(story,raw);assert.equal(run(story,once),once);});
for (const [label,ad] of Object.entries({badge:{badge:{text:'创作推广'}},reason:{rcmd_reason_style:{text:'广告'}},badgeArray:{cover_badge:[{text:'创作推广'}]},creative:{creative_id:123},creativeContent:{ad_info:{creative_content:{title:'红果短剧'}}}})) test('NewAds',label,()=>assert.deepEqual(items([n,ad]),[n]));
for (const record of [{title:'红果短剧',rcmd_reason_style:{text:'热门'}},{title:'创作推广教程'},{badge:{text:'推广技巧'}},{ad_info:{creative_content:{}}},{creative_id:0}]) test('NewRegression',JSON.stringify(record),()=>assert.deepEqual(items([a,record]),[record]));
const nav=app+'/x/resource/show/tab/v2';
for(const u of [nav,app+'/x/resource/show/tab',feed.replace('bilibili.com','biliapi.net'),story.replace('bilibili.com','biliapi.net'),nav.replace('bilibili.com','biliapi.net')]) test('V2URL',u,()=>assert(re.test(u)));
for(const u of [nav+'/extra',app+'/x/resource/show/tab/v3','https://app.biliapi.net.evil.test/x/v2/feed/index']) test('V2URL','exclude '+u,()=>assert(!re.test(u)));
test('V2Nav','remove mall only and preserve safety',()=>{let data={bottom:[{name:'首页',pos:1},{name:'会员购',pos:2},{name:'青少年模式',pos:3},{name:'我的',pos:4}],teenagers_mode:1,tab:[{name:'推荐'}]};assert.deepEqual(JSON.parse(run(nav,wrap(data))).data,{...data,bottom:[{name:'首页',pos:1},{name:'青少年模式',pos:2},{name:'我的',pos:3}]});});
test('V2Nav','tab id',()=>assert.deepEqual(JSON.parse(run(nav,wrap({bottom:[{tab_id:'会员购Bottom'},n]}))).data.bottom,[n]));
test('V2Nav','ordinary navigation unchanged',()=>{let raw=wrap({bottom:[{name:'我的',pos:1}]});assert.equal(run(nav,raw),raw);});
for(const record of [{goto:'mall'},{card_goto:'mall_goods'},{uri:'bilibili://mall/home'},{jump_url:'https://mall.bilibili.com/detail'},{badge:{text:'会员购'}}]) test('V2Mall',JSON.stringify(record),()=>assert.deepEqual(items([n,record]),[n]));
for(const record of [{title:'会员购测评'},{uri:'https://mall.bilibili.com.evil.test/detail'},{goto:'normal',title:'红果短剧'},{ad_info:{is_ad_loc:true}},{badge:{text:'会员购测评'}}]) test('V2Safe',JSON.stringify(record),()=>assert.deepEqual(items([a,record]),[record]));
test('V2Cart','dedicated ad anchor',()=>assert.deepEqual(JSON.parse(run(cart,wrap({anchor:{ad_info:{resource:123}},other:1}))).data,{other:1}));
test('V2Cart','unrecognized anchor retained',()=>{let raw=wrap({anchor:{ad_info:{},title:'普通内容'},other:1});assert.equal(run(cart,raw),raw);});
test('V2Live','nested ad flag',()=>assert.deepEqual(JSON.parse(run(lf,wrap({card_list:[{card_data:{small_card_v1:{is_ad:true}}},n]}))).data.card_list,[n]));
test('V2Alias','alternate host',()=>assert.deepEqual(items([n,a],story.replace('bilibili.com','biliapi.net')),[n]));

const normalBanner={type:'normal',title:'活动通知'};
const promotedBanner={type:'ad',title:'商业推广'};
test('V21Promotion','mixed home banner',()=>assert.deepEqual(items([{card_goto:'banner',banner_item:[normalBanner,promotedBanner]},n],feed),[{card_goto:'banner',banner_item:[normalBanner]},n]));
test('V21Promotion','all-ad banner wrapper',()=>assert.deepEqual(items([{card_type:'banner_v8',banner_item:[promotedBanner]},n],feed),[n]));
test('V21Promotion','nested banner ad flag',()=>assert.deepEqual(items([{card_goto:'banner',banner_item:[normalBanner,{ad_info:{creative_id:8}}]}],feed),[{card_goto:'banner',banner_item:[normalBanner]}]));
test('V21Promotion','story commercial icon',()=>assert.deepEqual(items([{...n,story_cart_icon:{url:'https://example.invalid/shop'},image_infos:[1],game_info:{id:2}}]),[{...n,image_infos:[1],game_info:{id:2}}]));
test('V21Promotion','goto_icon commercial badge',()=>assert.deepEqual(items([n,{card_goto:'av',goto_icon:{text:'创作推广'}}],feed),[n]));
test('V21Promotion','story icon alternate host',()=>assert.deepEqual(items([{...n,story_cart_icon:{id:1}}],story.replace('bilibili.com','biliapi.net')),[n]));
test('V21Safe','ordinary goto icon',()=>assert.deepEqual(items([{...n,goto_icon:{text:'竖屏'}}]),[{...n,goto_icon:{text:'竖屏'}}]));
test('V21Safe','ordinary banner and title',()=>{const raw=wrap({items:[{card_goto:'banner',banner_item:[normalBanner]}, {title:'红果短剧推广解析'}]});assert.equal(run(feed,raw),raw);});
test('V21Safe','empty banner unchanged',()=>{const raw=wrap({items:[{card_goto:'banner',banner_item:[]}]});assert.equal(run(feed,raw),raw);});
test('V21Safe','unknown wrapper retains main item',()=>assert.deepEqual(items([{...n,banner_item:[promotedBanner]}],feed),[{...n,banner_item:[]}]));
test('V21Safe','normal live banner survives',()=>assert.deepEqual(items([{card_goto:'banner',banner_item:[{ad_info:{is_ad_loc:true},type:'normal'}]}],feed),[{card_goto:'banner',banner_item:[{ad_info:{is_ad_loc:true},type:'normal'}]}]));
test('V21Safe','home shopping icon outside story untouched',()=>{const raw=wrap({items:[{...n,story_cart_icon:{id:1}}]});assert.equal(run(feed,raw),raw);});
test('V21Safe','nested 64-bit identifier exact',()=>{const raw='{"code":0,"data":{"items":[{"card_goto":"banner","banner_item":[{"type":"normal","id":9223372036854775807},{"type":"ad"}]}]}}';const out=run(feed,raw);assert(out.includes('9223372036854775807'));assert(!out.includes('"type":"ad"'));});
test('V21Safe','story safety fields preserved',()=>{const d={items:[{...n,story_cart_icon:{id:1},teenagers_mode:1}],content_filter:{enabled:true}};assert.deepEqual(JSON.parse(run(story,wrap(d))).data,{...d,items:[{...n,teenagers_mode:1}]});});

console.log('SUMMARY',JSON.stringify(groups));if(Object.values(groups).some(x=>x.fail))process.exitCode=1;
