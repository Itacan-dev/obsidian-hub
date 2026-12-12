# DD-0B · File-operation integrity

**Awaiting Product review.** On this Windows volume the approved build entered Library recovery in three of three prompt returns after saving. All three now complete, including the same change in creation time. A stopped writer that never recorded the new identity still requires review when that timestamp differs.

[DD-0A approval](../dd-0a/approval.md) · [Approved A1B and register](../decisions.md) · [Recovery cases](recovery/README.md) · [Draft protection](drafts/README.md) · [Compiled renderer](renderer/README.md) · [Oath boundaries](scope/README.md) · [Verification record](verification.json)

## Original failure and controls

The [persistence investigation](../investigation/evidence/persistence/persistence.md) and [original observations](../investigation/evidence/persistence/rename.json) identified a return to a recently occupied name. Before changing production, I repeated the sequence on approved DD-0A code at `af66809`. The approval record at `27d6b7c` changed documentation only. The [isolated check](../../../test/rename-back.mjs) uses real Library, work, move and save owners. Each row has a fresh disposable Library with a linked task. No rename, save, timestamp or filesystem error was simulated in these trials.

| Under `Projects/Laboratory`, A = Alpha.md, B = Renamed.md, C = Fresh.md | [Approved build](identity/before.json) | [Corrected build](identity/after.json) |
|---|---|---|
| A → B → A | 3/3 accepted | 3/3 accepted |
| A → B, save B, promptly return to A | 3/3 required recovery | 3/3 accepted |
| A → B, save B, rename to unused C | 3/3 accepted | 3/3 accepted |
| Saved return with 1.5 s added | Recovery | Accepted |
| Saved return with 18 s added | Accepted | Accepted |

The checks waited 60 ms before a save. Only the last two rows added a delay before the final move. All 22 trials left B absent, exact expected disk bytes at the target and the task at its correct path. Four baseline failures left a matching proposed work file and pending journal. They refused the next transaction and the reopen check. Every accepted case cleared the journal, allowed the next transaction and reopened through a new work owner for a task write. The two added delays each have one observation per build. They establish no universal time limit.

**Ordinary compiled reproduction.** Files renamed Alpha to Renamed. Document Desk opened it, saved `Count 21 · λ` in Manual mode and preserved a named Preset. Returning to Alpha on DD-0A left matching work, Last File, layout, Preset, task, Plan and exact saved bytes. The [restart trace](renderer/before.jsonl) records Library recovery and a refused work request. The [corrected run](renderer/after.jsonl) reopened normally, accepted the work request and restored the saved text through Last File and the Preset. A second [attached Resource reproduction](scope/README.md) retained the Project owner and exact BOM and CRLF bytes under continuing restrictions.

## Why the journal rejected a completed move

The journal records the source's device, inode and creation time as exact integers. The work evidence is a digest of the original serialized work and the full proposed work. A separate note revision describes byte content. A save atomically replaces the note, so the object to move back is the newly saved B.

| First prompt saved return on the corrected build | Device | Inode | Birth time in ns |
|---|---|---|---|
| A, also observed after the first rename | 953688907 | 17451448557084521 | 1797105725113231200 |
| B after atomic save | 953688907 | 16044073673533366 | 1797105725215900700 |
| Returned A | 953688907 | 16044073673533366 | 1797105725113231200 |

The saved revision stayed `e7c1e1077731782e0d3b948a0b6740fcde102498fa20e1757434328604898682` for `data after save`. In both builds all four short saved returns kept the saved device and inode but acquired the previous Alpha birth time. The previous caller recorded only the pre-move tuple. When the following transaction compared the destination with that tuple, it found neither an exact target nor an intact source. The check refused completion even when the work already matched. Reopening found the same discrepancy.

A separate live file probe on the same NTFS volume kept the source open through a rename and reversal. The handle and pathname agreed as birth time went from `1797105150598618600` to the earlier name's `1797105150533341700` and back. Device `953688907`, inode `9570149211062403` and modification time `1797105150598618600` remained constant. [Microsoft documents file name tunneling](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/fltkernel/nf-fltkernel-fltgettunneledname), a plausible explanation for the observed creation-time reuse. These tests did not instrument the filesystem driver. The implementation uses no Windows branch, guessed time window, wait or retry.

## Correction and ownership

