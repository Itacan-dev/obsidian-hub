# T3 · Task editor and reusable date and time fields

**Final Product approval · 12 December 2026.** Product reviewed all ten requested screenshots and approved the implementation, presentation and reported verification at `bc764d4`. Retain the 32 px command minimum and all [final T3 calibration](../decisions.md). The report below preserves the evidence and recommendation at the time of review.

## Original implementation review

**Ready for Product review · 12 December 2026.** Product approved the nine T2 review captures and the final calibration at `d0176cd`. The [T2 approval](../t2/README.md) is recorded in `f01e6df`. T3 implementation `41ecf24b6726365afe38e25fee192ed1d45ef8e6` has renderer tree `4f55e520de37980660d3886607ba96077bd24162`. [Product register](../decisions.md) · [Conventions](../../ui-conventions.md) · [Adjustment guide](../../ui.md#adjust-destination-windows-and-the-live-task-editor) · [All captures, records and drivers](gallery.md)

**Recommendation for 40B.** Retain 32 px for the four property commands. It saves 16 px in the same window and preserves the 13 px semibold captions, 16 px property glyphs, configured marks, disclosure arrows, equal footer buttons and native input height. This calibration awaits Product approval. No native picker substitution or additional product decision was needed for 41D.

## Review set

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Empty Add at 32 px | [Add](light-add.png) | [Add](dark-add.png) |
| Same form at 36 px | [Comparison](light-trial-36.png) | [Comparison](dark-trial-36.png) |
| Edit with completed and open steps | [Rest](light-rest.png) · [Hover](light-step-hover.png) | [Rest](dark-rest.png) · [Keyboard](dark-step-key.png) |
| Live title and steps | [Wrapped title](light-title.png) · [New step](light-step-new.png) | [Wrapped title](dark-title.png) · [New step](dark-step-new.png) |
| Location and drafting order | [Attached file](light-attached.png) · [Before title](light-before-title.png) | [Root](dark-root.png) · [Before title](dark-before-title.png) |
| Native pair | [Empty](light-empty-start.png) · [Date only](light-date-only.png) · [Both](light-start.png) | [Empty](dark-empty-start.png) · [Date only](dark-date-only.png) · [Both](dark-start.png) |
| Quiet removal | [Hover](light-remove-hover.png) · [Time removed](light-time-removed.png) | [Focus](dark-remove-key.png) · [Date removed](dark-date-removed.png) |
| Constrained editor | [Top](light-long-top.png) · [Invalid step](light-long-invalid.png) | [Middle](dark-long-middle.png) · [Stacked fields](dark-long-dates.png) |
| Conversion | [Quick Add](light-quick-task.png) · [Inbox](light-inbox-task.png) | [Quick Add](dark-quick-task.png) · [Inbox](dark-inbox-task.png) |
| Commitments | [Active Plan](light-edit-planned.png) · [Oath](light-oath-editor.png) | [Active Plan](dark-edit-in-plan.png) |

## Editor and geometry

[task-editor.js](../../../renderer/tasks/task-editor.js) keeps the single temporary task and uses [task-face.js](../../../renderer/tasks/task-face.js) for the title row, marks, dates, description, route, checklist and step construction. Its existing dialog and commands still own validation, submission, deletion confirmation and retry. The domain, storage, Calendar, capture, Plan, Oath, Files, dependencies, launcher and build configuration are unchanged.

| Standard, Comfortable | Observed geometry in CSS pixels |
| --- | --- |
| T2 reference | [Blank Add](light-prior-36.png) measured 560 × 450 with four 36 px commands. [Original pair](light-prior-pair.png) |
| T3 matched comparison | 560 × 444 at 36 px and 560 × 428 at 32 px. The other 6 px relative to T2 came from making the title textarea a block, which removed the inline baseline space. Both footer buttons stayed 85.89 × 36. |
| Edit and title | 560 × 561.56 with three steps. The 44 px icon, 1 px card frame, 8 px radius and 8 × 12 px insets remain. Body text begins 41 px from the row edge in an ordinary task and in the resting and focused editor. The title grew from 24 to 42.59 px on wrapping. |
| Step controls | Reorder and removal own permanent grid tracks with 4 px gaps. Each native step target measures 24 × 24 with a 16 px official circle or circle-check. Hover and keyboard reveal moved no checkbox or text box. The parent stays square. |
| Long Edit, 440 × 580, Compact, Extra large | Twelve steps and an open Due pair formed 1,129 px of content in a 317.95 px body. Scroll moved from 0 to 811. Header bounds stayed at 70.50–114.50 and footer at 469.45–519.50. Three footer actions each measured 117 px wide. No secondary scroller or horizontal body overflow. |

- **20B and 42B.** Fine hover, keyboard focus inside a step and active drag reveal the commands. Touch emulation exposed all actions. The live textarea stayed separate from its checkbox. Pointer drag, Alt+Down, Alt+Home, Space, removal focus on the next step or Add step, and Enter within step text passed. Surviving IDs and order matched the stored task. The new completed step retained its literal line break, two rendered lines and strike-through in [Home](light-read-home.png), [desk](light-read-desk.png) and [expanded Plan](light-read-plan.png). The longer neighboring step still wraps naturally. Executing rows expose no management commands.
- **35A–38A and 43A.** The same live textarea retained its selection during focus changes, accepted a composition replacement and wrapped as text was inserted. Title Enter followed the existing submission path. The empty title allowed the [entire draft](light-before-title.png) before validation. A blank step hidden by disclosure reopened and received visible focus. Escape from [Delete task](light-confirm.png) restored the trigger, then Escape discarded the editor. [Layout measurements](light-layout.json) · [Step identities](light-steps.json)
- **39A.** The folder route is the picker command. [Pointer emphasis](light-route-hover.png), the full [keyboard route](light-route-key.png), action description and dialog semantics preserve the destination. Both workspace roots saved with an empty relative location. The attachment saved `Projects/Forest survey` as owner and `Resources/Research/Papers/Methods.md` as location. Detaching the folder disclosed [Location unavailable](light-missing.png). Cancelling replacement preserved the missing record. Saving a new Project root repaired it and left the separate Resource task unchanged. [Location record](light-location.json)
- **Importance and description.** The three choices were equal within subpixel rounding. [None](light-importance-none.png), [Should do](light-importance-should.png) and [Must do](light-importance-must.png) changed the live stripe, including inside the Plan editor. The existing [inline description](light-description.png) disappeared when [emptied](light-description-empty.png). The four property commands remain the entire set under 49D.

## Native controls and responsive proof

The prototype places a picker on the left and removal on the right. The [T2 capability probe](light-probe.json) tested Chromium's original target, a temporary leading target, Alt+Down and `showPicker()` on real date and time inputs before implementation. Both native popups opened. The [shared owner](../../../renderer/ui/field.js) therefore keeps Chromium's segmented control and real picker target under a decorative Lucide glyph. A separate named button outside the label handles removal. Only task Start and Due use it. [Manual controls](../../ui.md#adjust-native-date-and-time-fields)

- The leading targets and Alt+Down opened both pickers in each theme. Escape dismissed each without closing the property. Native selection changed 11 to 12 December and 14:20 to 15:20 in the Light run. Subsequent keyboard edits changed the focused segment again. [Picker values](light-dates.json) · [Activation, hover, keyboard and disabled styles](dark-fields.json)
- Time removal preserved its date. Date removal cleared and disabled the clock. Focus returned to the affected input without opening a picker, submitting or writing. Incomplete native dates and times blocked submission and reopened their hidden property. A later Start day and reversed same-day times both failed the existing ordering check. [Incomplete date](light-incomplete-date.png) · [Incomplete time](dark-incomplete-time.png) · [Ordering](light-reversed.png)
- Two edge cases surfaced during review. A time removed while its date was incomplete initially left a stale time in the live face. The pair now updates the clock independently while retaining the last valid date. Chromium can also skip an input event when deleting the last segment because both partial and empty states expose an empty value. The field checks for a missed validity transition on keyup. [Keyboard deletion](light-native.json) cleared the last time segment, then a date with its time, and verified the saved endpoints.
- The [segment check](light-inspect.json) measured the native editor viewport and actual segment width through Chromium's inspection protocol. All 42 empty/populated pair cases fit across seven widths and three text sizes. A forced two-column trial at 441 px with Extra large text left 90 px for a date needing 105.61 px empty or 96.33 px populated. The last digit clipped even though the input reported no overflow. [Forced](light-inspect-base.png) · [Restored](light-inspect-tight.png)

| Viewport width | Standard, Comfortable | Large, Compact | Extra large, Comfortable |
| --- | --- | --- | --- |
| 440 px | Stack | Stack | Stack |
| 441 px | Pair | Stack | Stack |
| 460 and 480 px | Pair | Pair | Stack |
| 500, 532 and 620 px | Pair | Pair | Pair |

The 440 px rule stays in force. A 10.25 em minimum per column lets enlarged segments stack sooner. At 441 px Standard the empty date needs 84.67 of 90 px. Stacking at Extra large gives it 258 px.

**Reversible adjustments.** [Card trial](light-trial-card.png) changed horizontal inset 12 → 20, property gap 8 → 16, title inset 4 → 8 and step gap 4 → 8. The aligned text origin held. [Field trial](light-trial-fields.png) changed height 36 → 44, inset 4 → 6, icon gap 4 → 8, both targets 24 → 28, leading glyph 16 → 18 and trailing glyph 14 → 16. At 231.5 px per field the value space moved from 165.5 to 145.5 px. Removing the overrides recovered the original measurements for the card, fields, 36 px comparison and responsive trial.

## Submission, permissions and regression controls

- [Draft and disk record](light-draft.json). Property edits and validation left tasks unchanged. A one-shot failure on the disposable work file replacement retained the [draft and error](light-retry.png). Retrying with a repeated click created one task. The [Calendar](light-calendar.png) showed both times. Editing through Calendar removed the clock, Due and description while retaining Future eligibility. Removing Start moved the task to Open and removed its last event. [Double Save and session change](light-session.json) counted one work file replacement for two Save clicks. Switching the real library session under a stale editor blocked submission into both libraries. The inherited message refers to reopening the document. [Capture record](dark-entry.json) verified that Quick Add and single-item Inbox conversion retained the source on Cancel and consumed it once on success.
- [Plan and Oath](light-plan.json). The active and fulfilled-but-continuing Oath editor omitted Delete. Direct delete and out-of-scope writes were denied in both states. Mixed executing Plan, passive Planner, Add to Plan, Oath selection, historical and scheduled occurrences retained the T2 distinctions. [Host checks](light-hosts.json) exercised Home, Project, Resource, desk and attached Files.
- Of 23 same-name T2/T3 captures, **21 matched byte for byte**. [Planned-task Edit](light-edit-planned.png) changed as intended. The [Files](light-host-files.png) comparison with [T2](../t2/light-host-files.png) differed only in 180 pixels within the created and modified timestamps, x 684–830 and y 95–103. Each run creates fresh files. The mixed Plan title offset remains a non-blocking T2 observation.

## Reproduction and limits

The production build passed. All 87 domain tests and 120 laboratory appearance combinations passed. The [driver](review.mjs) used real Electron 45.4.1 offline with disposable profiles and [libraries](../standalone/fixture.mjs), fixed initially at 10 December 2026, 10:00 local. Nineteen final runs produced 147 PNGs including reversible trials. Two further captures belong to the separate pre-change [probe](probe.mjs). Its served assets matched the retained T2 record. All final records matched the built files by SHA-256.

| File | Final build |
| --- | --- |
| `app.js` | `bfdfe10ee811f2933d58ce205f222374e806a04b9ea91a7b72e318b1a71500c0` |
| `app.css` | `4a5c09faa5266e9fa5dccb6d72a5b843e7daa95ef371004245d67b8aee8cf29a` |
| `index.html` | `d5876568b475f538d613a92bc12900973b5aed8310280ec9b20cd9d09c8fe522` |

Run from the ordinary Itacan checkout. The probe belongs only to the pre-T3 build. Rerunning the checks regenerates the corresponding evidence.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
foreach ($scheme in 'light','dark') {
  foreach ($mode in 'fields','dates','native','steps','draft','entry','layout') {
    node docs/tasks-refinement/t3/review.mjs $mode $scheme
    if ($LASTEXITCODE -ne 0) { throw "Renderer check failed for $mode $scheme" }
  }
}
foreach ($mode in 'inspect','location','session','plan','hosts') {
  node docs/tasks-refinement/t3/review.mjs $mode light
  if ($LASTEXITCODE -ne 0) { throw "Renderer check failed for $mode" }
}
```

Chromium controls locale, segment order and popup appearance. The tested Windows renderer showed month/day/year and a 12-hour clock. The stored values retain the application's existing date and time representation. Popup activation was verified through `:open`, Escape and selected values. The renderer captures show field states, without the separate native popup. Other locales, scale factors, physical touch, physical IME hardware, high contrast and spoken Narrator output remain unverified. Touch and composition were emulated.

[Earlier evidence and qualifications](../t2/README.md#qualifications-and-stop) remain applicable. Navigation position, scoped search, navigation close, intermittent Project reordering and the intermittent compact Plan completion timeout remain open. No comprehensive desktop or everyday launcher rerun. Main remains at `48abb3f`. T3 stops for Product review before consolidation, publication or Phase 8.
