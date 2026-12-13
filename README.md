# Nextin BiliClean V1.1

面向 Nextin 的哔哩哔哩 JSON 广告净化实验项目。源码仓库现为 Public，供 Nextin 匿名读取。

## 文件

- Nextin-BiliClean.js：独立响应脚本，无外部运行库、外部数据请求或账号修改。
- Nextin-BiliClean.sgmodule：可直接导入的模块，已配置公开 Raw 脚本地址。
- Nextin-BiliClean.test.js：Node.js 模拟测试。
- Nextin-BiliClean-test-results.txt：74 项模拟测试记录。

## 使用与测试

1. 模块订阅地址：https://raw.githubusercontent.com/SuperRaySG/nextin-biliclean/main/Nextin-BiliClean.sgmodule 。无需 GitHub 访问令牌。
2. 在 Nextin 导入上述模块地址，确保需要响应体开启，二进制模式关闭。
3. 保留此前真机验证有效的会员购规则，停用其他失败的 B 站测试模块。
4. 在仓库目录执行 `node Nextin-BiliClean.test.js`。

## 验收边界

本地复测：URL 21/21、原广告逻辑 18/18、原回归 25/25、新广告徽标和创意元数据 5/5、新回归 5/5。均为模拟响应，不代表 Nextin 真机验收。覆盖首页、Story、开屏、商业组件及部分直播 JSON 接口；未实现视频详情和 Protobuf 推荐过滤。新增明确广告徽标和创意元数据识别；日志仅记录固定接口路径、长度及过滤数量，不记录响应内容或个人数据。模块固定脚本提交版本，刷新模块后获取新版脚本。小火箭和红果实际过滤效果仍待真机确认。保留青少年保护机制；不修改登录、支付或会员权益。
