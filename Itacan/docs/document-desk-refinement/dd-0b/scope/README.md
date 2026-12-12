# DD-0B · Managed moves across Oath boundaries

Run `node test/move-scope.desktop.mjs` after the production build, from `Itacan/` with the documented long Windows temporary path. [The test](../../../../test/move-scope.desktop.mjs) uses two disposable Libraries and a dedicated offline Electron profile. The launcher controls time. A native picker stand-in selects the second disposable Library. The test drives the first rename through Files, advances the Oath through its ordinary commands and exercises later file operations through the compiled renderer bridge. It inspects actual Library bytes independently.

## Continuing Oath and the original failure

The Plan pledges a Laboratory task linked to `Resources/Research/Plots/Survey.md`. Its logical Project remains `Projects/Laboratory`. Under the active Oath, Files renames the attached note via the Project doorway to `Counts.md`. The note save replaces its contents with `Sample` and `two` on separate lines, preserving UTF-8 BOM and CRLF. Continue current Plan retains the commitment after fulfillment.

[Before](before.json), the approved DD-0A build reported an interrupted operation on the permitted rename back. Counts was absent. Survey contained the saved bytes with SHA-256 `b5f30ef2e9a355b260b21f6a695f52dd99264a49e6c65804df5fff4ef7800560`. Its task location was already correct. Work bytes matched the journal’s intended state exactly and the journal remained present. This failure occurred naturally on Windows. The `--before` option recorded those observations and the run exited with the original error. Later assertions were not reached in this run.

[After](results.json), all 13 checkpoints passed. The same return to Survey preserved the bytes, task identity, attachment, Project owner and continuing Oath. The journal was absent. Use `--evidence` to refresh the corrected trace.

## Scope and recovery controls

- Active and continuing restrictions rejected moves across the tested source and destination boundaries. An unattached sibling in the same Resource remained outside scope. Rejected moves kept the source intact, destination absent and no pending journal.
- A separate controlled case used the compiled `prepareMove` to establish a genuine pending record with the source still present. The fixture created a second file with matching bytes at the target. An ordinary work read and another managed move both refused to proceed. Both files, work bytes and the pending journal survived. The already-open session still refused the outside note and draft reads.
- The fixture moved its own extra file aside intact. With the source unchanged and target absent, recovery cleared the journal and preserved the continuing Oath. This models an interruption boundary without killing the process. It covers an established session with known work metadata. It makes no claim about the portable reader when a fresh session has never read valid metadata.
- Update Plan transferred scope to the successor. The earlier attachment could no longer be read or moved. A successor rename succeeded. Explicit release permitted moving Survey within the attached folder into Archive. Its task retained the Project owner and followed the physical path.
- After switching Libraries and verifying the session changed, a move request using the old session failed. Both same-path files kept their distinct contents. Neither Library acquired a destination or journal.

The [DD-0A authorization record](../../dd-0a/authorization/README.md) retains the separate session, draft and save checks. Its Windows replacement refusal during polling remains a separate qualification. The scope test does not inject a note replacement failure or relax any permission.
