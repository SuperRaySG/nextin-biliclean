function verifyConfig(configs,wx,experiment,stable){
  var count=0;
  function ck(v,msg){if(!v)throw Error(msg);count++;}
  var paths={UI:"/x/resource/show/tab/v2",Splash:"/x/v2/splash/list",Feed:"/x/v2/feed/index",Story:"/x/v2/feed/index/story",Profile:"/x/v2/account/mine",Relate:"/x/v2/feed/index/relate/story"};
  var outside=["https://app.bilibili.com/x/v2/playurl","https://app.bilibili.com/x/v2/account/myinfo","https://api.bilibili.com/x/player/wbi/playurl","https://grpc.biliapi.net/bilibili.app.playurl.v1.PlayURL/PlayView","https://i0.hdslb.com/bfs/archive/a.jpg","https://upos.example.bilivideo.com/v.m4s","https://app.bilibili.com.evil.test/x/v2/feed/index","https://app.bilibili.com/x/v2/feed/index/other","https://cm.bilibili.com/x/v1/feed/active"];
  function route(t){return new RegExp(t.match(/pattern=(.*?), requires-body=/)[1]);}
  for(var n of ["Probe","UI","Splash","Feed","Story","Profile"]){
    var t=configs[n],r=route(t);
    ck(t.includes(n==="Probe"?"/bee0473207bc8b19321e6cc3a8a12d48de97121b/stages/Bili-Probe.js":"/25dc93d495234d22a70bb1c8a918a738c3ad5107/stages/Bili-Stage.js"),n+" pin");
    for(var s of Object.keys(paths))for(var h of ["app.bilibili.com","app.biliapi.net"])ck(r.test("https://"+h+paths[s]+"?x=1")===(n==="Probe"||n===s),n+" "+s);
    for(var u of outside)ck(!r.test(u),n+" excluded");
  }
  var er=route(experiment);
  for(var s of Object.keys(paths))ck(er.test("https://app.bilibili.com"+paths[s])===(s==="Relate"),"experimental "+s);
  for(var u of outside)ck(!er.test(u),"experimental excluded");
  var lines=wx.split("\n");
  for(var [name,prefix] of [["WeChat-Ads","^https://mp"],["WeChat-Ads","WeChatArticleExt ="],["WeChat-CSS","WeChatArticleLayout ="],["WeChat-Mini","^https://(?:wxsmw"]]){
    var line=lines.find(function(l){return l.startsWith(prefix);});ck(!!line&&configs[name].split("\n").includes(line),name+" unchanged");
  }
  ck(stable.startsWith("#!name=Personal Nextin Clean 1.8 Safe Mode"),"stable version");
  ck(!stable.includes("BiliClean =")&&!/hostname = .*bilibili|hostname = .*biliapi/.test(stable),"stable Bili isolation");
  return {passed:count,failures:[]};
}
const fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const configs={};for(const n of ['Probe','UI','Splash','Feed','Story','Profile'])configs[n]=read('Bili-'+n+'.sgmodule');for(const n of ['Ads','CSS','Mini'])configs['WeChat-'+n]=read('WeChat-'+n+'.sgmodule');
// Pass path to a checked-out experimental module as argument, or use the immutable fixture below.
const experiment=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):"#!name=Nextin Bili-Relate 0.1 DEV\n#!desc=Experimental related Story route; disabled from dev and stable; not validated on iOS; use one module only\n\n[Script]\nBili-Relate = type=http-response, pattern=^https://(?:app\\.bilibili\\.com|app\\.biliapi\\.net)(?::443)?/x/v2/feed/index/relate/story(?:\\?|$), requires-body=true, binary-body-mode=false, max-size=2097152, timeout=5, script-path=https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/25dc93d495234d22a70bb1c8a918a738c3ad5107/stages/Bili-Stage.js\n\n[MITM]\nhostname = app.bilibili.com, app.biliapi.net\n";
console.log(JSON.stringify(verifyConfig(configs,read('../WeChat-Clean.sgmodule'),experiment,read('../Personal-Nextin-Clean.sgmodule')),null,2));
