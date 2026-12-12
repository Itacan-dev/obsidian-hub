# DD-0A · Document saving correctness

**Ready for Product review · 12 December 2026**
Production `98695434aac26352da67962e92eaa125d237b016` on `implementation/document-desk-refinement`. The single ordinary checkout starts at published `62d2c63627e53040ea492696ad6f7e91fd237659`. [Product decisions](../decisions.md) · [Approved sequence](../strategy.md) · [Original investigation](../investigation/README.md)

**Result.** An undo received while the AB save reply was held survived both interruption windows. In a continuous session Automatic persisted A without another keystroke. Manual retained the newer draft until explicit Save. Disk, device recovery and the editor were checked independently. The [pending-save traces](pending/README.md), [byte-level failure traces](failures/README.md) and [authorization and close trials](authorization/README.md) cover the work.

## Why the undo was lost

The previous buffer treated equality with the acknowledged string as clean. When the disk already contained AB and the reply was still pending, Ctrl+Z returned the editor to the earlier A. That equality cleared the recovery draft and prevented a timer. The late acknowledgement advanced the disk baseline to AB and rewrote the draft, but never scheduled the necessary second save. A forced interruption in the gap reopened AB as Saved.

| Corrected checkpoint | Editor | Accepted baseline | Pending note | Actual disk | Recovery draft |
|---|---|---|---|---|---|
| Open | A | A | — | A | None |
| AB replaced, reply held | AB | A | AB | AB | AB on A |
| Undo, reply still held | A | A | AB | AB | A on A |
| Reply delivered, draft rebased | A | AB | — | AB | A on AB |
| Automatic reconciliation | A | A | — | A | None |

The initial read, captured replies, draft base revision and expected revisions on successive writes establish the baseline. [Before](pending/before.jsonl) left AB on disk after the debounce. [After](pending/after.jsonl) submitted exactly AB against A (`559aead08264…`), then A against AB (`38164fbd1760…`). The interruption before the reply now reopens A with a conflict. After acknowledgement it reopens A as a recovered draft against AB. Neither state authorizes an automatic overwrite.

## How saving works

- [Shared buffers](../../../renderer/document/buffers.js) retain one CodeMirror document history per open physical note. The acknowledged text and revision, the issued snapshot and the latest editor text have separate roles. A reply updates only the baseline. The pending promise serializes explicit saves. An unresolved snapshot remains available for a later explicit check. Completion reassesses the latest draft and timer. Split views continue to share edits, undo and redo.
- [Application state](../../../renderer/app.js) refreshes saving eligibility across Settings, navigation, Oath changes and Library recovery. Manual cancels timers. Automatic schedules eligible dirty buffers, including those in the background. The approximately one-second timer checks the current mode, session, path ownership, availability, pending write, recovery and failure state again on firing. Issued writes finish in either mode.
- Draft updates and clears stay ordered. Close drains the outgoing buffer’s queue even after a clean undo. An [intermediate regression](pending/intermediate.jsonl) showed why this matters. A delayed AB operation let a closed buffer’s clear erase a newly reopened ABC draft. The final run reopened A and kept ABC. Managed moves suspend automatic issue, wait for current work and protect the fresh key before retiring the prior draft. A failed transfer can leave a retained old-key record.
- [Device drafts](../../../main/drafts.cjs) keep text and the expected base revision. Where the source format is known, the same record now also carries the digest of the intended encoded bytes. This keeps a BOM-only conflict visible after restart. There is no migration or separate recovery store. A failed update warns about protection. A failed clear after successful persistence reports `Saved · Recovery draft removal failed`. Save can retry the clear without writing the note again.
- [Document controls](../../../renderer/document/document.js) distinguish conditions on the existing toolbar. Save, the configured shortcut, Save a copy, confirmed Reload and the three presentation modes remain available under their existing conditions. Copy and reload check for intervening edits and access changes. A successful copy of a missing original can satisfy the close guard without acknowledging a write at the missing path. [Name dialogs](../../../renderer/ui/dialog.js) accept the existing withdrawal signal.

