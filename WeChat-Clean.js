/* Personal Nextin WeChat 1.2 — original, targeted article-ad filtering.
 * Schema references: Belcheck-QX-AdBlock; wechat_articles_spider public endpoint documentation.
 * No network requests, no logs, no persistence; retain unrelated bytes.
 */
(function () {
  var result = {};
  try {
    var u = $request.url, body = $response.body, status = $response.statusCode;
    if (typeof u !== 'string' || !/^https:\/\/mp\.weixin\.qq\.com(?::443)?\/mp\/(?:getappmsgad|getappmsgext)(?:\?[^#]*)?$/i.test(u) ||
        typeof body !== 'string' || body.length > 2097152 ||
        (status !== undefined && (typeof status !== 'number' || !(status >= 200 && status < 300)))) return $done(result);
    var root = JSON.parse(body), own = function(o,k){return Object.prototype.hasOwnProperty.call(o,k);};
    var object = function(o){return o !== null && typeof o === 'object' && !Array.isArray(o);};
    if (!object(root) || (own(root,'ret') && root.ret !== 0) ||
        (own(root,'base_resp') && (!object(root.base_resp) || (own(root.base_resp,'ret') && root.base_resp.ret !== 0))) ||
        (own(root,'code') && root.code !== 0) ||
        !own(root,'advertisement_num') || !own(root,'advertisement_info') ||
        !Number.isSafeInteger(root.advertisement_num) || root.advertisement_num < 0 ||
        !Array.isArray(root.advertisement_info) ||
        (root.advertisement_num === 0 && root.advertisement_info.length === 0)) return $done(result);
    // Traverse lexical tokens of already validated JSON, recording only root values.
    var lex = /"(?:[^"\\\u0000-\u001f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"|[{}\[\]:,]|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    var tokens = [], match;
    while ((match = lex.exec(body)) !== null) tokens.push({v:match[0],s:match.index,e:lex.lastIndex});
    var edits = [], seen = Object.create(null), i = 1;
    while (i < tokens.length && tokens[i].v !== '}') {
      var key = JSON.parse(tokens[i++].v);
      if (own(seen,key) || !tokens[i] || tokens[i++].v !== ':') return $done(result);
      seen[key] = true;
      var start = i, depth = 0, value = tokens[i].v;
      if (value === '[' || value === '{') {
        do {
          value = tokens[i++].v;
          if (value === '[' || value === '{') depth++;
          else if (value === ']' || value === '}') depth--;
        } while (depth > 0);
      } else i++;
      if (key === 'advertisement_num' || key === 'advertisement_info') {
        edits.push({s:tokens[start].s,e:tokens[i-1].e,v:key === 'advertisement_num'?'0':'[]'});
      }
      if (tokens[i].v === ',') i++;
      else if (tokens[i].v !== '}') return $done(result);
    }
    if (edits.length !== 2) return $done(result);
    edits.sort(function(a,b){return b.s-a.s;});
    var out=body;
    edits.forEach(function(e){out=out.slice(0,e.s)+e.v+out.slice(e.e);});
    result={body:out};
  } catch (_) {}
  return $done(result);
})();
