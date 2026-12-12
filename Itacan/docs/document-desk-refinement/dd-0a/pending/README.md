# DD-0A · Pending saves, recovery and preferences

**Final run.** All eleven tests passed on `9869543` with renderer `6f13aa8c7a3d` and test file `7e8fcf2d028a`. [The 25 final checkpoints](after.jsonl) include the additional close regression.

Run [the eleven compiled checks](../../../../test/document-saving.desktop.mjs) from `Itacan/` after a production build.

```sh
node test/document-saving.desktop.mjs
```

[Before](before.jsonl) records the renderer at `62d2c63`. Four controls passed and six regression tests failed. The first corrected candidate passed all ten original checks. A subsequent review identified an additional close-and-reopen case, recorded separately [at the intermediate build](intermediate.jsonl). [After](after.jsonl) records the rerun. The earlier failed interruption assertion stopped that individual test before its final preference check.

## Latest edit versus accepted revision

Each late-undo run starts with a fresh local library, an isolated profile, automatic saving and the single UTF-8 byte `A` in `Alpha.md`. The test types `B` into CodeMirror. A temporary Electron startup script lets the production save handler complete, then holds the IPC return. The real work transaction has finished, so further Settings and draft operations can run. The test presses Ctrl+Z while the reply is held. Time passes normally throughout.

| Checkpoint | Editor | Accepted text | Outstanding save | Disk | Device draft before | Device draft after |
|---|---|---|---|---|---|---|
| Open | A | A | None | A | None | None |
| File replaced, reply held | AB | A | AB | AB | AB based on A | AB based on A |
| Undo while held | A | A | AB | AB | None | A based on A |
| Reply delivered, draft updated | A | AB | None | AB | A based on AB | A based on AB |
| 1.5 s later, original | A | AB | None | AB | A based on AB | — |
| 1.5 s later, corrected | A | A | None | A | — | None |

The accepted text is inferred from the initial read, the held or released IPC boundary, the recovery draft’s revision and the next request’s expected revision. The script does not read private editor state. The corrected sequence must submit exactly `AB` against the full hash of `A` and then `A` against the full hash of `AB`. No further edit or Save command is sent in the reconciliation run.

**Interruptions.** Two independent trials destroy the Electron window directly, bypassing normal prompts. One interrupts after the undo draft operation but before delivery of the save reply. The other interrupts after the draft has been rebased and before the next write. Both restart using the same profile and open Last File. Before correction, interruption with the reply held lost the undo and reopened AB as Saved. The corrected run retains A against the earlier revision and reports a disk conflict. Interruption after the reply recovers A against the updated AB revision in both versions. The recovered document remains unresolved after switching to Manual and back to Automatic. An explicit Ctrl+S commits the recovered A in the matching-revision case.

## Other controls

| Scenario | Baseline | Corrected |
|---|---|---|
| Explicit AB held in Manual, undo from the second pane, redo from the first, append C, D and é across both panes, Ctrl+S twice | Both views agree. The two submitted texts are AB and ABCDé. | Same |
| Switch to Manual before debounce | AB written anyway | A stays on disk, AB remains a draft, Ctrl+S saves AB |
| Automatic AB issued, type C, wait past debounce, commit Manual, release | ABC written anyway | AB remains on disk, ABC draft rebased to AB, Ctrl+S saves ABC |
| Manual AB issued, type C, switch Automatic → Manual → Automatic, release | ABC remained unsaved | ABC saves automatically against AB |
| Hold the first backup reply, edit both notes, rapidly toggle preferences ending in Manual, release, then select Automatic | No write in Manual. Neither dirty file saves on selecting Automatic. | No write in Manual. Both ABC and ZY save after selecting Automatic. |
| Hold an older draft-clear reply, type C, switch Automatic → Manual, release | The next draft survives and reopens as ABC | Same |
| Ctrl+S with Automatic enabled, change to Live Preview, type C, open Read and save again | Read shows ABC. Edit, disk and the second request agree on ABC. | Same |

## Additional finding during review

The eleventh check targets a different interruption. It holds a `put-draft` reply after the device has stored AB. Undo returns the manual editor to the saved A and queues draft removal. The last tab is closed before the first reply arrives. The intermediate renderer let the clean editor go immediately. Opening Alpha again from the Project reopened the stale AB as a recovered draft. The user then edited to ABC. The trace verifies the ABC draft was on disk. Releasing the original reply let the retired buffer’s queued removal erase ABC even though the new editor still contained it. This controlled case failed twice on the intermediate build.

The check allows 600 ms to observe whether the tab disappears with the reply held. If closing waits, the test releases the reply before reopening. Otherwise the test releases it after recording the new draft. The assertions require the reopened editor to show A and the next ABC draft to survive. To replay only this case, run `node --test-name-pattern="closing a clean" test/document-saving.desktop.mjs`.

## Reading the evidence

Each JSONL line is a checkpoint emitted by the test. The files retain the JSON lines from standard output without test timings or machine paths. `editors` lists visible CodeMirror views. Read has no visible editor. `status` comes from rendered document controls. `disk` is read independently from the fixture file. `draft` is read back through the session-bound device API. `base` is that draft’s revision. `revision` is computed from disk. `held` identifies the delayed reply. `writes` and `issuedFrom` record the submitted texts and expected base revisions, cumulative within one launch. Hashes in the trace use 12 hexadecimal characters. Full revision comparisons use SHA-256. The two-file checkpoint lists disk and drafts in Alpha, Bravo order and sorts submitted texts because eligible writes can start in either order.

On the timed preference paths, the test checks the preference in the persisted work record after closing Settings. Waits of 1.35 or 1.5 seconds cross the normal one-second debounce. Only the disposable Electron process receives the timing intervention. Window destruction models an interrupted session after a measured draft operation. The tests establish no guarantee for bytes that have yet to reach durable storage, loss of power or concurrent external writers.

The Windows replay used Node 24.22.1 and Electron 45.4.1. The SHA-256 prefixes of `build/app/public/app.js` were `1356e89a502c` before and `465edee016b7` for the intermediate candidate. The original ten checks used test file `5b523ef3b992`. The eleventh was appended after the intermediate review.
