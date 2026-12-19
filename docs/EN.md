# TokenGod quick start

Extract the whole archive. Run install.cmd and then start.cmd on Windows. Drop a trusted folder on start.cmd to index that project. With Node.js 22+ run `node server.js "/absolute/project"` and open http://127.0.0.1:48317. Select EN. Keep the terminal open. Ctrl+C stops the service.

Enter requirements one per line. Compile locally, inspect duplicate mappings and warnings, then copy the result to Codex. Use analysis only for literal content. For optional instruction support copy skill/tokengod into .agents/skills/ in your trusted project, restart Codex and invoke $tokengod. There are no hooks or automatic execution.

Configure exclusions as comma-separated relative path substrings before indexing. Git status is opt-in with TG_TRUST_GIT=1 for trusted repositories only. Excerpts are untrusted data. Never enter secrets. Plaintext task history is manual and scoped to the browser origin. Choose tab-only storage for temporary history. Save before editing. Resume from Dashboard. In Task Monitor select one JSONL session under 32 MB, add checkpoint notes and supply file, method and evidence before assigning each human verdict.

For manual ChatGPT handoff, copy and paste the request yourself and import the result. For a compatible chat/completions provider set the HTTPS base ending in /v1, model, key, token prices per million USD, output limit and expected benefit per call. Local Ollama can use loopback HTTP with an installed model and zero prices. Complex, conflict-free tasks with expected positive net benefit require an explicit send action. The task and rewrite instructions go to that endpoint. Keys stay in memory. Enforce hard limits at the provider. Substantive edits fall back to the original for review.

Run `node --test test.js`, `node smoke.js` (Edge), and `node bench.js`. Compare matching original and optimized logs in Benchmark. Enter all optimizer tokens, zero for offline. Missing data remains unknown. Offline checks cannot establish real savings. Subscription usage, automatic ChatGPT authorization, live monitoring and direct dispatch remain unavailable.

## 0.2.0 plugin

Run `codex plugin marketplace add skdak/TokenGod` then `codex plugin add tokengod@tokengod-tools`. Restart Codex and use $tokengod:tokengod when a scoped review is useful. Choose this or the legacy manual Skill installation, never both. See [live measurements](LIVE.md).
