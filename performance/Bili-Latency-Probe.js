/* Pass-through latency probe. Logs only fixed route, body availability/length and script-local time. */
(function(){
  var start=Date.now();
  try{
    if(/^https:\/\/app\.bilibili\.com(?::443)?\/x\/v2\/feed\/index(?:\?[^#]*)?$/.test(String($request.url||''))){
      var b=$response.body, chars=typeof b==='string'?b.length:-1;
      if(typeof console!=='undefined'&&typeof console.log==='function')console.log('[NX-LATENCY] route=/x/v2/feed/index bodyChars='+chars+' scriptMs='+Math.max(0,Date.now()-start));
    }
  }catch(e){}
  return $done({});
})();
