/* WeChat article layout 1.4: targeted ad containers; comment selectors are experimental. */
(function () {
  var out = {};
  try {
    var u = $request.url, b = $response.body, status = $response.statusCode;
    if (typeof u !== 'string' || !/^https:\/\/mp\.weixin\.qq\.com(?::443)?\/s(?:\/[A-Za-z0-9_-]+)?(?:\?[^#]*)?$/i.test(u) ||
        typeof b !== 'string' || b.length > 8388608 ||
        (status !== undefined && (typeof status !== 'number' || status < 200 || status >= 300))) return $done(out);
    var headers = $response.headers || {}, type = '';
    Object.keys(headers).forEach(function (k) { if (k.toLowerCase() === 'content-type') type = String(headers[k]); });
    if (type && !/^text\/html(?:\s*;|\s*$)/i.test(type)) return $done(out);
    if (!/<html(?:\s[^<>]*)?>/i.test(b) || !/<(?:div|section)\b[^<>]*\sid\s*=\s*["']js_content["']/i.test(b)) return $done(out);
    var style = '<style id="nextin-wx-layout-14">#js_bottom_ad_area,#gdt_area,.js_ad_link[data-aid][data-pt],#js_content #js_ad_area,#js_content mp-common-ad,#js_comment_ad_area,#js_cmt_ad_area{display:none!important}</style>';
    if (b.indexOf('id="nextin-wx-layout-14"') !== -1) return $done(out);
    var head = /<head(?:\s[^<>]*)?>/i.exec(b), end = /<\/head\s*>/i.exec(b);
    if (!head || !end || end.index < head.index + head[0].length) return $done(out);
    var pos = head.index + head[0].length;
    out = {body:b.slice(0,pos)+style+b.slice(pos)};
  } catch (_) {}
  return $done(out);
})();
