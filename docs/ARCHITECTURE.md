# 架构

浏览器 ui.js 管理双语界面、检查点、模型选择、导出与人工验收。core.js 为纯函数模块。analyze 以行拆分并识别多标签、十类任务、同谓词正反和简单上下界。compile 只执行保守的相邻声明去重，verify 对允许结果逐行全等检查。UI 的 plan 另列执行建议，避免把额外要求写入用户任务。gate 要求证据字段齐全。usage 从快照或 CLI 回合事件提取统计，compare 计算净差值。

server.js 限定 IPv4 回环、静态白名单与同源 JSON 请求。adapter.js 的 indexer 闭包只绑定启动根，缓存由相对路径、mtime、ctime 与字节数识别。限制 5000 项、12 层、约 12 MB、单文件 200 KB。优先规则、路径和正文匹配，绝不从文件提取可执行命令。review 封装成本判断、有限重试及兼容 API，可注入测试传输。默认无外呼。

bench.js 运行固定样例并生成 benchmark.json。Skill 独立分发。将来可将 review 抽成按能力注册的多提供商，将 historyStore 替换为受控团队存储。企业身份、加密和计费需另做隔离设计。
