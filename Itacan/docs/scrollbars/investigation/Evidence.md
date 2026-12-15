# Evidence and reproduction

[Investigation](README.md) · [Interactive review](Review.html) · [Findings](Findings.md)

## Scope and provenance

The ordinary Work/Itacan checkout on `main` supplied the working source at `dd0219bc6df559f43a6af9b90f282a86a6a7927f`. [AGENTS.md](../../../AGENTS.md) governs standalone work. [Project metadata](../../../../Projects/Itacan/Meta/AGENTS.md) contained only TODO. The review follows the [checkbox investigation](../../checkboxes/investigation/README.md), [compact Plan run](../../compact-plan-investigation/Run.md) and [registry format](../../ui-conventions.md#L188). [Design ownership](../../design-system.md#governing-rules), [manual adjustments](../../ui.md), prior approvals linked in the inventory and the current renderer take precedence over old screenshots. The prototype was read only as design context.

No production file, user library, development profile, installed dependency or built application was used as a write target. No Obsidian launch or prototype edit. The scripts use Node 24.22.1, the existing Playwright Core and esbuild packages and the installed Electron binary. Fresh profiles, the generated app bundle and fixtures live under the system temporary directory and are removed after the process closes. The code only adds investigation material here. No installation, app build replacement, general regression suite, branch switch, stage, commit, push or merge.

The starting tree already included the following files. The hashes provide a check against accidental edits.

| Existing path relative to Itacan | SHA-256 |
| --- | --- |
| `renderer/home/home.css` | `30B14DC36D99DF92D93097D0742E0DE6600B2ABF5DC2527998C72BF7046F1FEF` |
| `renderer/plan/plan.css` | `F1F2DFD6D23BBB59337B48D2CB2ADD2C48F938402D81B7AFFD1895C8DD62726E` |
| `renderer/ui/shared.css` | `93EF575A32824F106D4FB6EC81FD2E1223DA98926BA2430F9EFE49A845D01524` |
| `docs/phase-7/implementation-7-3/light-location.png` | `8D7899B2E9C813D20C21A5798587F6CD2229AEDBF20AA66772A62C606651578D` |
| `scripts/demo-library.cjs`, untracked | `C44B9760D0AC2D34BF69D8A4A0D5B821A35F23C649566DB3376A539CFD154E42` |
| `scripts/demo-media.py`, untracked | `10471D89F2C53F190FBFEAF804482C15957262286B46F119D50F5AB79D0242C4` |

## What was measured

- [Renderer source index](evidence/sources.json) · Hashes and numbered discovery hits for authored renderer files. The search covers both orders of axis overflow, gutters, position reads and writes, textareas and popovers. It includes clipping and other false positives deliberately. Reviewed call sites, approval records and retained tests identify which ones are live. Vendor styles and compiled output are outside this index. The three inventory documents identify the actual boundaries.
- [Native part probe](probe.mjs) · [Data](evidence/native.json) · [Reference image](evidence/normal.png). Offscreen, nonfocusable Electron window with synthetic blocks. Read the initial, toggle, short, both and fractional arrays as vertical gutter, horizontal gutter, scrollTop, scrollLeft in CSS px. The lower row compares a 25 px port, an unspecified thickness, a vertical selector and horizontal travel. `rows` contains sampled red-channel values, 0 black through 255 white, across the lane, plus top cap rows. The `left` field is client width. The vertical sampling line follows the thumb for the outside and beyond frames. The horizontal frame's vertical scan can miss the moved vertical thumb. `extent` counts pixels under 250 at one x and does not measure forced-colour geometry. The long one-second fade exaggerates interpolation for measurement. A 1.25 CSS zoom sample is not a physical display-scale test.
- [Home driver](home.mjs) · [Measurements](evidence/home.json). Uses the existing bundle recipe redirected to temporary output, omitting unused examples and PDF assets. No renderer source hooks. A disposable library holds fifteen invented tasks with deadlines, eleven active Plan entries and a note, with a controlled start at 09:00 local on 15 December 2026. Browser appearance attributes, viewport size and trial CSS change only in this process. The trial forces rest, visible, hover and held appearance to compare the same content. It does not implement a production interaction controller. Rectangles are x, y, width, height. `end` is the first sample's distance to the panel's outer edge, `inner` the list-to-inner-frame distance, `gutter` the combined inline difference, `x/y` the available travel and `hit` an element stack at one lane point. `dynamic` removes and restores DOM rows in the disposable renderer. The production library and domain are untouched.
- The Home launch intercepts show, focus and fullscreen requests and disables focus. The first calibration reported a visible window flag despite the show guard. The retained run adds opacity zero and skip-taskbar. Its runtime record shows visible true, focused false, focusable false and opacity zero. The native and viewer experiments use offscreen windows. Earlier capture attempts timed out or returned an offscreen capture error. The retained probe uses offscreen Playwright screenshots. These runs do not establish native foreground focus or assistive-technology behavior.
- [Viewer and data checks](verify.mjs) · [Results](evidence/verification.json) · [Overview](evidence/viewer.png) · [Entry](evidence/visible.png) · [Hover](evidence/over.png) · [Held](evidence/grab.png). A separate offline viewer session checks four viewport widths, both themes, six state choices, sixteen screenshot selections, two placements, short lists, actual pixel widths and colour order, drag, keyboard scrolling, nested movement, horizontal travel and emulated media. It also compares the Home samples, validates the referenced local file paths and source line bounds, and computes opaque colour pairs in the engine from [themes.css](../../../renderer/ui/themes.css). The viewer uses simplified sample markup, no live record commands and no real OS adapter. System mode shows the browser's own behavior. The capture chooser below the examples provides the measured Windows counterpart.
- A separate read-only Windows query used `[Windows.UI.ViewManagement.UISettings,Windows.UI.ViewManagement,ContentType=WindowsRuntime]::new()` and read `AutoHideScrollBars` and `ScrollBarSize.Width`. It returned true and 17 on 10.0.26300.0. No preference was changed. The [platform analysis](Findings.md#platforms-and-accessibility) links the documented API. Accessibility checks use WCAG as design guidance. This package makes no conformance claim.

## Reproduction from Itacan

These commands regenerate the evidence in this folder with existing checkout dependencies. Use a separate output directory as the first argument of each script to preserve the recorded results. The verifier always checks the evidence located beside the review and writes its own output to the chosen directory. To validate a fresh matched set, keep it beside its corresponding local review.

```powershell
node docs/scrollbars/investigation/probe.mjs
node docs/scrollbars/investigation/home.mjs
node docs/scrollbars/investigation/verify.mjs docs/scrollbars/investigation/evidence --preview
```

The numeric UI assertions are Windows references for the reported engine, scale and input. Requalify them on another runtime. A different width, CSS edit or system setting can legitimately change the samples. The test does not approve any product choice. [Batch plan and remaining physical checks](Plan.md#verification-matrix)
