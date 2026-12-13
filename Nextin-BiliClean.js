/* Nextin BiliClean 1.1 - original ad-only JSON response handler.
 * No external libraries, outbound requests, persistence or account changes.
 * References: historical Cuttlefish endpoint map; UserC23 iOS 9.16.x analysis.
 */
(function () {
  'use strict';
  var output = {};
  function log(message) {
    try { if (typeof console !== 'undefined' && typeof console.log === 'function') console.log('[BiliClean 1.1] ' + message); } catch (_) {}
  }
  try {
    var raw = $response.body;
    var url = String($request.url || '');
    var m = /^https:\/\/([^\/?#:]+)(?::443)?(\/[^?#]*)(?:\?[^#]*)?$/.exec(url);
    if (!m || typeof raw !== 'string' || !raw || raw.length > 3145728) return $done(output);
    var host = m[1], path = m[2];
    var app = host === 'app.bilibili.com';
    var live = host === 'api.live.bilibili.com';
    var feed = app && /^\/x\/v2\/feed\/index(?:\/story)?$/.test(path);
    var splash = app && /^\/x\/v2\/splash\/(?:list|show|brand\/list|event\/list2)$/.test(path);
    var cart = app && path === '/x/v2/feed/index/story/cart';
    var liveFeed = live && path === '/xlive/app-interface/v2/index/feed';
    var liveRoom = live && path === '/xlive/app-room/v1/index/getInfoByRoom';
    if (!(feed || splash || cart || liveFeed || liveRoom)) return $done(output);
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
    function adCard(x) {
      if (!obj(x)) return false;
      var a = obj(x.ad_info) ? x.ad_info : {};
      return flag(x.is_ad) || flag(a.is_ad) || numeric(a.creative_id) > 0 ||
        adType(x.card_goto) || adType(x.goto) || adType(x.card_type) ||
        numeric(x.creative_id) > 0 || (obj(a.creative_content) && Object.keys(a.creative_content).length > 0) ||
        [x.rcmd_reason, x.rcmd_reason_style, x.top_rcmd_reason, x.cover_badge, x.cover_badge_style, x.badge, x.badge_style].some(badge);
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
    if (feed) {
      var before = Array.isArray(d.items) ? d.items.length : -1;
      filter(d, 'items', adCard);
      log(path + ' items=' + before + ' removed=' + (before < 0 ? 0 : before - d.items.length));
    } else if (splash) {
      ['list', 'show', 'keep_ids'].forEach(function (k) { empty(d, k); });
    } else if (cart) {
      if (obj(d.anchor) && adCard(d.anchor)) remove(d, 'anchor');
    } else if (liveFeed) {
      filter(d, 'card_list', function (x) {
        return adCard(x) || (obj(x) && x.card_type === 'banner_v2' && Array.isArray(x.list) && x.list.length > 0 && x.list.every(function (b) { return obj(b) && numeric(b.ad_order_id) > 0; }));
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
