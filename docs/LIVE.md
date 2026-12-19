# Live Codex evaluation · 0.2.0

[Inputs, outputs, timings and usage counters](live-results.json) · [OpenAI skill evaluation guidance](https://developers.openai.com/blog/eval-skills)

Two synthetic tasks, eight attempts, six completed. First two CLI calls timed out after 65 s each. Usage is unknown for those attempts. The six completions used the configured Windows proxy, ephemeral Codex CLI with gpt-6-luna, low reasoning, a fresh empty Git directory, read-only sandbox and no subagents. No customer files, paid optimizer or user logs. Input includes cached tokens. Output includes reasoning. Total = input + output. The trial did not measure subscription quota.

| Trial | Total | Cached input | Seconds | Result |
|---|---:|---:|---:|---|
| Pagination baseline | 14885 | 0 | 11.04 | pass |
| Pagination with legacy project Skill | 15744 | 10624 | 22.83 | pass |
| Orders baseline | 15736 | 0 | 12.01 | fail |
| Orders partially deduplicated + explicit plugin | 15680 | 0 | 11.27 | fail |
| Orders fully deduplicated + explicit plugin | 15866 | 0 | 12.18 | pass |
| Orders fully deduplicated, plugin installed without explicit invocation | 15105 | 10624 | 13.67 | pass |

Pagination expects nullish coalescing. Its legacy Skill added 859 tokens. Orders deliberately repeats three constraints nine times each. Reject invalid entries before deduplication. The first valid x contributes 42 even though a previous x was invalid. Together y, x and p contribute 50 with five rejects. Both failures omitted x. The original compiler mistook “首次” and “重复的” for repeated actions. The new rules allow these modifiers while still protecting run instructions. For orders, the explicit final arm used 130 more tokens than baseline. The plain final arm used 631 fewer (4.01%) but took longer. No claim of causality, general savings or global optimality. These are single observations with different caches and task-specific iteration. Explicit invocation was requested using the registered qualified name. Discovery and installation were verified separately. The usage events cannot prove adherence to every instruction.

Run `node --test test.js` to replay all stored verdicts and verify compiler output without network. For independent live replication use a clean Codex profile with approved budget and a fresh empty Git working directory per run. Pipe each selected input to `codex exec --ephemeral --json --no-subagents -s read-only -m gpt-6-luna -c model_reasoning_effort=\"low\" -`. Compare cases[1] before installation with finalPass after installation, with and without a leading $tokengod:tokengod line. Model availability varies. Retain failed runs and alternate order across repetitions. Do not extrapolate from this stress case to real codebases.
