/* Pass-through probe: no response changes, no queries, values, headers or IDs logged. */
(function(){
  try {
    var m=/^https:\/\/(?:app\.bilibili\.com|app\.biliapi\.net)(?::443)?(\/x\/(?:resource\/show\/tab(?:\/v2)?|v2\/(?:feed\/index(?:\/story|\/relate\/story)?|splash\/(?:list|show|brand\/list|event\/list2)|account\/mine)))(?:\?[^#]*)?$/.exec(String($request.url||''));
    if(m){
      var b=$response.body, count=-1, explicit=-1, type=typeof b;
      if(typeof b==='string'&&b.length<=2097152){
        try{var j=JSON.parse(b);type='json';if(j&&j.data&&Array.isArray(j.data.items)){
          count=j.data.items.length;explicit=j.data.items.filter(function(x){return x&&typeof x==='object'&&(x.is_ad===true||x.is_ad===1||/^(?:ad|vertical_ad)(?:_|$)/.test(String(x.card_goto||''))||(x.ad_info&&(x.ad_info.is_ad===true||x.ad_info.is_ad===1)));}).length;
        }}catch(e){type='non-json';}
      }
      if(typeof console!=='undefined'&&typeof console.log==='function')console.log('[NX-PROBE] '+m[1]+' type='+type+' items='+count+' explicitAds='+explicit);
    }
  }catch(e){}
  return $done({});
})();
