# Phase 4F integration candidate

December 3, 2026 · Windows · Electron 45.4.1 · Node 24.19.0

**Release status.** The application builds and launches. Opening the bundled Field Library sends a new user to Recovery. The full desktop command therefore fails. The sample requires a content-owner decision before promotion.

## Source and scope

| Revision | Role |
| --- | --- |
| `8bd59b4` | GitHub `main` when the candidate was created. Supplies the example library and everything outside `Itacan/`. |
| `462b392 → f16b40f → c44b695` | Original investigation and verified button implementation on `investigation/phase-4f`. Supplies the application, conventions, tests and original evidence. |
| `2500209 → 1176fbb` | Windows repair on the separate active `main` checkout. Preserved at `preservation/windows-startup-repair`. |
| `703ceb5` | Candidate merge on `integration/phase-4f`, with `8bd59b4` first parent and `c44b695` second parent. |
| `5bf8a75` | Frame the end of streamed note search and keep its listener until the invocation and final batch complete. Includes both ordering and cleanup regressions. |
| `f65bdd8` | Check every renderer stylesheet against the inputs of the CSS file loaded by the window. A separate esbuild entry exercises the failure case. |
| `4ae39a9` | Exercise the normal Windows batch launcher with fresh and returning disposable profiles. Verify a second launch restores the same minimized native window. |
| `57b4eff`, `d054227` | Wait for Preset save to finish before closing the navigation test window, identify sample recovery explicitly, and compare Home and Workspace geometry at the same scroll position. |

The other local preservation tags are `preservation/phase-4f-verified` and `preservation/pre-4f-shared-main`. The candidate and these tags are local.

At the merge, all of `Itacan/` except `Itacan/examples/` matched `c44b695`. The only later renderer source change is the streamed-search consumer. The original implementation-review tree remains `01fea0193bb0bb6455c742f43650068753e32e2c`. Both disposable builds produced identical `public/app.css` with SHA-256 `7386f300c5e0ce3f37955fd9dc561165929dd921b7971ae7b6b08ec5f3d321c4`. The prototype and all paths outside `Itacan/` match shared main. [Original investigation](../README.md) · [Verified implementation](../implementation-review/README.md)

## Sample onboarding

The sample work file in `8bd59b4` has blob ID `8d9355a9f661527da12f192edfd856700a908abd`. Its three unresolved Git conflict blocks start on lines 54, 83 and 291. Both parents of that merge contain parseable JSON. The candidate preserves the entire shared example directory at tree `801cec927299a7b7b01785420daebf243062f7eb`.

On the actual candidate, **Try Field Library** copies the sample to an empty destination and displays **Library recovery**. In a disposable control I copied the same built application, substituted only the sample work file from `c44b695` (blob `ca0fd2d6cdbc260cd0336422be58f6c18a6d9e21`), and compared every bundled file. The navigation test then passed, including sample copying, one- and three-column layouts, and opening Field notes. That substitution was confined to the control.

## Verification

| Check | Observation |
| --- | --- |
| Production and domain | Build passed. All 37 domain and foundation tests passed. |
| Normal Windows entry point | Fresh profile opened Welcome and the Library guide. A returning profile reopened a synthetic legacy library in Classic Dark with its Blue accent. Task, Settings, New Project and second-launch window restoration passed. |
| Desktop workflows | Deterministic Preset save and retry, general workflows and commitments passed in the full command. Its next suite stopped at sample onboarding. Recovery with offline 1,000-note search and the long-manuscript suite passed when run independently. |
| Production and laboratory | Ten saved appearance combinations, appearance persistence, all three reading widths, legacy theme migration, 120 laboratory combinations and both production-backed button specimens passed. |
| Reversible button controls | A complete run in both Classic themes matched all 250 footer observations, 38 state samples, 48 reversible trials, ten accessibility snapshots and six captured rectangles. The ten production appearance records and 20 contrast records also matched. |

I compared the 33 production PNGs and two laboratory PNGs with the committed implementation package by decoding each to RGB at its native size. In the first complete run, 31 matched pixel for pixel. Four differed in cover artwork by at most one level per RGB channel. The button-state crops and both laboratory specimens matched pixel for pixel. [Per-image comparison and structured measurements](render-comparison.json)

| First-run image | Changed pixels |
| --- | ---: |
| Classic Dark, Project | 117 |
| Classic Dark, Task property | 2,964 |
| Classic Dark, Task | 2,961 |
| Classic Light, Task at extra-large text size | 2,965 |

Earlier runs also exposed a folder-reorder timeout, a close request racing Preset persistence, and a 49-pixel difference between Home scrolled down and Workspace at the top. The final full-command run passed these checks and reached the sample failure. On repeated button runs the pointer sometimes lost its native hover and pressed states between screenshot and trial. The unsuccessful runs and the successful capture are retained separately in the local worktree under `build/integration-verification/`.

In a final back-to-back run, the unmodified original archive and the candidate each completed all 48 trials. All 33 fresh production images matched each other pixel for pixel. The only structured difference was the pointer hover flag during a keyboard Space press in Classic Dark. The button remained focused and pressed, and its paint matched. Against the committed package this candidate run reproduced the same four artwork differences.

## Promotion

Resolve the three sample conflicts with the content owner on a separate commit and exercise **Try Field Library** from a fresh profile. Rerun the complete desktop command and the Windows button checks, then submit the candidate and the rendered comparison for product visual approval. No shared branch or release has been updated.
