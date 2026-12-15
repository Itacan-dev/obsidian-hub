# Compact Home Plan · production review

**15 December 2026 · local working tree**  
[Open the screenshot gallery](Review.html) · [Full Home](evidence/home-full.png) · [Product decisions](decisions.md) · [Measurements](evidence/measurements.json) · [Regression results and bundle hashes](evidence/regressions.json)

**CP-01 B** reserves “See upcoming plans” for a strictly later start today. **CP-02 A** leaves only “Nothing else scheduled today” after the last finished preview closes. Tomorrow’s bookings change neither the open day nor the earlier-only day. The header keeps + and Expand. The expanded browser retains Planner.

## What to inspect

| Scenario | Production captures | Verified behavior |
| --- | --- | --- |
| Active | [With note](evidence/mixed.png) · [Without](evidence/no-note.png) · [Tasks](evidence/tasks.png) · [Note alone](evidence/note-only.png) | One keyed article, optional centered note and one ordered enclosure. No empty frame or heading row. An ordinary cleared Plan keeps Edit and Finish. |
| Open | [No bookings](evidence/open.png) · [Tomorrow booked](evidence/open-tomorrow.png) | Same centered invitation and command order. No footer area. Rapid activation of both entry points made one provisional record and one dialog. Escape abandoned the record and restored the invitation. |
| Later today | [14:30](evidence/next.png) · [Between Plans](evidence/between.png) · [At rollover](evidence/rollover.png) | The earliest eligible start wins. Left edge, center and right edge selected the exact appointment with no change to the work data. The 13:00 booking appeared after midnight. |
| Finished | [Preview](evidence/preview.png) · [After Hide](evidence/after.png) · [With tomorrow booked](evidence/after-tomorrow.png) | Both explicit finishes offered a report in this fixture. Tasks stayed open. After the last Hide there was no hint, icon, footer divider, extra command or tab stop. Both history keys remained reachable on expansion. |
| Commands | [Edit](evidence/edit.png) · [Expanded](evidence/expanded.png) · [Travel](evidence/zone.png) · [Recorded date](evidence/zone-destination.png) | Edit opened the exact interval with the time editor closed. Occupied + made a local draft. Confirmed deletion offered no Finish report. A Tokyo start on 17 December opened on that date while Home showed 16:30 CET on 16 December. |
| Access | [Oath](evidence/protected.png) · [Missing file](evidence/missing.png) · [Read failure](evidence/unavailable.png) | Timing-only access disabled Edit. Finish stayed disabled through fulfillment and Continue. Release activated the deferred Plan. A failed read removed all schedule claims and suppressed creation until recovery. |
| Input | [Replaced checkbox](evidence/checked.png) · [Focused route](evidence/route-focus.png) · [Handoff](evidence/handoff.png) | Space, pending repeat suppression, replacement, reload, reopen and rollback retained checkbox behavior. The full route remained available on keyboard focus. Stale invitation, same-ID reschedule, cancellation, stale Edit, held Finish, stale Hide and an expired picker target did not act on successors. |

### Measured layout

The [1440 × 980 viewport](evidence/home.png) and [full 1440 × 1460 Home](evidence/home-full.png) show the same upper row with Calendar and Tasks. Electron 45.4.1 used en-GB, Europe/Stockholm, a device scale of 1 and CSS-pixel PNGs. Positions below come from DOM rectangles and first text ranges in the built app. Fractional panel edges can add a pixel to the raster crop.

| Window and settings | Panel in CSS px | Result |
| --- | --- | --- |
| 1440 × 980 · Standard · Comfortable | 445.67 × 376 | Four complete mixed rows with a short note and five without. All title and secondary starts at x60. The largest symbol-to-first-line center difference was 0.66 px before and after task replacement. [Light theme](evidence/light.png) |
| 1771 × 1080 · Standard · Comfortable | 556 × 376 | Same four and five complete rows, x60 and 0.66 px maximum. [Four](evidence/wide.png) · [Five](evidence/wide-five.png) |
| 1440 × 980 · Standard · Compact | 447.67 × 376 | Five full task rows. Density changes the existing dashboard gaps and adds 2 px to this panel’s width. |
| 1070 × 810 · Extra large · Comfortable | 325.83 × 376 | Three complete rows and a wrapped note. The body scrolls to the fourth row. Balanced 15 px gutters move the common text start to x75. Maximum offset 0.35 px. [Narrow](evidence/narrow.png) |
| 1070 × 810 · Extra large · Compact | 327.83 × 376 | A long note and 15 entries occupied 1555 px in a 267 px viewport. Scrolling 1288 px revealed the last row with the footer stationary. [Top](evidence/long.png) · [End](evidence/long-end.png) |

