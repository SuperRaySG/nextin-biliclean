# 个人 Nextin 净化规则 / Personal Nextin Clean

个人使用的 Nextin 净化模块，按应用独立维护，保留原 B 站订阅地址。仓库为 Public，仅包含规则及合成测试，不包含账号、订阅凭据或抓包个人信息。

## 紧急隔离 1.8 Safe Mode（2026-12-14）

1.7 回退后用户仍报告开屏广告及无法播放视频。综合订阅暂时仅启用原微信 1.4 规则，移除全部 B 站 Script、Rewrite 和 MITM hostname；微信规则逐行一致。11 个 B 站相关样例 URL 不匹配且域名不在 MITM 清单，4 个微信样例匹配。已回读 main 和固定提交确认。B 站独立模块和历史源码保留，但排障期间不要启用。需停用旧综合模块、所有其他 B 站模块及手动 B 站重写，避免叠加。此版本不承诺屏蔽 B 站广告，目标是隔离本项目对播放的影响；真实客户端恢复情况仍需验证。若仍异常，测试关闭 Nextin 后播放，以区分网络/代理问题和规则问题。不要修改账户或安全保护设置。

## 紧急回退 1.7 Recovery（2026-12-14）

用户报告 1.6 出现开屏广告、封面不显示、视频无法播放。综合模块恢复原 1.5 的 Bili 2.1 精确脚本提交和接口范围；个人页和 relate/story 新增处理暂时撤回。微信 1.4 不变。2.2 保留在 Git 历史。实际 V8 模拟 111/111，额外 9 个非目标 URL 不命中/不改写、4 个开屏路由匹配；不能验证手机播放或证明根因。若仍异常，停用综合及所有 B 站重写模块，仅启用原微信独立模块并重新打开 B 站；此时不执行本项目的 B 站 HTTPS 重写。开屏广告可能仍存在，优先恢复正常业务。不修改账户、付费、青少年保护或安全设置。

## 订阅入口

| 模块 | 地址 |
|---|---|
| B站 + 微信总模块 | https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/Personal-Nextin-Clean.sgmodule |
| 微信独立模块 | https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/WeChat-Clean.sgmodule |
| B站独立模块（原地址不变） | https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/Nextin-BiliClean.sgmodule |
| 微信精确域名规则（可选，分流层手动配置） | https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/WeChat-AdDomains.list |

使用总模块时停用独立 B 站和微信模块，避免重复改写；若原会员购规则真机有效且总模块无法替代，恢复原规则并避免同一接口的重复响应脚本。HTTPS 重写仅在规则模式使用。微信域名规则是分流规则，不是 HTTPS 重写模块；可逐条添加为 REJECT，尤其是 TLS 改写未命中时。不要封锁 qq.com、wxs.qq.com、weixin.qq.com 整域。不要对支付、登录、聊天协议进行解密或修改。

## 微信独立模块 1.5 CSS Preview（2026-12-14）

仅更新微信独立订阅；综合 1.8 隔离版及 B 站规则不变。针对素材消失后留白，增加明确广告节点的高度、边距、内边距、边框清零，以及带明确广告标记且无其他普通元素子节点的候选外层容器隐藏。保留混合正常内容及安全提示；不泛化隐藏空白段落。不改 CSP。新增 CSS 2048 字符，实际 V8 31/31、Chromium 21/21。原两篇微信文章不可访问，iOS WebKit/Nextin 效果未确认；候选外层类名尚未获新版真实 DOM 证实。CSS 不能识别任意父元素中的直接文本节点，也不能处理原生朋友圈或小程序界面。回退可使用微信 1.4 固定提交 14114b301a500e8a8471c92faf824c2dc34439cc。测试复现：node WeChat-ArticleLayout.test.js，再运行 python WeChat-ArticleLayout-15.browser-test.py。

## 微信 1.4（2026-12-14）

- 微信留言区广告已于 2025 年上线（https://www.ithome.com/0/879/435.htm）。保留 1.3 的文末容器 CSS，新增历史公众号源码中明确的 #gdt_area 和 .js_ad_link[data-aid][data-pt]（参考 https://github.com/litaotao/codePractice 中 __other 的公众号 HTML 广告模板，历史证据非当前版本）。
- 实验性候选：#js_content #js_ad_area、#js_content mp-common-ad、#js_comment_ad_area、#js_cmt_ad_area。尚无真实新版页面源码证实这些名称；不把假设描述为已确认微信接口。不会按“广告”“推广”文字、通用评论类名或整个评论区隐藏。
- 实际 Node 26/26、Chromium 合成 DOM 15/15；七类广告节点高度为零，八类正常元素保留。运行 node WeChat-ArticleLayout.test.js 后运行 python WeChat-ArticleLayout.browser-test.py（需要 Playwright 和 Chromium）。
- 不修改 CSP、评论请求、正常推荐、原有广告接口、B站规则及 MITM 域名。iOS 真机、当前留言区广告选择器仍需验证；如果评论是原生视图而非文章 HTML，CSS 无法处理。

