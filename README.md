# TokenGod

**Created by [skdak](https://github.com/skdak)** · [Live Codex results](docs/LIVE.md) · [English](docs/EN.md)

Local prompt compiler, Codex plugin and evidence-based task review. No API key needed for offline use.

## 安装 Codex 插件

在支持插件的 Codex CLI 中依次执行以下命令。

    codex plugin marketplace add skdak/TokenGod
    codex plugin add tokengod@tokengod-tools

重开会话后按需使用 $tokengod:tokengod。插件提供任务审查指令，独立应用和 [命令行过滤器](plugins/tokengod/README.md) 负责发送前去重。插件无后台拦截。简单任务建议直接复制精简文本。

单次真实试验中，分页修复显式使用旧 Skill 多消耗 859 Token。订单样例显式调用新版插件后结果正确但多消耗 130 Token，仅发送本地编译结果时也正确且少消耗 631 Token。缓存和任务差异明显，无法据此承诺订阅节省。详见 [完整记录](docs/LIVE.md)。

## 本地工作台

**Minimum Tokens. Maximum Results.**　极少消耗，极致成果。

Windows 优先的本地 AI 编程任务工作台 · 0.2.0 预览版 · Apache-2.0

从原始要求出发，标记冲突和重复，给出读文件与测试建议，导入 Codex 会话并逐条验收。适合需要解释改动、成本与证据的开发者。相比单次改写 Skill 或单独统计用量的工具，这里保留需求行号、拒绝的候选差异、日志摘要和人工验收记录。提交给代理之前仍应阅读最终文本。

## 开始使用

1. 完整解压到可写目录。Windows 双击 **install.cmd**，通过测试后双击 **start.cmd**。需要 Node.js 22+。脚本查找现有运行时，缺失时通过 winget 安装 Node.js LTS。无 npm 运行依赖。保留控制台窗口，Ctrl+C 停止。
2. macOS / Linux 或已装 Node 的终端可运行 `node server.js "目标项目绝对路径"`。打开 http://127.0.0.1:48317 。Windows 可将项目文件夹拖到 start.cmd。未指定时只针对当前工作目录。
3. 在提示词工作室逐行输入任务、条件与测试，点击本地编译，核对 L 行映射，复制到 Codex。简单任务可能保持原样。点击保存检查点后可从概览恢复。
4. 在项目上下文中按需索引。任务监控可导入单次 JSONL 和手填结果、证据。基准测试可导入 A/B 日志，填 B 优化消耗后得到净差值。运行 `node bench.js` 重建离线报告，刷新页面查看。

## 模型与隐私

默认离线。手动 ChatGPT 模式复制交接文本后自行粘贴并导回。兼容 API 模式在设置填写受信任的 HTTPS Base URL（含 /v1）、模型、单价、收益和密钥，本地 Ollama 使用 http://127.0.0.1:11434/v1 与已安装模型名。参见 [示例](example.json)。复杂任务才考虑调用，需点击并确认。密钥不写磁盘，已保存任务和普通设置在浏览器中明文存放，提供仅当前标签页历史。不要输入秘密或把凭据放入地址。详情见 [隐私](PRIVACY.md)。

同时提供独立 [Codex Skill](skill/tokengod/SKILL.md)，未实现自动登录、直接派发、实时干预、自动执行测试或订阅额度计量。无真实节省承诺。真实结果需要同条件、同质量 A/B 证据。

[中文指南](docs/ZH.md) · [English guide](docs/EN.md) · [市场核查](docs/MARKET_RESEARCH.md) · [架构](docs/ARCHITECTURE.md) · [基准](docs/BENCHMARK.md) · [测试](docs/TEST_REPORT.md) · [安全](SECURITY.md) · [已知问题与路线](docs/ROADMAP.md) · [进度](PROJECT_STATE.md)
