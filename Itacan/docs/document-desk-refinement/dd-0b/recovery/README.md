# DD-0B · Managed moves across interruption and rollback

The [focused suite](../../../../test/move-integrity.test.mjs) adds 26 cases. Each creates an isolated library, a UTF-8 note with BOM, CRLF and λ, and a task linked to the note. Run from `Itacan` on Windows with the long temporary path.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
$env:ITACAN_MOVE_TRACE = 1
node --test --test-reporter=spec test/move-integrity.test.mjs
```

The optional trace flag emits JSON lines alongside the test results. Each row reads the endpoints, work file and pending journal from disk. Endpoint identities are `device/inode/birthtimeNs` and digests cover exact file bytes. `journal` shows the recorded identity. `revision` and `location` refer to the work revision and the linked task. Separate fixtures have different identities. Compare identities within one fixture only.

## Before the correction

[Original observations](before.jsonl) used approved DD-0A production code at `af66809`, unchanged by approval commit `27d6b7c`. Eighteen of the initial 24 tests passed and six failed. The failures are individual assertions in the new suite. Existing storage recovery tests are unchanged.

| Lines | Observation |
|---|---|
| 12–13 | Editing an endpoint in place did not change its filesystem identity. Startup cleared the journal in both cases and advanced the task to the changed target in the second. |
| 21 | A different object with identical bytes replaced the moved destination before the rename returned. Recovery eventually blocked the operation, after work had already advanced to revision 2 and the task pointed at the substitute. |
| 23 | A metadata failure moved an externally edited destination back to Alpha. |
| 24 | After saving Beta and returning to Alpha, a failed work replacement left the file at Alpha and the task at Beta. The journal and destination disagreed on birth time. |
| 25 | Losing the work acknowledgement left both file and task at Alpha. The journal persisted with the wrong birth time and the next transaction required review. |

Two later cases test the boundaries of the correction. The first stops a saved return after the verified identity reaches the journal. This passed alongside the initial 24 checks in the first storage revision. The second substitutes an identical-byte target while recovery installs pending work. In that intermediate revision (`main/recovery.cjs` SHA-256 prefix `7CA3A049`), this isolated test failed with a missing rejection. The work reached revision 2 and the journal disappeared.

## Corrected recovery decisions

All 26 tests passed on Windows with Node 24.22.1. The [31 corrected observations](after.jsonl) use the same line numbers as the baseline, with two additional tests on lines 27–31.

| Lines | Observation | Decision |
|---|---|---|
| 1–2 | Journal installed, original Alpha intact, Beta absent, original work | Clear the journal. Keep the existing work and task. |
| 3–4 | Physical move to Beta complete, exact recorded identity and bytes, original work | Apply the recorded work once. A second reopen keeps revision 2 and a single rename activity. |
| 5–6 | Physical move and work replacement complete, journal still pending | Clear the journal without changing work. |
| 7–11 | Both endpoints present or both absent, foreign target with identical or different bytes, or a directory in place of a file | Refuse work and retain evidence, including when work had already advanced. |
| 12–14 | In-place edits at either endpoint, or an injected one-nanosecond birth-time mismatch | Refuse work and preserve the journal. The target edit even kept the same byte count. |
| 15–17 | Unrelated work with the same revision number, missing work, or new work with the unmoved source | Refuse work. The original work digest and proposed serialized work both matter. |
| 18–19 | Saved return to Alpha interrupted before the caller observed success. Device and inode matched but birth time differed. | Preserve the journal and revision 3. Startup cannot reconstruct the live handle observation. |
| 20–23 | Live substitutions before rename, immediately after rename, or before rollback. In-place destination edit before rollback. | Preserve the external objects. The task stays at Alpha. Do not roll a changed destination back. |
| 24 | Saved return to Alpha, then injected work replacement failure | Restore the saved object to Beta and keep the original work. The trace shows the pending journal immediately after rollback. Reopening checks and clears it. |
| 25 | Saved return to Alpha, work replacement succeeded before the injected error | Keep Alpha and revision 4, clear the journal and retain one activity per actual rename. |
| 26 | The directory resolved `alpha.md` to existing `Alpha.md` | Refuse the case alias and the occupied Beta name. Preserve both files. The distinct-case branch was not exercised on this volume. |
| 27–28 | Saved return interrupted after the verified identity had reached the journal and before work replacement | Exact target evidence permits the pending work to advance from revision 3 to 4. Retire the journal and keep the saved bytes. |
| 29–31 | During recovery, the real replacement of the work file completed. Before the caller received the reply, the test independently substituted the target, changed work or changed the journal in three runs. | Final checks refused publication and preserved the journal. In each run the suite compared the actual affected records with the bytes left by the intervention and tried reopening again. |

Two further tests use fresh libraries without emitting endpoint traces. Moving an unreferenced folder finalized its journal. Moving a file into a Project's attached Resource, then moving the containing folder between Resources, kept the Project owner, linked task, Plan entry, Last File layout, workspace layout and named Preset. Both tab lists, selected files and keyed view preferences followed the physical path. Sending the folder to Trash preserved the bytes, removed the attachment and cleared stale tabs. The task retained its missing location and the Plan entry became unavailable.

## How the tests stop and perturb operations

The writer is a child Node process using `openLibrary`, `LibraryWork` and `moveItem`. It exits with code 73 immediately after a selected filesystem rename has returned to the test wrapper. For lines 27–28 it exits immediately before replacing the work file. This leaves real files at the requested boundary before the application can run rollback. A new library and work owner perform recovery. The three basic interruption cases reopen twice to detect repeated work changes or duplicate activity.

External substitutions move the original aside and keep it alive to exclude immediate inode reuse. The test verifies that the replacement has a different device/inode pair. An injected birth-time discrepancy changes just the final recorded component by one nanosecond. The interrupted return move in lines 18–19 separately observes the actual filesystem without altering the journal. Missing work, conflicting work, in-place edits, substituted objects and metadata errors are deliberate test conditions.

For unresolved states the suite checks that both a normal transaction and an attempted Inbox write reject with instructions to preserve `.itacan-pending.json`. It checks that no work state was published and compares the identities and bytes of the journal, work file and both endpoints before and after the attempts. These tests use storage owners without a device profile. The separate device draft suite covers transfers. The checks do not exclude later changes by another writer, measure physical power-loss durability or establish filesystem equivalence across platforms.
