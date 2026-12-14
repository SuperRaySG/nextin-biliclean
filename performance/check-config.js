function verify(configs,stable){
  const paths={UI:"/x/resource/show/tab/v2",Splash:"/x/v2/splash/list",Feed:"/x/v2/feed/index",Story:"/x/v2/feed/index/story",Profile:"/x/v2/account/mine"};
  let count=0;
  function ck(v,msg){if(!v)throw Error(msg);count++;}
  for(const [n,t] of Object.entries(configs)){
    const probe=n.startsWith("Bili-Latency"), target=probe?"Feed":n.slice("Bili-Fast-".length),rx=new RegExp(t.match(/pattern=(.*?), requires-body=/)[1]);
    for(const [key,path] of Object.entries(paths)){
      ck(rx.test("https://app.bilibili.com"+path+"?x=1")===(target===key),n+" target "+key);
      ck(!rx.test("https://app.biliapi.net"+path),n+" alias");
    }
    for(const u of ["https://grpc.biliapi.net/bilibili.app.playurl.v1.PlayURL/PlayView","https://api.bilibili.com/x/player/wbi/playurl","https://i0.hdslb.com/a.jpg","https://x.bilivideo.com/v.m4s","https://app.bilibili.com/x/v2/playurl","https://app.bilibili.com/x/v2/feed/index/relate/story","https://app.bilibili.com/x/v2/account/myinfo","https://app.bilibili.com.evil.test/x/v2/feed/index","https://app.bilibili.com/x/v2/feed/index/story/cart","https://cm.bilibili.com/x/v1/feed/active"])ck(!rx.test(u),n+" exclude "+u);
    ck(t.match(/^hostname = (.*)$/m)[1]==="app.bilibili.com",n+" exact MITM");
    ck(t.includes("timeout=2"),n+" timeout");
    ck(t.includes("requires-body="+(n!=="Bili-Latency-Header")),n+" body");
    ck(t.includes(probe?"/f26f22a52914163b66d03560670433c8b11646de/performance/Bili-Latency-Probe.js":"/fb57c21c6370d6edbec1c469ef482016b95a80e1/performance/Bili-Fast.js"),n+" script pin");
  }
  ck(stable.startsWith("#!name=Personal Nextin Clean 1.8 Safe Mode"),"stable version");
  ck(!stable.includes("BiliClean =")&&!/hostname = .*bilibili|hostname = .*biliapi/.test(stable),"stable Bili isolation");
  return {passed:count,failures:[]};
}
const fs=require('node:fs'),path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');const configs={};for(const n of ["Bili-Fast-UI","Bili-Fast-Splash","Bili-Fast-Feed","Bili-Fast-Story","Bili-Fast-Profile","Bili-Latency-Header","Bili-Latency-Body"])configs[n]=read(n+'.sgmodule');console.log(JSON.stringify(verify(configs,read('../Personal-Nextin-Clean.sgmodule')),null,2));