No horizontal body overflow occurred in the measured captures. [Large text](evidence/large.png) reached a 1 px first-line difference. Edit and Finish each measured 103.2 × 36 px with an 8 px gap at the standard size. The upcoming action measured 415.67 × 36 px between 15 px panel insets. Both footerless states used all 309 px of body height. Reduced motion switches and an interrupted animated expansion preserved the same scroll position, removed both inert copies and left one live header. A changed interval reset the scroll position.

### Known issue

**Planner can lose keyboard focus during an in-dialog handoff.** The 08:05 transition occurred while a note write was held and two resume reads were queued. The original interval kept the revised note, the successor retained its own content and focus moved to the document body while Planner remained open. Closing Planner returned focus to +. The separate [Planner issue previously observed](../compact-plan-investigation/Review.md) is outside the compact change. No requested verification remained blocked.

## What changed

The baseline was `implementation/global-checkboxes` at `8ddb710fc42a902b3ca226883fd67f9a66440de4` in the ordinary `Work/Itacan` checkout. It already contained local checkbox and task association changes, Home collection and workspace refinements, commitment refresh handling, UI documentation, desktop test edits and untracked evidence and fixtures. These stayed in place. The [dated investigation](../compact-plan-investigation/Review.md), its [route audit](../compact-plan-investigation/routes.md) and its trial images remain separate. The captures here use the production build with no renderer overlay.

- [compact-state.js](../../renderer/plan/compact-state.js) projects one work revision from [work-operations.js](../../renderer/work-operations.js). [app.js](../../renderer/app.js) and [home.js](../../renderer/home/home.js) propagate failure and recovery. The existing day check rechecks the device clock at most 60 seconds apart while mounted, with work reads on change, due boundaries or recovery.
- [plan.js](../../renderer/plan/plan.js) owns header visibility, task replacement and expansion. [compact-panel.js](../../renderer/plan/compact-panel.js) owns the live guards, body, footer, overflow observation and focus return. [plan-actions.js](../../renderer/plan/plan-actions.js) shares the Finish confirmation. [plan-card.js](../../renderer/plan/plan-card.js) opts into compact source identities. [plan.css](../../renderer/plan/plan.css) scopes layout to compact execution. [Icon intents](../../renderer/ui/icon-names.mjs) and [roles](../../renderer/ui/elements.js) supply the new glyphs.
- [Registry](../ui-conventions.md) · [Adjustment guide](../ui.md#adjust-planner-and-the-regular-oath) · [Design ownership](../design-system.md) · [Verification index](../verification.md) · [Phase 5](../phase-5/decisions.md) · [C4](../phase-5/reconciliation/product-specification.md#c4-plan) · [Phase 6](../phase-6/plan-oath-lifecycle.md) · [T2](../tasks-refinement/decisions.md)
- [Domain tests](../../test/compact-plan.test.mjs) and [production desktop checks](../../test/compact-plan.desktop.mjs) cover the new behavior. Desktop, Plan/Oath, Calendar editor and checkbox tests follow the new entry points. Eleven desk, document, live editing and move tests now wait for Expand Plan on Home. The [optional launch helper](../../test/hidden-desktop.mjs) uses disposable profiles and leaves the shipped app untouched.

## Reproduction and results

Run from `Itacan` with the installed development dependencies. The checked desktop fixture uses the Stockholm civil clock. On Windows, use the canonical long temp directory for the process so the interrupted-writer fixtures compare the same filesystem paths. The original short path caused three timeouts. All three passed on the long path.

```powershell
$env:TEMP = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Temp'
$env:TMP = $env:TEMP
node scripts/build.mjs
node --test test/*.test.mjs
node test/compact-plan.desktop.mjs --evidence
```

**171/171 domain tests passed**, including eight compact cases. **18/18 compact desktop groups passed** with no page errors. The test uses a disposable library, the production preload and a controlled clock. The held and rejected writes act on the temporary work file. Time zone emulation affects the renderer. The native OS time zone stays unchanged. Omit `--evidence` to leave the retained measurements and screenshots alone.

**27/27 existing desktop runs passed** across 24 scripts. The [run list](evidence/regressions.json) records every argument and exit status, counting the four checkbox phases separately. It includes Plan/Oath Make and Review, commitments, Calendar agenda and editor, task associations, recovery, workspaces, design appearance, the component lab and all eleven updated Home readiness checks. The Calendar editor suite retains its existing in-memory editor invocation. The lab reported 120 appearance combinations.

To repeat a listed run, use `node --import ./test/hidden-desktop.mjs test/plan-oath.desktop.mjs` with the corresponding script and arguments. For `desktop.mjs` and `calendar-editor.desktop.mjs`, set `ITACAN_TEST_NATIVE=1` for that process only. F11 and Chromium’s native picker required a focusable window. Both ran with zero opacity. Other runs used hidden, non-focusable windows.
