# DD-0A · Failed writes and byte verification

Run from `Itacan` after the production build.

```sh
node test/document-failures.desktop.mjs
```

An optional first argument names the JSONL output file. The runner writes that file only after all assertions pass.

**Before.** The original compiled renderer at `62d2c63` failed the first lost-reply check. [The baseline trace](before.jsonl) preserves the two checkpoints and the terminal assertion, with the temporary library root omitted. The replacement reached disk as UTF-8 with a BOM, CRLF and λ. The renderer continued to report a combined conflict or failure and retained the previous draft revision.

**After.** [The corrected trace](after.jsonl) contains 50 passing checkpoints. The numbers below are JSONL line numbers.

| Lines | Observed outcome |
|---|---|
| 1–7 | After a lost reply, verification confirmed the intended bytes in one attempt. A rejection before replacement kept the draft and allowed explicit retry. After another rejection, undo to the verified original cleared the error and the draft without another write. |
| 8–15 | A newer manual edit survived a lost reply. Its draft and next write used the newly verified revision. A one-line replacement reset the subsequent newline convention to LF. |
| 16–25 | External mixed endings, a removed BOM and changed CRLF each produced a conflict despite matching normalized text. The BOM conflict survived a forced restart. Confirmed reload adopted the external bytes. |
| 26–33 | External divergence survived a cancelled reload. Temporary path absence prevented verification. Refocusing after path restoration kept the save unconfirmed. Explicit Save verified the replacement without repeating it. |
| 34–38 | Focus refreshed clean content. After a clean file disappeared, restoring the same bytes and refocusing cleared the warning without a write. A stale write failed and confirmed reload accepted the external change. |
| 39–43 | Dirty revalidation retained local content. Choosing Automatic did not retry the conflict during a 1.45 s observation. In Automatic a later explicit write with a lost reply verified, then a newer edit saved without another command. |
| 44–48 | A failed draft update and a failed clear had distinct warnings. A later update restored protection. Retrying removal performed no document write. A metadata failure left the note saved and reported the activity warning separately. |
| 49–50 | Moving the original externally left the intended draft available. Save a copy wrote the local version, preserved the moved file and left the missing path absent. |

**Method.** The script starts the compiled Electron app with a fresh local library and profile. It uses CodeMirror input, Settings, the visible Save and recovery commands and a dispatched window focus event. Inside the disposable app, wrappers inject errors before `saveNote`, after real replacement but before its caller receives the revision, during the subsequent activity metadata write, or at the device draft update or clear boundary. The test process independently reads the recovery file, compares raw byte buffers and makes external changes. The delayed rejection models a missing acknowledgement at the storage boundary.

At line 20, the external file differs only by its missing BOM. The test forcibly destroys the Electron window without the ordinary close guard, relaunches the same build with the same profile and opens Last File. Line 21 shows the same draft and conflict. The intended revision starts with `968f0c93` and the disk revision starts with `c64ebe96`. Line 22 records the confirmed reload. This checks recovery from a completed draft write. It does not establish power-loss durability.

The temporary path absence uses direct filesystem renames outside Itacan. It does not exercise the managed rename journal tracked separately for DD-0B.

**Reading the trace.** `editor` uses LF. `disk` preserves the UTF-8 BOM and line endings, with SHA-256 in `revision`. A null disk means the path is missing. The draft's `revision` identifies the baseline and `intendedRevision` identifies the encoded draft bytes. In each fault window, `attempts` accumulates the submitted snapshot, expected revision and any real replacement digest, even when the acknowledgement is deliberately lost. `verifications` records the authorized check's arguments and actual result. `hits` counts injected faults. Repeated checkpoints in one window can therefore show the same attempt. An exact match establishes the current bytes only. The next write's expected revision independently tests whether the renderer accepted the verified baseline.
