**Local evidence.** [Measurements and interactions](evidence/observations.json) · [48 passing tests](evidence/tests.txt) · [All captures](evidence/) · [Trial driver](trial.mjs) · [Scenarios](scenarios.mjs) · [Measurements](measure.mjs) · [Overlay](overlay.js) · [Local CSS](trial.css)

**Evidence levels.** “Current” is the installed working source bundled with test hooks, with the trial switched off. “Trial” is a temporary DOM and CSS composition over those exact rows. It reuses native buttons, the shared icon catalogue, actual dialogs and real library operations. Fixtures use synthetic local records. The mixed and tasks-only full Home images use identical data within each pair. The mock leaves lifecycle, reporting and data permissions to Itacan. See the command, lifecycle and prototype appendices for source-inferred behavior and proposed checks.

**Prototype gap.** Obsidian was running, but Windows would not initialize the read-only UI helper. A separate disposable Chrome 159 profile exercised the actual Hub Plan presentation and row code with synthetic data. At a 16 px root, title and secondary text both started at x30 relative to each row, with 12 px after a 16 px symbol, about 52 px pitch and a 2 px text gap. The symbol’s fixed top offset placed it 6.93 px below first-line center. Keep the shared axis and grouping. Native Obsidian styling and zoom remain unverified. No personal window was operated.

### Run record · 15 December 2026

[Itacan instructions](../../AGENTS.md) and the project metadata instruction file were read. The latter contained only TODO. The single ordinary checkout supplied the existing uncommitted source. There was no branch switch, second checkout, production build replacement, canonical documentation edit, commit, push or publication.

- **Branch** `implementation/global-checkboxes` at `8ddb710fc42a902b3ca226883fd67f9a66440de4`. 23 tracked modifications, no staged diff and 273 nonignored untracked files outside this folder. Existing work includes Home layout and scroll, Workspaces, checkbox and route integration, settings, shared UI, documentation, tests, demo tools and a prior screenshot. Association helpers and their tests are local untracked files. A clean HEAD would omit them.
- **Before and after** the binary unstaged diff, index diff, status and sorted untracked path-plus-content SHA-256 values matched. Production diff unchanged. Only this review directory was added. Git warned that some existing LF files would become CRLF on a future Git touch. No line ending conversion was requested.
- **Environment** Node 24.22.1, Electron 45.4.1, en-GB, Europe/Stockholm, device scale 1, reduced motion for the captures and normal motion for the reversal probe. A fresh temporary bundle, library and user-data directory isolated each launch. The test entry suppressed native show, focus and fullscreen and installed a controlled clock. The app's own resume event reconciled transitions. Temporary outputs were removed on exit, including the held work file after its failure probe. The early four-line smoke scenario was removed. The retained files are evidence and repeatable experiments.
- **Coverage** 71 PNGs, 59 panel observations and zero page errors in the final run. Matched panel sizes, no horizontal overflow in tested pairs, row alignment, last-row reach, task persistence, cancellation, stale successor protection and unchanged browse data were checked. The 48 Node tests passed with module-type warnings. The saved test list omits the local-path warning lines. The narrow route focused in full. Pointer clicks worked at both footer edges. [Hover](evidence/next-hover.png) matched the shared tint in Electron. Collapsing the selected card made both appointments fully visible. Reversing expansion one animation frame after opening left zero copies of the two inert snapshots and restored scrollTop 1288, hidden compact Planner and focus on Expand Plan. Screen reader output, forced colors, a live system zone switch and physical sleep remain unverified.
- **Known limits** No full desktop suite or release build. The hidden trial excludes unrelated PDF packaging and bundled examples. It injects observation hooks during esbuild and moves or replaces nodes after draw. It does not construct a production state machine. Only the missing entry flag was simulated in an installed snapshot. The Oaths, timing-only projection and failed read used real disposable operations. The timing-only Edit, provisional shell behind the modal, stale read message and focus findings are observations to address, not approvals. The note was saved before the live handoff. Race a pending buffer and a nested picker separately. Verify scroll-gutter recomputation after resizing and individual replacements, and use the existing stacked task exception below 10rem. No new timer or storage flag is part of this experiment.

### Commands and reproduction

PowerShell inspection used `Get-Content -LiteralPath`, `Get-ChildItem`, `Get-Process Obsidian,Itacan,electron`, `Get-Command`, `Select-String`, `Test-Path`, `rg --files --hidden -g AGENTS.md`, `rg -n` on renderer, main, contracts, docs, test and Hub source, and `git status --short --branch`, `git branch --show-current`, `git rev-parse HEAD`, `git diff --stat`, `git log -3 --oneline`. The prototype appendix gives its exact Chrome fixture. Windows returned error 5 initializing the shell sandbox. Approved commands supplied the scoped reads, temporary runs and review outputs. Initial runs corrected a fixture importance value, the time-change dismissal sequence and a date argument. A same-turn motion probe initially hit the shared running guard. Repeating on the next animation frame exercised the reversal. These changes affected the harness only. The local review was checked with headless Chrome at 1440, 1000 and 390 px, including all 20 comparison choices, four Home views, image decoding and local target existence. The optional `--preview` flag on the verifier saved temporary layout captures for inspection. Those captures were removed.

Run from **Itacan** using the checkout's existing dependencies. Repeating the trial replaces its generated evidence in this folder. The browser check uses a fresh headless local Chrome with external requests blocked.

```powershell
node --test test/dated-plan.test.mjs test/oath-lifecycle.test.mjs test/calendar.test.mjs test/plan-relevance.test.mjs test/task-association.test.mjs
node docs/compact-plan-investigation/trial.mjs
node docs/compact-plan-investigation/assemble.mjs
node docs/compact-plan-investigation/verify.mjs
```

The test list was captured with `Tee-Object` and converted to UTF-8. Node read the following Git outputs as bytes, excluding `:(exclude)docs/compact-plan-investigation/**` from the Itacan pathspec. For untracked files, hash each sorted relative name followed by that file's bytes into one SHA-256 digest.

| Input | Matched SHA-256 |
| --- | --- |
| `git diff --binary` | `6105a5289b337579c12cc56bea0f3d3e2b26655e7c2479d3f39cd3c7a66a9cbd` |
| `git diff --cached --binary` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `git status --porcelain` | `ba1833bfac6ca97cfb616e557572e5a0c5baaed2cc1c111f95453ed356ed3f22` |
| `git ls-files --others --exclude-standard -z` plus contents | `c14a839bea061f443a3afe183a689b9ace7cded24f42097e8c885874d65baf76` |