## Establishing the disk outcome

[Library](../../../main/library.cjs) uses the same UTF-8 encoder for replacement and verification, preserving the existing BOM and CRLF selection rules. The revision is SHA-256 of the actual bytes. A one-line record without a newline uses LF for the next multiline write. A damaged or missing file, unavailable authorization or an unknown format cannot supply proof of matching bytes. The [preload bridge](../../../main/preload.cjs) exposes a scoped check returning the current revision and match result.

| Observation | Outcome |
|---|---|
| Rejected attempt, prior revision still present | Save failed. Preserve the edit and backup. Explicit retry uses the original revision. Undo to that verified baseline clears the failure. |
| Rejected reply, exact intended bytes present | Advance to the observed revision. Keep any newer work. The notice warns that activity may be incomplete. A match establishes current contents only. |
| Authoritative verification unavailable | Save unconfirmed. Keep the intended snapshot, current text and draft. A later explicit Save verifies first and avoids repeating a confirmed replacement. |
| Divergent current bytes or stale base | Disk conflict. Retain the local version and stop automatic issue. A clean ordinary external edit refreshes on revalidation. A dirty document retains its copy and confirmed reload routes. |
| Note saved, activity write failed | Keep the successful file revision and report the existing activity warning separately. |

In [failure trace lines 8–11](failures/after.jsonl), the intended snapshot was `Earlier\nintent`. Disk contained `\uFEFFEarlier\r\nintent`. While the reply was held the editor became `Newer\nintent`. Verification returned `e183cad34108aa5f1cb7f5bc6fed8318c393b4e9ad64241703810f097665125f`. The newer draft and subsequent explicit write used that revision. The editor stayed on Newer throughout. Lines 20–22 show the converse. Removing only the BOM changed the intended `968f0c93…` to `c64ebe96…` on disk. Identical normalized text still produced a conflict after forced restart.

## Authorization and exit

[Main IPC](../../../main/app.cjs) checks the selected session and permitted source before returning note, draft and verification results. Queued device changes check access on execution and again before replacement. [Document operations](../../../main/files.cjs) keep the existing work transaction, scope checks, activity handling and serialized revision-checked note replacement. The final replacement checks authorization. A recovery copy checks both source and destination. The read-only Library recovery path stays separate.

An involuntary scope contraction after a failed device update left the original build able to quit with no copy of an edit. The corrected application withdraws the prompt naming the newly restricted note. If no current-key backup protects the hidden text, normal exit is vetoed with a generic notice. No hidden save or draft write is granted. Once access returns the application retries protection and follows the current saving preference. [All four scenarios](authorization/README.md) include controls for stale sessions, continuing restrictions, successor ownership and guarded close.

## Verification and identity

Windows, Node 24.22.1 and Electron 45.4.1. Run from `Itacan/`. Local test scripts use disposable Libraries and profiles. The [command results and digests](verification.json) record the actual production identity. The [ordinary launcher](launcher.json) served the checked entry files and chunks offline. All 16 launcher comparisons passed. Production `app.js` SHA-256 is `6f13aa8c7a3d320a2469cefc915c958b421d1ab26a270e4541ee2e699ee9b37b`. All 28 main files, nine contracts, entry HTML and 81 in-memory esbuild outputs matched the launch build byte for byte. Entry CSS and HTML match the published Calendar baseline.

