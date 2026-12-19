# TokenGod 0.1
- [x] Research
- [x] Offline compile & tests
- [x] UI & integrations
- [x] Release checks

1. docs/MARKET_RESEARCH.md + LICENSE. Metadata checked. Next offline core.

2. core.js, test.js, package.json. Offline checks run. Next UI and integration.

3. UI, adapter, skill, Windows launcher. 4 tests pass. First benchmark 9/10 per arm. Investigate and run Edge checks.

4. 7 tests + Edge smoke passed. Multi-label fix. bench.js and benchmark.json 10/10 × 2. Windows launch OK. Next archive validation.

5. Final local preview. Added literal and Git checks (9 tests), docs, license, archive TokenGod-0.1.0.zip. Fresh extraction, duplicate installation and Edge verified.

- [ ] Clean Windows VM without runtime
- [ ] Authorized capped model A/B and real Skill smoke
- [ ] Check eligibility before account integration

Resume with README.md, docs/TEST_REPORT.md and docs/ROADMAP.md. No public release.

## 0.2.0 · skdak
- [x] Local marketplace installed and Skill discovered
- [x] Bounded Codex experiment and replay in docs/LIVE.md
- [x] Fix repeated constraint detection, add explicit Skill copy and standalone CLI
- [ ] Replicate across independent codebases with matched cache conditions
