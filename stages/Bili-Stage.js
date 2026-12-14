/* Staged Bili JSON filters 0.1 — unverified on iOS. No network calls or persistent data. */
(function(){
  'use strict';
  var out={};
  try {
    var u=String($request.url||''), raw=$response.body, status=$response.statusCode;
    var m=/^https:\/\/(?:app\.bilibili\.com|app\.biliapi\.net)(?::443)?(\/[^?#]+)(?:\?[^#]*)?$/.exec(u);
    if(!m||typeof raw!=='string'||!raw||raw.length>2097152||(status!==undefined&&(status<200||status>=300)))return $done(out);
    var path=m[1], nav=/^\/x\/resource\/show\/tab(?:\/v2)?$/.test(path), splash=/^\/x\/v2\/splash\/(?:list|show|brand\/list|event\/list2)$/.test(path),
      feed=path==='/x/v2/feed/index',story=path==='/x/v2/feed/index/story'||path==='/x/v2/feed/index/relate/story',profile=path==='/x/v2/account/mine';
    if(!(nav||splash||feed||story||profile))return $done(out);
    JSON.parse(raw); // Validate original JSON before token substitution.
    var lex=/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    var prefix='__NX_STAGE_NUM_', strings=[], nums=[];
    raw.replace(lex,function(t){if(t.charAt(0)==='"')strings.push(JSON.parse(t));return t;});
    while(strings.some(function(s){return s.indexOf(prefix)!==-1;}))prefix+='_';
    var root=JSON.parse(raw.replace(lex,function(t){if(t.charAt(0)==='"')return t;nums.push(t);return JSON.stringify(prefix+(nums.length-1));}));
    function obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x);}
    function num(x){return typeof x==='string'&&x.indexOf(prefix)===0?Number(nums[Number(x.slice(prefix.length))]):typeof x==='string'||typeof x==='number'?Number(x):NaN;}
    function flag(x){return x===true||num(x)===1;}
    function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
    if(!obj(root)||!own(root,'code')||num(root.code)!==0||!obj(root.data))return $done(out);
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
      if(!obj(x)||protectedTree(x,0))return false;
      var a=obj(x.ad_info)?x.ad_info:{};
      return flag(x.is_ad)||flag(a.is_ad)||num(a.creative_id)>0||num(x.creative_id)>0||
        [x.card_goto,x.goto,x.card_type].some(adType)||
        [x.badge,x.badge_style,x.cover_badge,x.rcmd_reason_style,x.goto_icon,a.badge,a.ad_mark,a.ad_desc,a.label].some(badge);
    }
    function filter(o,k,pred,allowEmpty){
      if(!Array.isArray(o[k])||!o[k].length)return;
      var kept=o[k].filter(function(x){return !pred(x);});
      if(kept.length===o[k].length||(!allowEmpty&&!kept.length))return;
      o[k]=kept;changed=true;
    }
    function remove(o,k){if(own(o,k)&&!protectedTree(o[k],0)){delete o[k];changed=true;}}
    if(nav){
      filter(d,'bottom',function(x){return obj(x)&&!protectedTree(x,0)&&(x.name==='会员购'||x.tab_id==='会员购Bottom');},false);
      if(changed)d.bottom.forEach(function(x,i){if(obj(x)&&own(x,'pos')&&typeof x.pos==='string'&&x.pos.indexOf(prefix)===0)x.pos=i+1;});
    }else if(splash){
      // Keep unknown startup resources and keep_ids. Only positive ad metadata qualifies.
      ['list','show'].forEach(function(k){filter(d,k,isAd,true);});
    }else if(feed||story){
      // Never empty a populated recommendation page. Unknown cards and playback fields survive.
      filter(d,'items',isAd,false);
      if(Array.isArray(d.items))d.items.forEach(function(x){
        if(!obj(x)||protectedTree(x,0))return;
        filter(x,'banner_item',function(y){return obj(y)&&!protectedTree(y,0)&&(y.type==='ad'||isAd(y));},false);
      });
    }else if(profile){
      var labels=['必火推广','个性装扮','游戏中心','漫画','看视频免流量','在用小程序','工房','能量加油站'];
      function unwanted(x){return obj(x)&&!protectedTree(x,0)&&labels.indexOf(typeof x.title==='string'?x.title.trim():typeof x.name==='string'?x.name.trim():'')!==-1;}
      function clean(o){
        if(!obj(o))return;
        ['vip_section','vip_section_v2','modular_vip_section'].forEach(function(k){if(obj(o[k])||Array.isArray(o[k]))remove(o,k);});
        ['sections','sections_v2'].forEach(function(k){if(Array.isArray(o[k]))o[k].forEach(function(s){if(obj(s))filter(s,'items',unwanted,false);});});
        filter(o,'items',unwanted,false);
      }
      clean(d);if(obj(d.layout))clean(d.layout);
    }
    if(changed){
      var body=JSON.stringify(root).replace(/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"/g,function(t){var s=JSON.parse(t);return s.indexOf(prefix)===0?nums[Number(s.slice(prefix.length))]:t;});
      JSON.parse(body);out={body:body};
    }
  }catch(e){}
  return $done(out);
})();
