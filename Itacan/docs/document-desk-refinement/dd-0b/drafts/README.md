# DD-0B · Recovery drafts during managed relocation

The [approved DD-0A trials](../../dd-0a/authorization/README.md) preserved an old-key record when a transfer failed. That protected the bytes but could leave the user unable to find the edit from the moved note. The profile key includes the Library root and relative note path.

## Reproducing the gap

The first six [device tests](../../../../test/move-drafts.test.mjs) ran after the live identity change, while the renderer still owned the transfer. Four failed. A restart between main-process completion and the renderer reply disconnected the draft. A pre-existing destination draft failed to stop a move. An unopened folder child lost its draft route. The attempted failure at the new draft key did not stop the move because main did no draft staging. The note and metadata failure controls passed.

This observed row comes from the first check. The fixture dropped the relocation reply, reopened the Library with the same profile and reused the old name for an unrelated note.

```json
{"step":"restart before renderer relocation","task":"Projects/Trial/Fresh.md","disk":"A","newDraft":null,"oldNameReused":"unrelated","oldDraft":"newer edit"}
```

The edit was unavailable through Fresh. Looking up the unrelated Alpha returned the prior edit. A retained record could mislead the user even if a revision mismatch later exposed a conflict. Deleting the only copy would have lost work.

## Ownership and ordering

1. The renderer suspends automatic issue, drains pending saves and draft writes, and renews protection for dirty buffers. A rejected renewal stops the request. Edits during the move are queued for protection when the buffer resumes. The compiled checks cover edits during a held save acknowledgement.
2. Within the authorized move, [DeviceDrafts](../../../../main/drafts.cjs) looks for occupied target keys and collects source records. Folder operations include unopened descendants. The scan reads profile records locally and reports a generic failure on unparseable data. It does not send other draft contents to the renderer.
3. When records exist, [the journal](../../../../main/recovery.cjs) includes a random transfer ID and folder flag. The device stages each tagged copy at its destination before the physical rename. The old record remains. The portable journal contains no device path, draft text or draft digest. A direct note revision in that journal describes saved disk bytes.
4. The verified endpoint and work determine which key to keep. Before removing a record, cleanup requires its exact counterpart, accounting for the path and transfer ID. With the source retained, it removes only tagged staged copies. With the target retained, it removes the old record only after confirming the staged copy. An interruption can leave both keys and a pending journal. A later transaction can finish verified cleanup. Missing or divergent protection during old-key retirement preserves the original and blocks completion.
5. The renderer rekeys the shared buffer after success. No second transfer or unconditional clear follows the reply. A failed operation triggers revalidation before automatic saving resumes. Trash retains its separate close and deletion path.

## Corrected observations

All 13 device tests passed in `npm.cmd test`. Run `node --test --test-reporter=spec test/move-drafts.test.mjs` for the focused checks. [Seven observations](after.jsonl) cover the decisive restarts and cleanup failures.

| Lines | Actual outcome |
|---|---|
| 1 | Fresh offered `newer edit` over disk `A`, with the original base revision and intended-byte digest. The reused Alpha returned no draft. |
| 2–4 | A child process stopped immediately after installing the staged draft, moving the note or replacing work. Both keys were protected at each stop. Two reopens retained only Alpha after staging, or only Fresh after either later stop. No journal remained. |
| 5 | An injected old-key unlink failure left Fresh protected. On reopening, verified cleanup finished and only Fresh retained the edit. |
| 6–7 | Removing or independently changing Fresh's draft after the unlink error blocked completion. The original, any differing copy and journal survived. |

The remaining six cases cover a destination draft collision, an unopened folder child alongside an unrelated record, three injected failures at draft, note and metadata replacement, and an unreadable unrelated draft. The last case stopped the folder move before journaling without exposing the marker in the error.

## Authorization fixture change

[The compiled authorization test](../../../../test/document-authorization.desktop.mjs) still runs 25 checkpoints. A failure injected into a post-move renderer draft write would no longer reach the transfer. The revised case fails the actual new-key replacement. It verifies Alpha on disk, no Fresh file or draft, the existing draft and the intended text through Last File. A second injected backup failure leaves a newer edit in memory. Scope contraction hides the document and normal quit remains vetoed. After release and restored access the test repeats the move, verifies the latest text at Fresh and requires the old record to be absent. [Current results](authorization.json) are separate from the DD-0A record.

These checks use the same device profile and stable Library root. A forced exit can still lose text that has only reached memory, including edits during a move or a failed backup. Cross-device profile reconciliation, silent removal of historical orphan records and broader draft migration remain outside this correction.