## 微信 1.3（2026-12-14）

- 用户确认广告图片已消失，但文章底部空白容器仍在。新增独立 HTML 布局脚本：只匹配公众号文章 /s 与 /s/短链接；仅对包含正文标记的 HTML 响应插入一条 CSS，隐藏已知文末广告容器 #js_bottom_ad_area。保留 DOM 本身，不删除正文、正常推荐、评论或安全提示；不修改 CSP。
- 参考公开历史文章源码与 V2EX 讨论：https://origin.v2ex.com/t/336711 。当前失败文章未能读取，不能确认实际容器名称；若新版 DOM 使用其他容器或限制内联 CSS，则仍可能存在留白。
- 实际本地 Node.js 26/26；Chromium 合成页面 250px → 0px，动态插入测试通过。源码及测试记录见 WeChat-ArticleLayout*.js / WeChat-ArticleLayout-test-results.txt。未做 Nextin 真机验证。
- 微信模块 2 条 Rewrite、2 条 Script；综合模块 2 条 Rewrite、3 条 Script；旧规则及 B 站脚本保持原样，订阅地址不变。

## 微信 1.2（2026-12-14）

- 在既有原生广告拦截之外，新增 `/mp/getappmsgext` 的定点响应处理。仅在明确广告数量与列表字段同时存在、类型正确时清空广告；保留阅读、点赞、其他字段与原始数字精度。
- 兼容公开接口示例中 base_resp 只含 wxtoken 而没有 ret 的情况。明确错误响应仍放行。
- 保留原生 getappmsgad、cps_product_info 及素材规则；B站 Script 与 MITM 域名不变。微信独立模块 2 条 Rewrite、1 条 Script；总模块 2 条 Rewrite、2 条 Script。
- 实际执行合成测试：TOTAL 49 PASS；使用 V8 Node API 模拟环境，非 Nextin 真机。原失败文章网页工具无法读取，尚不能确认真实广告响应结构及修复效果。
- 接口参考：https://github.com/wnma3mz/wechat_articles_spider （公开 getappmsgext 响应结构）及 https://github.com/Thelongdarkorg/loon-plugins 。未拦截阅读、评论、正常推荐及安全接口。

## 微信 1.1 历史说明（2026-12-14）

- 针对用户反馈公众号文末广告仍出现，改为 Nextin 原生 URL reject-200，精确匹配 `/mp/getappmsgad` 和 `/mp/cps_product_info`，不依赖 JSON 格式或远程脚本下载。
- Nextin 官方导入格式支持 reject-200，但未列出 reject-dict，因此未直接照搬社区 reject-dict。保留普通文章、阅读统计、相关内容和账号安全接口，不拦截整个公众号域名。
- 微信独立模块预期 2 条 Rewrite、0 条 Script、6 个 Hostname；综合模块预期 2 条 Rewrite、1 条 Script、9 个 Hostname。订阅地址不变，旧微信脚本保留作回退但不再执行。
- 新增 66 项合成配置测试全部通过；旧脚本 40 项回归通过。执行 `node WeChat-Native.test.js` 和 `node WeChat-Clean.test.js` 复现；真实微信文章未能从网页工具读取，尚无真机验证。参考 https://github.com/Thelongdarkorg/loon-plugins 和 https://wiki.nextinnet.com/guide/https-rewrite。

### 微信 1.0 历史说明（已被 1.1 替代）

- 公众号：仅对 mp.weixin.qq.com 的 getappmsgad 响应中已知顶层广告数量和广告列表进行原文局部编辑；其他字段、超长数字、账号字段、内容和安全设置保持原样。未知结构和异常响应原样放行。
- 小程序：wxsmw.wxs.qq.com、wximg.wxs.qq.com 两个精确素材主机来自 Belcheck 的社区抓包记录。
- 朋友圈等场景：wxsnsdy.wxs.qq.com、wxsnsdythumb.wxs.qq.com、wxsmsdy.video.qq.com 三个精确素材主机参考社区规则；未独立抓包确认本机用途。仅拦截素材不保证删除整个广告卡片。
- 五个精确主机在模块中采用 HTTPS URL reject-200，另附可选分流规则（不依赖 TLS 改写）。不封锁正常文章、公共 CDN、登录或支付。不伪造激励广告奖励。
- 尚未解决微信私有协议中的朋友圈原生广告、小程序自有后端广告、视频号原生广告及可能的空白占位。未做 iOS 真机测试。

