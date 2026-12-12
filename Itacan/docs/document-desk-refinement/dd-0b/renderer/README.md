# DD-0B · Compiled Document Desk relocation

Run [the six checks](../../../../test/document-relocation.desktop.mjs) from `Itacan/` after `npm run build`. On this Windows machine use the long local Temp path to avoid mixing short and canonical paths in profile keys.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
node test/document-relocation.desktop.mjs
```

Each test creates a fresh library and device profile. The fixture starts with a one-byte note `Projects/Laboratory/Notes/Alpha.md` containing `A`, an empty sibling folder `Filed`, a Task location and a Plan entry. The tests drive Workspace menus, the editor, Last File and a named Preset in the compiled application. The traces give SHA-256 of raw bytes and the decimal device, inode and creation time in nanoseconds reported by Node's `lstat`. A null source denotes a missing file. A null journal denotes no `.itacan-pending.json` at that checkpoint.

## Ordinary rename back

[Before](before.jsonl) records the approved `af66809` build on Windows. The SHA-256 prefixes were `6f13aa8c7a3d` for the renderer, `23f6b7fb385e` for `files.cjs` and `6a8a08b9eb98` for `recovery.cjs`. No IPC delay or filesystem failure was injected.

1. Rename Alpha.md to Renamed.md. Open it, replace its text with `Count 21 · λ`, press Ctrl+S in Manual mode and wait for Saved. Save the layout as Bench and return to Workspace.
2. Promptly rename Renamed.md back to Alpha.md. Read both paths, the stored work and the pending journal. Restart with the same profile and request ordinary work through the preload API.
3. On success, use Last File and restore Bench separately. Check the visible tab path and editor text each time.

| Observed point | Inode on device 953688907 | Birth time (ns) |
| --- | --- | --- |
| Original Alpha and first rename | 4785074606981209 | 1797105010034043900 |
| Saved Renamed and recorded journal identity | 1970324839874870 | 1797105010900587000 |
| Returned Alpha | 1970324839874870 | 1797105010034043900 |

The saved bytes and inode reached Alpha. Renamed was absent. Last File, the workspace layout, Bench, the Task and the Plan all referred to Alpha. The work file matched the journal's serialized `after` value exactly. The creation time matched the first occupant of Alpha. The original journal required the entire saved identity to match and stayed pending. The app reported an interrupted operation. On restart it showed Library recovery and refused the work request. The regression test failed at the pending-journal assertion. The observation establishes the changed timestamp on this volume during a prompt return. It does not identify a Windows implementation mechanism or imply the same result at every delay.

[After](after.jsonl) records 16 checkpoints from the corrected build. All six tests passed. The same six checks against the approved build had passed the five controls and failed the rename back. The retained before trace covers that failure alone. The corrected renderer SHA-256 prefix was `ef6c82d2b198`, with `834c238036b3` for `files.cjs` and `1e7e4e58b4f9` for `recovery.cjs`.

The corrected run observed the same timestamp change. Inode `3940649674975170` moved from Renamed to Alpha, changing creation time from `1797105723598334000` to the earlier Alpha value `1797105722453101700`. The saved SHA-256 remained `76465d66114026d9aa9c56553d234799162ab869dc1d9605d968b48c3e51d7e6`. The journal was gone, all five references were correct and no warning appeared. Restart opened the library normally. The work request succeeded and both Last File and Bench reopened the saved text at Alpha.

## Saving and relocation controls

- Move a clean, open note to Filed. Check its exact bytes, all five references, absence of drafts at both keys and Last File after restart.
- Move Notes into Filed with a dirty Manual child. Check that the child's new draft key holds `AB` based on `A`. Undo in the relocated document, wait for the draft to clear and reopen the saved `A` after restart.
- For Manual rename and Automatic move, open two panes with Edit and Live Preview. Add `B` in Edit. Only these two cases use a temporary Electron startup shim. It lets the first real save complete and holds the successful IPC reply. Add `C` in Live Preview and request relocation. While the reply is held, check that the disk contains `AB` and the move handler has not run. Release it and check that the source is gone, the destination still contains `AB` and only the destination draft contains `ABC` based on the revision of `AB`.
- Check both tabs, view modes and logical workspace keys in the saved layouts. In Manual, wait 1.3 seconds, verify disk still contains `AB`, undo in one pane and redo in the other, then save. In Automatic, wait for the real follow-up write. Check the two writes and their revisions around the move, restored Bench views, final disk bytes and draft clearance.
- Restart with a Manual draft, move the recovered note, change the destination externally and try to save. Rename the conflicted note to a fresh name. Verify the local draft and external bytes survive restart separately, then explicitly confirm Reload from disk.

The Windows redo assertion uses the editor's Ctrl+Y binding. During harness development, Playwright's synthetic Ctrl+Shift+lowercase-z undid another history group in the two-edit case. Ctrl+Shift+uppercase-Z and Ctrl+Y both restored `ABC`. The trials do not establish a physical keyboard defect. The DD-0A Windows replacement refusal during polling remains a separate qualification. The ordinary return here completed the replacement before the second rename.