- [Files](../../../main/files.cjs) retains source and parent authorization, eligibility, collisions, reference rewriting and activity. It delegates the managed move and rollback to [recovery](../../../main/recovery.cjs). [Main](../../../main/app.cjs) supplies the session check at execution and before the live operation.
- Recovery records the complete identity and, for direct Markdown file moves, the SHA-256 of exact saved bytes. It checks the source, empty destination and journal, holds an open regular-file handle and verifies it against the original. After a successful rename the old path must be absent. The handle must keep the original device and inode and agree with the entire destination identity and file type. Recorded note bytes must match. A changed birth time also requires a nonzero inode. Only then can the live owner atomically replace the unchanged pending record with the observed full tuple and verify it again. A reverse move after failed metadata uses the same safeguards. Directory moves still require an unchanged full identity.
- [LibraryWork](../../../main/work.cjs) supplies [device drafts](../../../main/drafts.cjs) to the same recovery path. A move protects drafts before renaming and verifies a tagged copy before retiring the other key. The [draft investigation](drafts/README.md) shows why the old key alone was unsafe on restart and reuse of the old name. No second journal or portable draft payload was added.
- [Renderer coordination](../../../renderer/app.js) and [shared buffers](../../../renderer/document/buffers.js) settle issued writes and draft updates, suspend automatic issue and focus revalidation during relocation, and revalidate after failure. The accepted revision and history stay with the shared buffer. Edits made during relocation are backed up when the buffer resumes at the resulting path. The current session and permission checks still apply.

The seven files above are the complete production change. Note replacement, document revision rules, workspace layout ownership, Oath lifecycle and the reference rewrite owner remain in place. Inbox filing retains its content-based decision. The direct Markdown digest catches in-place changes that can retain an identity. Equal bytes alone cannot identify a moved object.

## Recovery decisions

“Exact” requires the entire recorded device, inode and birth time, plus any recorded note digest. Work must agree with the original digest or the validated serialized result as specified below. The same rules apply to the next transaction and reopening.

| Observed state | Decision |
|---|---|
| Only exact source, original work | Accept unchanged or verified rollback. Keep the original route and retire verified staging. |
| Only exact target, original supported work | Reconcile by installing the validated pending work once. Recheck evidence and finish transfer. |
| Only exact target, proposed work already present | Accept completed. Retire verified old keys and the journal without duplicating activity. |
| Creation time changed and a successful live move already recorded the verified tuple | Use that tuple in the same decisions above. |
| Creation time differs from the journal after an unknown interruption | Require Library recovery even with matching device, inode, bytes or work. |
| Both or neither endpoint, substituted file, unexpected object, in-place note change or mismatched identity | Preserve evidence and refuse completion. Never roll a changed target back over a source. |
| Conflicting work, missing required work, invalid proposed work for an applied move, or evidence changes during repair | Refuse completion. If work was already replaced, preserve that result and the pending journal for review. |
| Occupied draft destination or failed staging before physical rename | Stop the move. Keep source protection. An installed journal can resolve unchanged when verified. |
| An old draft cannot be retired safely | Preserve the journal and remaining records. Resume only if the corresponding protected copy can be verified. |

[Controlled interruption evidence](recovery/README.md) separates child-process exits from deliberately injected failures and substitutions. In [lines 18–19](recovery/after.jsonl) a saved return stopped before acknowledgement. Revision 3 and the mismatched journal survived reopening. In lines 27–28 the writer stopped after the refreshed identity reached the journal. Reopening advanced work from 3 to 4, kept the bytes and cleared the journal. The tests also keep the original object alive when substituting a foreign file with identical bytes. Contradictions block ordinary work and attempted Inbox writes. A successful work replacement followed by a lost acknowledgement keeps the intended move. A failed replacement with an intact target allows checked rollback.

## Document, reference and authorization results

