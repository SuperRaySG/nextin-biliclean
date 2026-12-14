/* Staged Bili JSON filters 0.2 PERFORMANCE — unverified on iOS. No network calls or persistent data. */
(function(){
  'use strict';
  var out={}, started=Date.now(), budget=50;
  function overBudget(){return Date.now()-started>budget;}
  try {
    var u=String($request.url||''), raw=$response.body, status=$response.statusCode;
    var m=/^https:\/\/(?:app\.bilibili\.com|app\.biliapi\.net)(?::443)?(\/[^?#]+)(?:\?[^#]*)?$/.exec(u);
    if(!m||typeof raw!=='string'||!raw||raw.length>2097152||(status!==undefined&&(status<200||status>=300)))return $done(out);
    var path=m[1], nav=/^\/x\/resource\/show\/tab(?:\/v2)?$/.test(path), splash=/^\/x\/v2\/splash\/(?:list|show|brand\/list|event\/list2)$/.test(path),
      feed=path==='/x/v2/feed/index',story=path==='/x/v2/feed/index/story'||path==='/x/v2/feed/index/relate/story',profile=path==='/x/v2/account/mine';
    if(!(nav||splash||feed||story||profile))return $done(out);
    // Fast path: ordinary JSON once; only inspect number literals if a change is necessary.
    function clean(root,prefix,nums){
    function obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x);}
    function num(x){return typeof x==='string'&&prefix!==null&&x.indexOf(prefix)===0?Number(nums[Number(x.slice(prefix.length))]):typeof x==='string'||typeof x==='number'?Number(x):NaN;}
    function flag(x){return x===true||num(x)===1;}
    function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
    if(!obj(root)||!own(root,'code')||num(root.code)!==0||!obj(root.data))return false;
    var d=root.data, changed=false;
    var safeLabel=/^(?:青少年模式|未成年人守护|未成年人保护|家长控制|安全中心|内容分级|青少年保护|账号安全|隐私设置|设置|联系客服|我的钱包)$/;
    function protectedNode(x){
      if(!obj(x))return false;
      return [x.title,x.name,x.text].some(function(t){return typeof t==='string'&&safeLabel.test(t.trim());})||
        ['teenagers_mode','teenager_mode','content_filter','parental_control','age_restriction','safety_notice','minor_protection'].some(function(k){return own(x,k);});
    }
    function protectedTree(x,depth){
      if(depth>12)return true;
      if(protectedNode(x))return true;
      if(Array.isArray(x))return x.some(function(y){return protectedTree(y,depth+1);});
      if(obj(x))return Object.keys(x).some(function(k){return protectedTree(x[k],depth+1);});
      return false;
    }
    function badge(x){
      if(Array.isArray(x))return x.some(badge);
      if(obj(x))return [x.text,x.name,x.content].some(badge);
      return typeof x==='string'&&/^(?:广告|创作推广|商业推广|赞助推广|推广|Ad|Sponsored)$/i.test(x.trim());
    }
    function adType(x){return typeof x==='string'&&/^(?:ad|vertical_ad)(?:_|$)/i.test(x);}
    function isAd(x){
      if(!obj(x))return false;
      var a=obj(x.ad_info)?x.ad_info:{};
      var hit=flag(x.is_ad)||flag(a.is_ad)||num(a.creative_id)>0||num(x.creative_id)>0||
        [x.card_goto,x.goto,x.card_type].some(adType)||
        [x.badge,x.badge_style,x.cover_badge,x.rcmd_reason_style,x.goto_icon,a.badge,a.ad_mark,a.ad_desc,a.label].some(badge);
      return hit&&!protectedTree(x,0);
    }
    function filter(o,k,pred,allowEmpty){
      if(!Array.isArray(o[k])||!o[k].length)return;
      var kept=o[k].filter(function(x){return !pred(x);});
      if(kept.length===o[k].length||(!allowEmpty&&!kept.length))return;
      o[k]=kept;changed=true;
    }
    function remove(o,k){if(own(o,k)&&!protectedTree(o[k],0)){delete o[k];changed=true;}}
    if(nav){
      filter(d,'bottom',function(x){return obj(x)&&(x.name==='会员购'||x.tab_id==='会员购Bottom')&&!protectedTree(x,0);},false);
      if(changed)d.bottom.forEach(function(x,i){if(obj(x)&&own(x,'pos')&&(typeof x.pos==='number'||(typeof x.pos==='string'&&prefix!==null&&x.pos.indexOf(prefix)===0)))x.pos=i+1;});
    }else if(splash){
      // Keep unknown startup resources and keep_ids. Only positive ad metadata qualifies.
      ['list','show'].forEach(function(k){filter(d,k,isAd,true);});
    }else if(feed||story){
      // Never empty a populated recommendation page. Unknown cards and playback fields survive.
      filter(d,'items',isAd,false);
      if(Array.isArray(d.items))d.items.forEach(function(x){
        if(!obj(x)||!Array.isArray(x.banner_item)||!x.banner_item.length||protectedTree(x,0))return;
        filter(x,'banner_item',function(y){return obj(y)&&(y.type==='ad'?!protectedTree(y,0):isAd(y));},false);
      });
    }else if(profile){
      var labels=['必火推广','个性装扮','游戏中心','漫画','看视频免流量','在用小程序','工房','能量加油站'];
      function unwanted(x){return obj(x)&&labels.indexOf(typeof x.title==='string'?x.title.trim():typeof x.name==='string'?x.name.trim():'')!==-1&&!protectedTree(x,0);}
      function clean(o){
        if(!obj(o))return;
        ['vip_section','vip_section_v2','modular_vip_section'].forEach(function(k){if(obj(o[k])||Array.isArray(o[k]))remove(o,k);});
        ['sections','sections_v2'].forEach(function(k){if(Array.isArray(o[k]))o[k].forEach(function(s){if(obj(s))filter(s,'items',unwanted,false);});});
        filter(o,'items',unwanted,false);
      }
      clean(d);if(obj(d.layout))clean(d.layout);
    }

      return changed;
    }
    var root=JSON.parse(raw);
    if(overBudget()||!clean(root,null,[])||overBudget())return $done(out);
    // Preserve every numeric literal exactly, including 64-bit IDs, -0 and exponent spelling.
    var lex=/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    var t, needsLossless=false;
    function noncanonical(s){return String(Number(s))!==s;}
    while((t=lex.exec(raw))!==null){
      if(t[0].charAt(0)!=='"'&&noncanonical(t[0])){needsLossless=true;break;}
    }
    if(overBudget())return $done(out);
    if(needsLossless){
      var prefix='__NX_STAGE_NUM_', collisions=[], nums=[];
      lex.lastIndex=0;
      while((t=lex.exec(raw))!==null){
        var s=t[0];
        if(s.charAt(0)==='"'&&(s.indexOf(prefix)!==-1||s.indexOf('\\')!==-1)){
          var decoded=JSON.parse(s);
          if(decoded.indexOf(prefix)!==-1)collisions.push(decoded);
        }
      }
      while(collisions.some(function(s){return s.indexOf(prefix)!==-1;}))prefix+='_';
      if(overBudget())return $done(out);
      root=JSON.parse(raw.replace(lex,function(s){
        if(s.charAt(0)==='"'||!noncanonical(s))return s;
        nums.push(s);return JSON.stringify(prefix+(nums.length-1));
      }));
      if(overBudget()||!clean(root,prefix,nums)||overBudget())return $done(out);
      var body=JSON.stringify(root).replace(/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"/g,function(s){
        // Markers are plain ASCII; ordinary strings need no extra JSON.parse.
        if(s.indexOf('"'+prefix)!==0)return s;
        return nums[Number(s.slice(prefix.length+1,-1))];
      });
      if(!overBudget()){JSON.parse(body);if(!overBudget())out={body:body};}
    }else{
      var body=JSON.stringify(root);
      if(!overBudget())out={body:body};
    }
  }catch(e){}
  return $done(out);
})();
