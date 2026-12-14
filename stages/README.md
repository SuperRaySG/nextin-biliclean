# Nextin 分阶段恢复与验收

状态：开发候选，**没有 iOS 真机验收，不可合并到 main**。main 当前 1.8 只含微信规则；它是隔离基线，不代表播放已恢复。不要同时开启之前的 B 站综合、独立、手动重写或多条测试模块。

## 试验顺序

| 阶段 | 文件 | 验收 |
|---|---|---|
| 0A | main/Personal-Nextin-Clean.sgmodule | B 站首页、封面、播放正常；记录 Nextin 关闭时对照。 |
| 0B | Bili-Probe.sgmodule | 仅启用此 B 站测试模块，响应原样放行；确认 HTTPS 重写自身不会破坏播放。若出现故障，停用探针，保留基线；不要加入其他规则。 |
| 1 | Bili-UI.sgmodule | 会员购入口消失，正常导航、未成年人守护、播放正常。 |
| 2 | Bili-Splash.sgmodule | 冷启动 10 次；只清除有明确广告字段的资源，保留未知开屏资源。 |
| 3 | Bili-Feed.sgmodule | 刷新首页 20 次、检查 50 张封面、播放 20 个普通视频。 |
| 4 | Bili-Story.sgmodule | 连续播放 50 个竖屏视频，记录小火箭、红果广告样本；正常推荐不得消失。 |
| 5 | Bili-Profile.sgmodule | 精确隐藏已知商业入口，保留登录、设置、钱包、客服、安全与青少年保护。 |
| 6 | experimental/stages/Bili-Relate.sgmodule | 仅在前述阶段通过后测试，不能直接进入稳定订阅。 |
| 7 | gRPC / 视频详情、评论及搜索 | 等待可信协议字段和脱敏样本；当前不部署二进制修改。 |
| 8 | WeChat-Ads / CSS / Mini | 既有规则拆分，分别测试文章、评论、占位与小程序，不改变现有 main 微信行为。 |
| 9 | 综合发布 | 只有逐项真机验证通过的模块才整合；回归任一失败，保留 main。 |

以上真机指标为计划，不是完成记录。每个模块都包含同一应用域名的 MITM；即使路径正则不匹配，也可能影响该域名连接，因此 0B 是必做隔离项。探针只输出固定接口路径、类型及计数，不输出请求参数、正文、凭据或用户 ID，不上传日志。Nextin 日志能否显示脚本输出仍待实测。如果未观察到脚本日志，不代表脚本一定没有执行。

## 测试记录模板

设备/系统/App/Nextin 版本：  
测试模块及固定提交：  
基线（Nextin 开/关）：  
启动、首页刷新、封面、普通播放、竖屏播放：  
广告样本及是否消失：  
正常导航/安全入口：  
故障现象、是否可复现：  
结论：PASS / FAIL / NOT TESTED

## 自动化

在 dev 检出目录运行 `node stages/test.js`、`node stages/check-config.js`。实际 V8 验证结果见 test-results.json 和 release-checks.json。合成测试不代表实际 Nextin 运行或 iOS 效果。脚本固定提交，禁止把未验收的开发链接视为稳定入口。

## 来源

- https://nextin.wiki/docs/features/https-rewrite/
- https://github.com/UserC23/bilibili-ads-loon
- https://github.com/teaoea/shell/blob/main/plugins/Bilibili/README.md

仅参考公开接口和字段，不复制上游代码，不修改会员权益、登录、支付、年龄限制或内容安全设置。
