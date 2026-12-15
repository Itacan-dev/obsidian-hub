# Adaptive task association routes

**Standalone Itacan · 15 December 2026 · Implemented locally**

[Production comparisons](implementation/Review.html) · [Results and reconciliation](implementation/README.md) · [Approved decisions](Decisions.md)

The original investigation below records the starting point. Its gallery, trials, source manifest and verification commands describe the pre-implementation tree. Use the [current checks](implementation/README.md#reproduction) for this implementation.

[Open the illustrated review](Review.html) · [Six decisions](Decisions.md) · [Architecture and consumer inventory](Architecture.md) · [Algorithm and edge cases](Algorithm.md) · [Batches and regression plan](Strategy.md)

**Decide the label in the Tasks panel, then update only the affected location controls.** A row cannot tell whether “Structure” is enough. On Home, the current abbreviation makes the east and west drawings look identical. In the proposed display, East and West survive while both tasks on a single Canopy.md lose their repeated parents.

| Current Home | Reversible label trial |
| --- | --- |
| ![Home showing the same abbreviated Structure route twice](evidence/light-home.png) | ![East and West distinguish Structure, while both Canopy tasks show only the filename](evidence/light-home-trial.png) |

**Two existing refresh defects matter for implementation.** Renaming one file left two mounted workspace rows describing the old filename. Detaching a Resource folder on Home left the Project row without its new warning or Relink action. Both reproduced in Classic Light and Dark. Re-entering Home brought the display back in line with stored work. Repairing the committed refresh paths belongs ahead of adaptive labels.

**Narrow rails need a fit rule.** In a 170 px Desk rail the task list had 105 px of client width. Shortening alone reduced the number of clipped routes from six to four among eight eligible open rows. A wrapping trial reduced that measurement to zero and increased total scroll height from 1,081 to 1,160 px. Current keyboard focus grew the first row from 121.39 to 166.58 px. The anchored mouse and keyboard preview trials on compact Home left every measured row and route rectangle unchanged.

## Approved scope

| Brief | Application in this investigation |
| --- | --- |
| AR-01 · AR-02 | Primary first. Repetitions of one association do not compete. D1 addresses differing owners of one physical source. |
| AR-03 · AR-04 | One logical panel, including offscreen rows and excluding closed Future and Completed. Reconsider all affected peers when either opens or closes. |
| AR-05 · AR-06 | Credit genuine surrounding context. Choose the fewest useful distinguishing names and mark internal gaps. |
| AR-07 · AR-08 | At most three names on hover and equivalent keyboard preview. Keep complete information, one whole-route destination and recovery. No preview-induced movement. |
| AR-09 · AR-10 | Recompute on membership, context and location change across compact and expanded Home, full workspace and Desk Tasks. Evaluate Plan, editor and other projections separately. |

The [decision register](Decisions.md) isolates the remaining interpretations. No new convention, application change or implementation approval is implied.

## Evidence and limits

**Checks passed on 15 December.** All 19 existing [work tests](../../test/work.test.mjs) passed with disposable libraries, including attachment changes, recovery, task grouping, stale drafts and reference repair. Node emitted the existing module-type warning when loading the renderer as ESM. The offline reader check passed 32 comparison views, all 56 embedded PNGs, 81 source hashes, local links, keyboard enlargement, dismissal and widths of 390, 720, 1024 and 1440 px. These checks cover the baseline and the review material.

- **Working source.** Ordinary Work/Itacan checkout on `implementation/global-checkboxes`, HEAD `8ddb710fc42a902b3ca226883fd67f9a66440de4`, with pre-existing tracked and untracked work, including Tasks, Home, shared styles, settings, guides and Workspaces material. The [source inventory](evidence/sources.json) records evidence-time file digests. The working Home Plan exception differs from HEAD. No checkout switch, staging, production edits, build replacement or vault-data changes were needed.
- **Observed.** [Light measurements](evidence/light.json) · [Dark measurements](evidence/dark.json). Electron 45.4.1 on Windows, offline, 1440 × 940 CSS px, scale 1, Standard text, Comfortable density, reduced-motion emulation. The existing driver fixes the fixture clock to 10 December 2026 at 10:00 local. Eleven synthetic tasks span two Projects and an attached Research folder. Real library commands seeded disposable libraries. The UI opened a folder, a document, both dashboard modes and both rail arrangements, changed disclosure, focused an actual route, renamed a file and detached a folder. The grouping comparison used a settings write and resume in the test host. No recorded renderer page errors.
- **Evidence format.** Each theme has 28 PNGs. The gallery embeds all 56 across 16 comparisons per theme, along with the four review chapters. Open `Review.html` locally. The individual sources and raw evidence links require the surrounding checkout. JSON task indices are zero-based. Coordinates are relative to the list scrollport, even in collection crops. Inspect `open` and the viewport separately. The clipping metric compares each span's scroll and client widths with 1 px tolerance. It is not a general legibility test.
- **Illustrated proposals.** Filenames ending in `-trial` show temporary changes inside the disposable renderer. [Capture code](evidence/capture.mjs) supplies hand-selected label tokens using the existing spans and icons. A separate CSS trial wraps labels. Mouse and keyboard trials use the existing popover paint, one manual placement and a reversible focus style. Original nodes are restored before navigation. These are exemplars, not a running disambiguation feature. Current keyboard focus and the “Location” name with full description were checked in Chromium's accessibility tree.
- **Separate model.** [Probe](evidence/probe.mjs) · [results](evidence/probe.json). Current route, membership, Oath and rewrite functions were exercised in memory. An independent bounded comparison of ordinary live paths tests the examples and synthetic cost. It does not drive the PNGs. [Hub source and retained comparisons](../tasks-refinement/prototype-source.md#L16) provide precedent. No new prototype session was needed.
- **Unverified.** Production adaptive updates, custom preview interaction, true end-to-end performance, real screen-reader speech, physical touch, OS tooltip behaviour, forced colours and other platforms remain for implementation. The [regression plan](Strategy.md) identifies the checks. No application-wide release suite was run for this documentation study.

## Reproduction

From `Itacan/` with the repository's installed Node, Electron and Playwright dependencies, run the work tests for the existing application baseline. Capture and probe regenerate evidence in place. Timings and PNG bytes may vary. Assembly produces the portable reader and source inventory. Use the final command alone to check the retained reader, source and PNG hashes, local links, geometry, comparisons and observed traces.

```text
node --test --test-reporter=spec test/work.test.mjs
node docs/task-association-routes/evidence/capture.mjs
node docs/task-association-routes/evidence/probe.mjs
node docs/task-association-routes/assemble.mjs
node docs/task-association-routes/verify.mjs
```

[Fixture](evidence/fixture.mjs) · [Build recipe](../../scripts/build.mjs) · [Offline desktop driver](../phase-7/implementation-7-5/refinement/desktop.mjs) · [Reader template](review.html.in) · [Assembly](assemble.mjs) · [Verification](verify.mjs). Generated application files, profiles and libraries live only in fresh temporary directories during capture.