来源（仅参考接口和域名，自行实现脚本，未复制社区程序）：
- https://github.com/belcheckyoung/Belcheck-QX-AdBlock （2026 年 10 月抓包反馈；已读取其公众号重写、素材规则和脚本的结构）
- https://github.com/Thelongdarkorg/loon-plugins （2026-11-05 微信插件说明）
- https://clashios.app/stoverride/lodepuly_vpn_tool/WexinMiniPrograms_Remove_ads
- https://github.com/Johnshall/Shadowrocket-ADBlock-Rules-Forever/issues/519
- https://nextin.wiki/docs/features/https-rewrite/

测试：`node WeChat-Clean.test.js`；本次 V8 Node API 模拟环境 40/40，记录见 WeChat-Clean-test-results.txt。此结果仅为合成输入及 URL 规则测试，不等于 Nextin 真机效果。

## B站 2.2（2026-12-14）

- 用户截图确认 iOS 9.23.0、竖屏创作推广及个人页促销。新增 /x/v2/account/mine 与 /x/v2/feed/index/relate/story，按明确字段处理，不封锁 cm.bilibili.com 或 grpc.biliapi.net。
- 删除明确会员促销模块 vip_section、vip_section_v2、modular_vip_section；在已知服务列表内按精确名称隐藏八个非核心入口：在用小程序、看视频免流量、个性装扮、游戏中心、漫画、必火推广、工房、能量加油站。保留其他服务、未成年人守护、账户和支付信息。未知结构保留。
- 相关推荐竖屏沿用已有广告识别，兼容 ad_info 中明确的广告徽标候选字段。未取得 iOS 9.23.0 实际响应，新增候选字段及服务布局仅为合成验证，不宣称红果广告已消失。参考 https://github.com/UserC23/bilibili-ads-loon 和 https://github.com/teaoea/shell/blob/main/plugins/Bilibili/README.md 。
- V8 合成测试 154/154，微信规则不变。无真机测试，gRPC 暂未覆盖。

## B站 2.1（推广专项，2026-12-14）

- 首页混合横幅仅删除 type=ad 或明确广告/会员购标识的子项；全广告横幅外壳才删除。普通横幅和正常直播保留。
- Story 仅删除明确商业购物挂件 story_cart_icon，不删除图片、课程、游戏信息；补充 goto_icon 明确推广徽标识别。原会员购和广告标识保持。
- 依据： https://github.com/UserC23/bilibili-ads-loon 、https://github.com/teaoea/shell/blob/main/plugins/Bilibili/README.md 、https://github.com/xrr2016/bilibili-API-collect-backup/blob/master/docs/video/recommend.md 、https://github.com/fmz200/wool_scripts （公开 Story 购物挂件规则）。独立实现，未引入第三方脚本或安全限制修改。
- V8 合成测试：旧版 97/97，新版及发布配置 111/111。运行 node Nextin-BiliClean.test.js 复现。微信规则保持不变。
- 当前无真机数据；小火箭和红果是否使用这些字段尚未确认。SearchAll、View 等 gRPC 推广和视频内嵌推广未覆盖。只记录固定接口路径及数量，不记录账号、查询参数或正文。

## B站历史版本说明（保留）

# Nextin BiliClean V2.0

Public repository; targeted JSON ad and member-shop UI filtering. No external runtime dependencies, no account changes, no safety or age-control changes.

Import URL: https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/Nextin-BiliClean.sgmodule

Disable previous overlapping Bilibili modules when testing this version; restore the previously verified navigation rule if necessary. Requires HTTPS rewrite, trusted CA and Rule mode. 1 Script, 3 exact hostnames. Binary mode off. The script is pinned to a commit to avoid stale script caches.

V2.0 includes member-shop bottom navigation, explicit mall card metadata, Story commercial anchor and nested live ad flag, plus a narrowly scoped alternative app hostname. Normal videos, unknown data, nonad live cards and safety controls are preserved. No title blacklist. Protobuf/gRPC not yet implemented; no device validation. Source references: UserC23/bilibili-ads-loon, teaoea/shell BilibiliEnhance README, app2smile/rules navigation behavior. Original implementation, not copied external scripts.

Run `node Nextin-BiliClean.test.js` locally. Latest synthetic run used V8 with a Node API compatibility shim; results in Nextin-BiliClean-test-results.txt.

