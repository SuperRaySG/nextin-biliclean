/* Nextin BiliClean 2.2 - original ad-only JSON response handler.
 * No external libraries, outbound requests, persistence or account changes.
 * References: historical Cuttlefish endpoint map; UserC23 iOS 9.16.x analysis.
 */
(function () {
  'use strict';
  var output = {};
  function log(message) {
    try { if (typeof console !== 'undefined' && typeof console.log === 'function') console.log('[BiliClean 2.2] ' + message); } catch (_) {}
  }
  try {
    var raw = $response.body;
    var url = String($request.url || '');
    var m = /^https:\/\/([^\/?#:]+)(?::443)?(\/[^?#]*)(?:\?[^#]*)?$/.exec(url);
    if (!m || typeof raw !== 'string' || !raw || raw.length > 3145728) return $done(output);
    var host = m[1], path = m[2];
    var app = host === 'app.bilibili.com' || host === 'app.biliapi.net';
    var live = host === 'api.live.bilibili.com';
    var feed = app && /^\/x\/v2\/feed\/index(?:\/(?:relate\/)?story)?$/.test(path);
    var story = feed && /\/story$/.test(path);
    var mine = app && path === '/x/v2/account/mine';
    var splash = app && /^\/x\/v2\/splash\/(?:list|show|brand\/list|event\/list2)$/.test(path);
    var nav = app && /^\/x\/resource\/show\/tab(?:\/v2)?$/.test(path);
    var cart = app && path === '/x/v2/feed/index/story/cart';
    var liveFeed = live && path === '/xlive/app-interface/v2/index/feed';
    var liveRoom = live && path === '/xlive/app-room/v1/index/getInfoByRoom';
    if (!(feed || splash || nav || cart || liveFeed || liveRoom || mine)) return $done(output);
    log(path + " received; length=" + raw.length);

    // Preserve exact numeric tokens (including 64-bit IDs), not rounded JS numbers.
    var token = /"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    var prefix = '__NX_BILI_NUM_';
    var strings = [];
    raw.replace(token, function (t) { if (t.charAt(0) === '"') strings.push(JSON.parse(t)); return t; });
    while (strings.some(function (s) { return s.indexOf(prefix) !== -1; })) prefix += '_';
    var numbers = [];
    var encoded = raw.replace(token, function (t) {
      if (t.charAt(0) === '"') return t;
      var n = numbers.length; numbers.push(t); return JSON.stringify(prefix + n);
    });
    var root = JSON.parse(encoded);
    function obj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
    function numeric(x) {
      if (typeof x === 'string' && x.indexOf(prefix) === 0) return Number(numbers[Number(x.slice(prefix.length))]);
      return typeof x === 'string' || typeof x === 'number' ? Number(x) : NaN;
    }
    function flag(x) { return x === true || numeric(x) === 1; }
    function adType(x) { return typeof x === 'string' && /^(?:ad(?:_|$)|vertical_ad(?:_|$))|_ad(?:_|$)/i.test(x); }
    function badge(x) {
      if (Array.isArray(x)) return x.some(badge);
      if (obj(x)) return [x.text, x.content, x.name].some(badge);
      return typeof x === 'string' && /^(?:广告|创作推广|商业推广|赞助推广|推广|Ad|Sponsored)$/i.test(x.trim());
    }
    function mallLink(x) {
      return typeof x === 'string' && /^(?:bilibili:\/\/mall(?:[\/?]|$)|https?:\/\/mall\.bilibili\.com(?:[\/?]|$))/i.test(x);
    }
    function mallType(x) { return typeof x === 'string' && /^mall(?:_|$)/i.test(x); }
    function mallBadge(x) {
      if (Array.isArray(x)) return x.some(mallBadge);
      if (obj(x)) return [x.text, x.content, x.name].some(mallBadge);
      return typeof x === 'string' && x.trim() === '会员购';
    }
    function mallCard(x) {
      if (!obj(x)) return false;
      return [x.goto,x.card_goto,x.card_type].some(mallType) ||
        [x.uri,x.url,x.jump_url,x.schema].some(mallLink) ||
        [x.badge,x.badge_style,x.cover_badge,x.rcmd_reason_style].some(mallBadge);
    }
    function mallNav(x) {
      return obj(x) && (x.name === '会员购' || x.tab_id === '会员购Bottom' || mallLink(x.uri));
    }
    function adCard(x) {
      if (!obj(x)) return false;
      var a = obj(x.ad_info) ? x.ad_info : {};
      return flag(x.is_ad) || flag(a.is_ad) || numeric(a.creative_id) > 0 ||
        adType(x.card_goto) || adType(x.goto) || adType(x.card_type) ||
        numeric(x.creative_id) > 0 || (obj(a.creative_content) && Object.keys(a.creative_content).length > 0) ||
        [x.rcmd_reason, x.rcmd_reason_style, x.top_rcmd_reason, x.cover_badge, x.cover_badge_style, x.badge, x.badge_style, x.goto_icon].some(badge);
    }
    // A banner can mix ordinary editorial entries with commercial entries.
    function bannerAd(x) {
      return obj(x) && (x.type === 'ad' || adCard(x) || mallCard(x));
    }
    if (!obj(root) || (root.code !== undefined && numeric(root.code) !== 0) || !obj(root.data)) return $done(output);
    var d = root.data, changed = false;
    function filter(o, k, pred) {
      if (!Array.isArray(o[k])) return;
      var kept = o[k].filter(function (x) { return !pred(x); });
      if (kept.length !== o[k].length) { o[k] = kept; changed = true; }
    }
    function empty(o, k) { if (Array.isArray(o[k]) && o[k].length) { o[k] = []; changed = true; } }
    function remove(o, k) { if (Object.prototype.hasOwnProperty.call(o, k)) { delete o[k]; changed = true; } }
    // Exact labels from the iOS 9.23 screenshot; never use a broad whitelist.
    var hiddenServices = ['在用小程序','看视频免流量','个性装扮','游戏中心','漫画','必火推广','工房','能量加油站'];
    var vipKeys = ['vip_section','vip_section_v2','modular_vip_section'];
    function mineService(x) {
      if (!obj(x)) return false;
      var label = typeof x.title === 'string' ? x.title.trim() : typeof x.name === 'string' ? x.name.trim() : '';
      // Preserve safety and essential service entries even if advertising metadata exists.
      return hiddenServices.indexOf(label) !== -1;
    }
    function cleanMine(o) {
      if (!obj(o)) return;
      vipKeys.forEach(function(k){if (obj(o[k]) || Array.isArray(o[k])) remove(o,k);});
      ['sections_v2','sections'].forEach(function(k){
        if (!Array.isArray(o[k])) return;
        o[k].forEach(function(section){
          if (!obj(section)) return;
          vipKeys.forEach(function(key){if (obj(section[key]) || Array.isArray(section[key])) remove(section,key);});
          filter(section,'items',mineService);
        });
      });
      filter(o,'items',mineService);
    }
    if (mine) {
      cleanMine(d);
      // Explicitly named layout container only; leave unknown fields and account state intact.
      if (obj(d.layout)) cleanMine(d.layout);
      log('mine layout changed=' + changed);
    } else if (nav) {
      if (Array.isArray(d.bottom)) {
        var count = d.bottom.length;
        filter(d, 'bottom', mallNav);
        if (count !== d.bottom.length) d.bottom.forEach(function (x,i) {
          if (obj(x) && typeof x.pos === 'string' && x.pos.indexOf(prefix) === 0) x.pos = i+1;
        });
        log('navigation removed=' + (count-d.bottom.length));
      }
    } else if (feed) {
      var before = Array.isArray(d.items) ? d.items.length : -1;
      var bannerRemoved = 0, cartRemoved = 0;
      filter(d, 'items', function (x) {
        if (adCard(x) || mallCard(x)) return true;
        // Inspect known structured ad metadata, not arbitrary video titles or creator names.
        if (obj(x) && story && obj(x.ad_info) &&
            [x.ad_info.badge,x.ad_info.ad_mark,x.ad_info.ad_desc,x.ad_info.label].some(badge)) return true;
        if (!obj(x)) return false;
        if (Array.isArray(x.banner_item) && x.banner_item.length) {
          var old = x.banner_item.length;
          filter(x, 'banner_item', bannerAd);
          bannerRemoved += old - x.banner_item.length;
          // Only remove an empty wrapper when all originally present entries were ads.
          if (old > 0 && x.banner_item.length === 0 &&
              (x.card_goto === 'banner' || (typeof x.card_type === 'string' && /^banner(?:_|$)/.test(x.card_type)))) return true;
        }
        if (story && Object.prototype.hasOwnProperty.call(x, 'story_cart_icon')) {
          remove(x, 'story_cart_icon'); cartRemoved++;
        }
        return false;
      });
      log('promotion banners removed=' + bannerRemoved + ' story shopping icons removed=' + cartRemoved);
      log(path + ' items=' + before + ' removed=' + (before < 0 ? 0 : before - d.items.length));
    } else if (splash) {
      ['list', 'show', 'keep_ids'].forEach(function (k) { empty(d, k); });
    } else if (cart) {
      if (obj(d.anchor) && (adCard(d.anchor) || mallCard(d.anchor) || (obj(d.anchor.ad_info) && Object.keys(d.anchor.ad_info).length > 0))) remove(d, 'anchor');
    } else if (liveFeed) {
      filter(d, 'card_list', function (x) {
        return adCard(x) || (obj(x) && obj(x.card_data) && obj(x.card_data.small_card_v1) && flag(x.card_data.small_card_v1.is_ad)) || (obj(x) && x.card_type === 'banner_v2' && Array.isArray(x.list) && x.list.length > 0 && x.list.every(function (b) { return obj(b) && numeric(b.ad_order_id) > 0; }));
      });
    } else if (liveRoom) {
      if (obj(d.ad_livegame_info) && flag(d.ad_livegame_info.is_ad)) remove(d, 'ad_livegame_info');
    }
    if (changed) {
      var result = JSON.stringify(root).replace(/"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"/g, function (t) {
        var s = JSON.parse(t);
        return s.indexOf(prefix) === 0 ? numbers[Number(s.slice(prefix.length))] : t;
      });
      output = {body: result};
    }
  } catch (_) { log("response parse or processing failed; unchanged"); output = {}; }
  return $done(output);
})();
