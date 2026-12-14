function extraVerify(code){
  let passed=0,failures=[];
  function test(n,f){try{f();passed++}catch(e){failures.push(n+': '+e.message)}}
  function ok(v){if(!v)throw Error('assertion failed')}
  const url='https://app.bilibili.com/x/v2/feed/index';
  function run(body,clock){let r,c=0;new Function('$request','$response','$done','Date',code)({url},{body,statusCode:200},x=>{r=x;c++},clock||Date);ok(c===1);return r.body===undefined?body:r.body;}
  const prefix='{"code":0,"data":{"items":[{"card_goto":"av","id":';
  const suffix='},{"is_ad":true}]}}';
  for(const n of ['9223372036854775807','1.234567890123456789','-0','1e-7','1.0','1E+30','1e400','-1e400']){
    test('literal '+n,()=>{const raw=prefix+n+suffix;const out=run(raw);ok(out===prefix+n+'}]}}');});
  }
  test('lossless marker escaped collision',()=>{const raw='{"code":0,"data":{"items":[{"title":"\\u005f_NX_STAGE_NUM_0","id":9223372036854775807},{"is_ad":true}]}}';const out=run(raw);ok(out.includes('9223372036854775807'));ok(JSON.parse(out).data.items[0].title==='__NX_STAGE_NUM_0');ok(JSON.parse(out).data.items.length===1);});
  test('budget expires before filtering',()=>{let n=0;const raw=prefix+'123'+suffix;ok(run(raw,{now:()=>n++===0?0:51})===raw);});
  test('budget expires during precision fallback',()=>{let n=0;const raw=prefix+'9223372036854775807'+suffix;ok(run(raw,{now:()=>n++<3?0:51})===raw);});
  test('no ads exact whitespace',()=>{const raw=' { "code": 0, "data": {"items":[{"id":9223372036854775807}]} } ';ok(run(raw)===raw);});
  test('unknown nested card kept',()=>{const raw='{"code":0,"data":{"items":[{"id":1,"nested":{"content_filter":{"enabled":true}},"is_ad":true},{"is_ad":true}]}}';const out=run(raw);ok(JSON.parse(out).data.items.length===1);ok(JSON.parse(out).data.items[0].nested.content_filter.enabled);});
  return {passed,failures};
}
function benchmark(old,fast){
  const now=typeof performance!=='undefined'&&typeof performance.now==='function'?()=>performance.now():()=>Date.now();
  const url='https://app.bilibili.com/x/v2/feed/index';
  function compile(s){return new Function('$request','$response','$done',s);}
  const fn=[compile(old),compile(fast)];
  function run(f,raw){let r,c=0;f({url},{body:raw,statusCode:200},x=>{r=x;c++});if(c!==1)throw Error('completion count');return r.body===undefined?raw:r.body;}
  function fixture(kb,ads,lossless){
    let cards=[];let count=Math.ceil(kb*1024/1100);
    for(let i=0;i<count;i++){
      let x={card_goto:ads&&i%10===0?'ad_av':'av',id:i+1,uri:'bilibili://video/'+(i+1),cover:'https://i0.hdslb.com/bfs/archive/'+i+'.jpg',title:'Ordinary synthetic card '+i,ad_info:{is_ad_loc:true},args:{up_id:i+100,rank:4},metadata:{a:[1,2,3,4,5],desc:'x'.repeat(790),tags:['a','b','c']}};
      cards.push(x);
    }
    let raw=JSON.stringify({code:0,data:{items:cards,cursor:123,has_more:true}});
    if(lossless)raw=raw.replace('"id":2,','"id":9223372036854775807,');
    return raw;
  }
  function quantile(x,p){return x.slice().sort((a,b)=>a-b)[Math.ceil(x.length*p)-1];}
  const rows=[];
  for(const [kb,ads,lossless] of [[60,false,false],[250,false,false],[600,false,true],[60,true,false],[250,true,false],[600,true,true]]){
    const raw=fixture(kb,ads,lossless), expected=run(fn[0],raw);
    if(ads&&expected===raw)throw Error('baseline failed fixture');
    let times=[[],[]], mismatch=[0,0];
    for(let n=0;n<5;n++)for(let i=0;i<2;i++)run(fn[i],raw);
    for(let n=0;n<30;n++){
      for(const i of (n%2?[1,0]:[0,1])){
        const start=now(),result=run(fn[i],raw);times[i].push(now()-start);
        if(result!==expected)mismatch[i]++;
      }
    }
    rows.push({sizeChars:raw.length,ads,lossless,samples:30,oldMedianMs:quantile(times[0],.5),oldP95Ms:quantile(times[0],.95),fastMedianMs:quantile(times[1],.5),fastP95Ms:quantile(times[1],.95),oldMismatches:mismatch[0],fastMismatches:mismatch[1]});
  }
  return {clock:typeof performance!=='undefined'?'performance.now when available':'Date.now (ms resolution)',rows};
}
const fs=require('node:fs'),path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const old=read('../stages/Bili-Stage.js'),code=read('Bili-Fast.js');const result=extraVerify(code);console.log(JSON.stringify({extra:result,performance:benchmark(old,code)},null,2));if(result.failures.length)process.exitCode=1;