| Command | Result |
|---|---|
| `npm.cmd run build` | Passed. The ordinary development launcher also rebuilt successfully. |
| `npm.cmd test` | 105 domain and foundation tests passed, zero failed or skipped. |
| `npm.cmd run test:design-lab` | 120 appearance combinations passed. |
| `node test/document-saving.desktop.mjs` | 11 tests passed, 25 checkpoints. Initial ten against published behavior had six failures and four passing controls. The eleventh covered the intermediate close race. |
| `node test/document-failures.desktop.mjs` | 50 checkpoints passed. The baseline stopped at the first lost reply. |
| `node test/document-authorization.desktop.mjs` | Four scenarios and 25 checkpoints passed. The three original scenarios exposed delayed session reads, a restricted save attempt and unprotected quit. |
| `node test/preset-save.desktop.mjs` and `node test/desktop.mjs` | Modal failure and retry, Files, Tasks, capture, split edits, Presets, Plan, Progress, Statistics and restart passed. |
| `node test/commitments.desktop.mjs` and `node test/plan-oath.desktop.mjs` | Attached locations, relink, active and fulfilled restrictions, handoff and release workflows passed. |
| `node test/navigation-desktop.mjs` | Three consecutive complete passes with the fixture awaiting an interactive application before quit. See recorded timeouts below. |
| `node test/recovery.desktop.mjs` and `node test/manuscript.desktop.mjs` | Read-only recovery, offline 1,000-note search, long manuscript, independent scrolling and cross-pane undo passed. |
| `node test/calendar.desktop.mjs` | Event persistence, stale operations, scoped visibility and Library return passed. |
| `& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $out` | Use a fresh empty temporary directory. Offline Home, persistent event, Calendar navigation and collapse passed. No HTTP(S) requests were observed during monitoring. |
| `node docs/document-desk-refinement/investigation/verify.cjs` | 68 preserved inputs and all 103 embedded PNGs verified. |

### Qualifications

- The Windows short temporary path caused three stopped-writer witnesses to time out. As in [Phase 7.3](../../phase-7/implementation-7-3/README.md), set `$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'` and `$env:TMP = $env:TEMP` before running the suite. Both long-path domain runs on the last two candidates passed all 105. The existing Node module-type and Git line-ending warnings remain.
- The older Commitments and Navigation scripts looked for `Research / Papers` in Files. Both timed out there. Only that Files selector changed to the published `Papers · Research` in each script. Picker expectations remain unchanged. After the selector adjustment Navigation timed out three times on the first close in the final build. Those runs establish nothing about subsequent assertions. A separate probe observed the Save preset modal still open at the first request and an inert application at two later requests. The ordinary guard can refuse quit in either condition. The fixture now waits for those conditions to clear. The [three complete reruns](verification.json) preserve all assertions. This does not resolve every earlier navigation timeout.
- The [authorization trials](authorization/README.md) record a separate Windows replacement refusal during polling. Controlled delays, suppressed replies, process interruption, failed device writes and activity errors are injected. External changes use real files. The [historical Windows rename-back failure](../investigation/evidence/persistence/rename.json) remains open for DD-0B. No move journal or file identity check changed. Discard before a cancelled Library picker remains a [separate navigation observation](../investigation/evidence/navigation/navigation.md).
- Recovery was observed after completed device writes on same-profile restart. Newer bytes still only in memory can be lost on forced termination, particularly after backup failure. The checks do not certify physical power-loss durability, multiple writers, synchronization or release readiness.
- [Calendar](../../calendar-refinement/closure/README.md), [Tasks](../../tasks-refinement/closure/README.md), [post-Phase 7](../../post-phase-7/README.md), [Phase 7](../../phase-7/closure.md) and the [historical investigation](../investigation/Strategy.md) retain their qualifications. These include native tab drag initiation, Project reordering, navigation position and close, scoped search, compact Plan completion, Progress restart timing, responsive and accessibility limits, other locales and platforms, dependency assessment and artwork clearance. The earlier blocked Windows profile and runtime cleanup remains untouched.

**Review boundary.** No consequential change to the approved sequence. This batch retains the existing shared editor, storage and recovery architecture. No DD-0B work, visual refinement, default promotion, Phase 8, consolidation or publication has begun.