- [Six compiled relocation checks](renderer/README.md) include a clean file, a folder with a dirty Manual child, shared Edit and Live Preview views, recovered drafts and external conflict. With a held successful reply for `AB`, newer `ABC` survived the move as a draft based on `AB`. Neither Manual nor Automatic issued the second save against the old name. Manual waited for explicit saving and retained shared undo and redo. Automatic reconciled at the new path. Conflict preserved the local draft and external bytes separately through restart.
- [Storage checks](recovery/README.md) verified attachments, Project ownership, task and Plan links, tabs, view preferences, selected paths, Last File, layouts, Presets and Trash behavior. This volume treats a case-only variant as occupied and refused it, as it did a distinct occupied name. A case-sensitive path was not exercised.
- [Thirteen scope checkpoints](scope/README.md) cover a permitted Project doorway, denied sources and targets, fulfillment with restrictions, contradictory pending evidence, handoff, explicit release and a stale session. The established session retained its known restrictions during refusal. The existing read-only portable-file browser remains available in fresh recovery without any readable work metadata. These checks do not infer an unknown Oath from unreadable work or add a new write route.
- The [authorization fixture](drafts/README.md#authorization-fixture-change) now fails the real destination draft replacement before the move and separately exercises a newer unprotected edit and restricted quit veto. All 25 checkpoints passed. The [original DD-0A evidence](../dd-0a/authorization/README.md) remains intact. Its Windows `EPERM` occurred during note replacement while polling. The lock holder is unknown. Here replacement and physical rename succeeded before journal rejection. There is no evidence for a common cause.

## Verification and identity

Production `8a874191ca70784a79ff456549328b12b55c4727` on `implementation/document-desk-refinement`. [Command results, trees and SHA-256 values](verification.json) · [Ordinary Windows launcher](launcher.json). Built `app.js` SHA-256 is `ef6c82d2b198625e37e27fdb14f14c595324aeec22c93b7f2aedf8b46a74aa3b`. All 28 main files, nine contracts, entry HTML and 81 in-memory esbuild outputs matched the launch build byte for byte. All eight served hashes matched. The launcher reported 16 matching files and zero external requests.

Run from `Itacan/` on Windows with Node 24.22.1 and Electron 45.4.1. Use fresh temporary Libraries and profiles. These settings keep the canonical Windows profile paths consistent and enable optional interruption traces.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
$env:ITACAN_MOVE_TRACE = '1'
```

| Command | Result |
|---|---|
| `npm.cmd run build` | Production build passed. |
| `npm.cmd test` | 144 passed, comprising the original 105 plus 26 interruption and integrity tests and 13 draft tests. No existing storage assertions were removed. |
| `npm.cmd run test:design-lab` | 120 appearance combinations passed. |
| `node test/rename-back.mjs --long` | 11/11 accepted. An optional unused JSON output path saves all rows before assertions. |
| `node test/document-relocation.desktop.mjs` | 6 passed, 16 checkpoints. |
| `node test/move-scope.desktop.mjs` | 13 checkpoints passed. |
| `node test/document-saving.desktop.mjs` | 11 saving tests passed. |
| `node test/document-failures.desktop.mjs` | 50 failure and recovery checkpoints passed. |
| `node test/document-authorization.desktop.mjs` | 25 authorization and navigation checkpoints passed. |
| `node test/desktop.mjs`, `node test/navigation-desktop.mjs`, `node test/preset-save.desktop.mjs` | Ordinary desktop, navigation, Preset persistence and retry passed. |
| `node test/commitments.desktop.mjs`, `node test/plan-oath.desktop.mjs`, `node test/calendar.desktop.mjs` | Attachments, Plan, Oath and Calendar workflows passed. |
| `node test/recovery.desktop.mjs`, `node test/manuscript.desktop.mjs` | Read-only recovery, offline 1,000-note search and shared long manuscript passed. |
| `& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $out` | Ordinary `Open Itacan.cmd` passed with a disposable profile. Set `$out` to a fresh temporary output directory. |

The recorded scope and authorization runs used `--evidence` to refresh their DD-0B JSON. The replay commands omit that switch to leave retained evidence intact. [Before and after traces](recovery/README.md) include earlier failed assertions separately from the final results.

## Limits and stop

These tests cover one active writer, this Windows filesystem, completed device writes and same-profile reopening. Holding a handle and checking paths cannot exclude every concurrent external change. Folder identity does not inventory descendant bytes. A forced exit can lose edits still only in memory. An interruption before the verified identity reaches the journal can still require manual review. There is no claim of physical power-loss durability, cross-platform equivalence, profile synchronization, independent multi-process editing or release readiness.

[DD-0A qualifications](../dd-0a/README.md), [Calendar closure](../../calendar-refinement/closure/README.md) and the [historical investigation](../investigation/Strategy.md) still apply. The corrected Files selectors and wait for an interactive navigation fixture do not settle earlier timeouts. Native drag initiation, navigation position and close, discard before a cancelled picker, scoped search, Project reordering, compact Plan completion, Progress restart timing, responsive and accessibility limits, other locales and platforms, dependency assessment and artwork clearance remain qualified. The synthetic redo observation is recorded in the renderer report. Earlier blocked Windows profile and runtime cleanup remains outside scope.

**Stop at DD-0B.** The 14 approved Product decisions remain in force. DD-1, Phase 8, consolidation and publication have not begun. Published main remains at `62d2c63627e53040ea492696ad6f7e91fd237659`.
