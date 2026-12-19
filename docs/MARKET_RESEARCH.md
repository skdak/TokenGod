# 市场与接口核查 · 2026-12-19
GitHub REST 仓库与 LICENSE 快照，日期为最后 push（均未归档，不保证稳定性）。同名多，选取以下具体实现。末列为可借鉴设计及适用边界，未复制实现，未独立复现上游 bug。

项目 | 许可 | push | 功能、借鉴点及局限
---|---|---|---
[openai/codex](https://github.com/openai/codex) | Apache-2.0 | 2026-12-19 | CLI / SDK 编程代理，参考事件协议，日志可能漂移
[xiaoatang/prompt-optimization-agent](https://github.com/xiaoatang/prompt-optimization-agent) | MIT | 2026-08-21 | 提示词优化代理，模型成本需计入
[ctdaniel/codex-quota-optimizer](https://github.com/ctdaniel/codex-quota-optimizer) | MIT | 2026-09-22 | 额度策略，提示无法保证账单下降
[alexgreensh/token-optimizer](https://github.com/alexgreensh/token-optimizer) | 自定义声明，需复核 | 2026-12-19 | Claude 上下文审计，跨平台需适配
[Lumidew/codex-doctor](https://github.com/Lumidew/codex-doctor) | 未标明，勿复制 | 2026-07-25 | 配置诊断与审批，不能证明任务质量
[iohub/codexray](https://github.com/iohub/codexray) | MIT | 2026-06-16 | MCP 混合检索，索引有额外成本
[ryoppippi/ccusage](https://github.com/ryoppippi/ccusage) | MIT | 2026-12-19 | 日志统计，受记录完整度限制
[steipete/CodexBar](https://github.com/steipete/CodexBar) | MIT | 2026-12-14 | 用量菜单栏，平台差异
[hystax/optscale-kompressor](https://github.com/hystax/optscale-kompressor) | MIT | 2026-12-09 | 上下文压缩与缓存，需验证内容保真
[microsoft/LLMLingua](https://github.com/microsoft/LLMLingua) | MIT | 2026-11-30 | 模型压缩，推理开销和参数丢失风险
[linshenkx/prompt-optimizer](https://github.com/linshenkx/prompt-optimizer) | AGPL 系，需复核 | 2026-12-19 | 多模型提示改写，仍需任务验收

[官方 Prompt Optimizer](https://developers.openai.com/api/docs/guides/prompt-optimizer) 用评估反馈改进提示，属托管功能。TokenGod 以本地逐行核对、项目建议、执行记录和验收串联，避免把输入缩短当作节省。

[插件与 Skills](https://developers.openai.com/plugins/concepts/plugins) 可封装指令、MCP 工具与 hooks。选择独立 Skill，无 hooks、无目录上架承诺。CLI 可人工运行，SDK 可嵌入代理，App Server 可处理交互事件，均不等于能拦截现有会话。[平台说明](https://developers.openai.com/blog/codex-as-a-platform)
[登录预览](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations) 与 [App Server](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server) 存在授权路径，需合法获授计划访问，受账户、工作区和模型策略限制。HTTP Responses 需 stream true、store false，不支持 max_output_tokens。本应用未确认资格或低价模型可用性，保留手动交接。不能把现有登录当作任意兼容 API 密钥。[共享额度](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits) 依计划变化，[API 优惠](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions) 有资格限制，普通 API 按提供商独立核算。

[GitHub 同名](https://github.com/borhen68/tokengod) 和 [产品](https://hunted.space/product/tokengod) 有混淆风险。npm registry /tokengod 和 PyPI /pypi/tokengod/json 查询均 404，不代表商标或发布许可。保留名称，上架前复核。
