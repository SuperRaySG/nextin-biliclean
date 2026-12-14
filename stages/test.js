function verify(source,probe){
  var passed=0,failures=[];
  function test(name,fn){try{fn();passed++;}catch(e){failures.push(name+': '+e.message);}}
  function equal(a,b){if(a!==b)throw Error('not equal');}
  function same(a,b){equal(JSON.stringify(a),JSON.stringify(b));}
  function run(s,url,body,status){var result,calls=0,logs=[];new Function('$request','$response','$done','console',s)({url:url},{body:body,statusCode:status},function(x){calls++;result=x;},{log:function(x){logs.push(x);}});equal(calls,1);return {body:result.body===undefined?body:result.body,logs:logs};}
  var base='https://app.bilibili.com',nav=base+'/x/resource/show/tab/v2',feed=base+'/x/v2/feed/index',story=feed+'/story',relate=feed+'/relate/story',mine=base+'/x/v2/account/mine',splash=base+'/x/v2/splash/list';
  var n={card_goto:'vertical_av',id:2,cover:'https://i0.hdslb.com/a.jpg',uri:'bilibili://story/2'},a={card_goto:'vertical_ad_av'},wrap=function(d){return JSON.stringify({code:0,data:d});};
  function data(url,d){return JSON.parse(run(source,url,wrap(d),200).body).data;}
  test('nav only mall',function(){same(data(nav,{bottom:[{name:'首页',pos:1},{name:'会员购',pos:2},{name:'未成年人守护',pos:3}]}),{bottom:[{name:'首页',pos:1},{name:'未成年人守护',pos:2}]});});
  test('nav empty guard',function(){var r=wrap({bottom:[{name:'会员购'}]});equal(run(source,nav,r).body,r);});
  test('nav exact label',function(){var r=wrap({bottom:[{name:'会员购订单'}]});equal(run(source,nav,r).body,r);});
  test('feed marked ad',function(){same(data(feed,{items:[n,a]}),{items:[n]});});
  test('story marked ad',function(){same(data(story,{items:[a,n]}),{items:[n]});});
  test('relate marked ad',function(){same(data(relate,{items:[n,a]}),{items:[n]});});
  test('alias',function(){same(data(story.replace('bilibili.com','biliapi.net'),{items:[n,a]}),{items:[n]});});
  test('all ad feed fail open',function(){var r=wrap({items:[a]});equal(run(source,feed,r).body,r);});
  test('unknown cards intact',function(){var r=wrap({items:[n,{ad_info:{is_ad_loc:true},title:'红果短剧讨论'}]});equal(run(source,story,r).body,r);});
  test('explicit nested creative promotion',function(){same(data(story,{items:[n,{ad_info:{ad_mark:'创作推广'}}]}),{items:[n]});});
  test('normal title not blacklist',function(){var r=wrap({items:[{title:'创作推广教程'},n]});equal(run(source,feed,r).body,r);});
  test('cover and uri intact',function(){same(data(feed,{items:[a,n],cursor:9,has_more:true}),{items:[n],cursor:9,has_more:true});});
  test('normal live kept',function(){var x={card_goto:'live',ad_info:{is_ad_loc:true}};same(data(feed,{items:[a,x]}),{items:[x]});});
  test('mixed banner',function(){same(data(feed,{items:[{banner_item:[{type:'ad'},{type:'normal'}]},n]}),{items:[{banner_item:[{type:'normal'}]},n]});});
  test('empty banner fail open',function(){var r=wrap({items:[{banner_item:[{type:'ad'}]},n]});equal(run(source,feed,r).body,r);});
  test('splash positive ads only',function(){same(data(splash,{list:[{is_ad:true},{id:1}],keep_ids:[1,2],pull_interval:900}),{list:[{id:1}],keep_ids:[1,2],pull_interval:900});});
  test('splash unknown untouched',function(){var r=wrap({list:[{id:1}],show:[{id:2}],keep_ids:[1,2]});equal(run(source,splash,r).body,r);});
  test('splash confirmed empty',function(){same(data(splash,{list:[{is_ad:true}]}),{list:[]});});
  test('profile preserve safety and account',function(){same(data(mine,{vip:{status:1},vip_section:{title:'促销'},sections_v2:[{items:[{title:'必火推广'},{title:'未成年人守护'},{title:'我的钱包'}]}],teenagers_mode:1}),{vip:{status:1},sections_v2:[{items:[{title:'未成年人守护'},{title:'我的钱包'}]}],teenagers_mode:1});});
  test('profile nested safety preserved',function(){var r=wrap({vip_section:{minor_protection:true},items:[{title:'必火推广',content_filter:{enabled:true}}]});equal(run(source,mine,r).body,r);});
  test('safety card never removed',function(){var x={is_ad:true,content_filter:{enabled:true}};same(data(feed,{items:[a,x,n]}),{items:[x,n]});});
  test('nested safety card never removed',function(){var x={is_ad:true,sub:{title:'青少年模式'}};same(data(feed,{items:[a,x,n]}),{items:[x,n]});});
  test('precise long numeric id',function(){var r='{"code":0,"data":{"items":[{"id":9223372036854775807,"card_goto":"av"},{"is_ad":true}]}}';var b=run(source,feed,r).body;if(!b.includes('9223372036854775807')||b.includes('"is_ad"'))throw Error('precision');});
  test('numeric marker collision',function(){same(data(feed,{items:[a,{title:'__NX_STAGE_NUM_0',id:1}]}),{items:[{title:'__NX_STAGE_NUM_0',id:1}]});});
  for(var bad of ['{broken','<html>','', '{"data":{"items":[{"is_ad":true}]}}','{"code":-101,"data":{"items":[{"is_ad":true}]}}'])test('invalid/error unchanged '+bad.slice(0,12),function(){equal(run(source,feed,bad).body,bad);});
  test('status failure',function(){var r=wrap({items:[a,n]});equal(run(source,feed,r,503).body,r);});
  test('oversize unchanged',function(){var r=wrap({items:[a,n],padding:'x'.repeat(2097152)});equal(run(source,feed,r).body,r);});
  for(var url of [base+'/x/v2/playurl',base+'/x/v2/account/myinfo','https://api.bilibili.com/x/player/wbi/playurl','https://grpc.biliapi.net/bilibili.app.playurl.v1.PlayURL/PlayView','https://i0.hdslb.com/a.jpg','https://x.bilivideo.com/a.m4s',feed+'/other','https://app.bilibili.com.evil.test/x/v2/feed/index'])test('outside scope '+url,function(){var r=wrap({items:[a,n]});equal(run(source,url,r).body,r);});
  test('idempotence',function(){var r=run(source,feed,wrap({items:[a,n]})).body;equal(run(source,feed,r).body,r);});
  test('probe unchanged and no sensitive values',function(){var r=wrap({items:[a,n],token:'PRIVATE_TOKEN',uid:123456});var x=run(probe,story+'?secret=PRIVATE_QUERY',r);equal(x.body,r);equal(x.logs.length,1);if(/PRIVATE|123456|bilibili:\/\/story|a\.jpg/.test(x.logs[0]))throw Error('privacy');});
  test('probe unmatched unchanged',function(){var r=wrap({items:[a,n]});var x=run(probe,base+'/x/v2/account/myinfo',r);equal(x.body,r);equal(x.logs.length,0);});
  return {passed:passed,failures:failures};
}
const fs=require('node:fs'),path=require('node:path');
const result=verify(fs.readFileSync(path.join(__dirname,'Bili-Stage.js'),'utf8'),fs.readFileSync(path.join(__dirname,'Bili-Probe.js'),'utf8'));
console.log(JSON.stringify(result,null,2));if(result.failures.length)process.exitCode=1;
