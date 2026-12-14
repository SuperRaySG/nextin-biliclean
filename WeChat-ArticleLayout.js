/* WeChat article layout 1.5 candidate: collapse identified ad slots and narrowly matched outer wrappers. */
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
    if (!/<html(?:\s[^<>]*)?>/i.test(b) || !/<(?:div|section|article)\b[^<>]*\sid\s*=\s*(?:"js_content"|'js_content'|js_content(?=[\s>]))/i.test(b)) return $done(out);
    var style = "<style id=\"nextin-wx-layout-15\">#js_bottom_ad_area,#gdt_area,.js_ad_link[data-aid][data-pt],#js_content #js_ad_area,mp-common-ad,#js_comment_ad_area,#js_cmt_ad_area,#js_content .js_ad_area,.js_comment_ad_area,.js_cmt_ad_area{display:none!important;height:0!important;min-height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;visibility:hidden!important}:is(div,section,aside):is(.rich_media_extra,.ad-container,.ad_container,.ad-wrapper,.ad_wrapper,.ad-placeholder,.ad_placeholder):has(>:is(#js_bottom_ad_area,#gdt_area,.js_ad_link[data-aid][data-pt],#js_ad_area,mp-common-ad,#js_comment_ad_area,#js_cmt_ad_area,.js_ad_area,.js_comment_ad_area,.js_cmt_ad_area,img[src^=\"https://wxsmw.wxs.qq.com/\"],img[data-src^=\"https://wxsmw.wxs.qq.com/\"],img[src^=\"https://wximg.wxs.qq.com/\"],img[data-src^=\"https://wximg.wxs.qq.com/\"],img[src^=\"https://wxsnsdy.wxs.qq.com/\"],img[data-src^=\"https://wxsnsdy.wxs.qq.com/\"],img[src^=\"https://wxsnsdythumb.wxs.qq.com/\"],img[data-src^=\"https://wxsnsdythumb.wxs.qq.com/\"],img[src^=\"https://wxsmsdy.video.qq.com/\"],img[data-src^=\"https://wxsmsdy.video.qq.com/\"])):not(:has(>:not(:is(#js_bottom_ad_area,#gdt_area,.js_ad_link[data-aid][data-pt],#js_ad_area,mp-common-ad,#js_comment_ad_area,#js_cmt_ad_area,.js_ad_area,.js_comment_ad_area,.js_cmt_ad_area,img[src^=\"https://wxsmw.wxs.qq.com/\"],img[data-src^=\"https://wxsmw.wxs.qq.com/\"],img[src^=\"https://wximg.wxs.qq.com/\"],img[data-src^=\"https://wximg.wxs.qq.com/\"],img[src^=\"https://wxsnsdy.wxs.qq.com/\"],img[data-src^=\"https://wxsnsdy.wxs.qq.com/\"],img[src^=\"https://wxsnsdythumb.wxs.qq.com/\"],img[data-src^=\"https://wxsnsdythumb.wxs.qq.com/\"],img[src^=\"https://wxsmsdy.video.qq.com/\"],img[data-src^=\"https://wxsmsdy.video.qq.com/\"],.line_tips_wrp)))):not(:has([role=\"alert\"],[role=\"alertdialog\"],#safety_notice,.safety_notice)){display:none!important;height:0!important;min-height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;visibility:hidden!important}</style>";
    if (b.indexOf('id="nextin-wx-layout-15"') !== -1) return $done(out);
    var head = /<head(?:\s[^<>]*)?>/i.exec(b), end = /<\/head\s*>/i.exec(b);
    if (!head || !end || end.index < head.index + head[0].length) return $done(out);
    // Respect original CSP and styles; do not remove or change any security policy.
    var pos = end.index;
    out = {body:b.slice(0,pos)+style+b.slice(pos)};
    try { if (typeof console !== 'undefined' && typeof console.log === 'function') console.log('[WeChatLayout 1.5] CSS inserted'); } catch (_) {}
  } catch (_) {}
  return $done(out);
})();
