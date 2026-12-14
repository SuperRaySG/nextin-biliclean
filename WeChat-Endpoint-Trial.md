# 公众号接口专项 1.7 DEV

来源核对：可莉插件中心 https://hub.kelee.one/ 可见公众号插件名称，但未直接取得其当前 LPX 原文；公开同源资料 https://clashios.app/stoverride/lodepuly_vpn_tool/Weixin_Official_Accounts_remove_ads 与 https://github.com/Thelongdarkorg/loon-plugins 描述了按请求接口拦截的做法。作者署名资料为 RuC6。这里仅独立实现部分接口测试，不复制或再分发上游完整插件。

- 模块使用 Nextin 订阅导入文档明确列出的 reject-200，不声称与 Loon 的 reject-dict 等价。
- 两条规则分别处理广告接口和推荐接口。第二条可能去掉普通相关文章/搜索推荐，是可选试验；不处理 jsmonitor，不阻断整个 wxs.qq.com、不动评论、正文、安全提示或支付。不使用脚本，不能直接隐藏 HTML 中已经存在的占位框。
- 根据 Nextin 第三方社区知识库 https://nextin.wiki/docs/features/https-rewrite/ ，手动添加规则支持 REJECT-DICT（返回空 JSON 对象），但导入格式列表未列出该动作。若要验证与上游相同的空对象语义，应停用本试验模块，单独在已有 HTTPS 重写环境中手动添加广告路径匹配 `^https://mp\.weixin\.qq\.com(?::443)?/mp/(?:getappmsgad|cps_product_info)(?:\?|$)`、选择 REJECT-DICT，并保留 mp.weixin.qq.com hostname；可选推荐匹配 `^https://mp\.weixin\.qq\.com(?::443)?/mp/(?:masonryfeed|relatedarticle|relatedsearchword)(?:\?|$)`。不要叠加同一路径规则。实际设备版本的支持尚未验证。
- 精确素材域名规则仍独立保留于 main/WeChat-AdDomains.list，不加入此轮试验以减少变量。未新增域名拦截。
- 测试：实际 V8 执行 36 项配置断言均通过。用户指定文章链接不在拦截范围；真实广告请求与 iOS 效果未获取。正式订阅未改动。此轮不是完整微信净化替代品。
