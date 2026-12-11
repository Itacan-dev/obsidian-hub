# Standalone renderer evidence

These are current production views of a disposable Forest survey library. Each run used the same local build, its own temporary library and Electron profile, and the real desktop renderer offline. The [desktop helper](../../phase-7/implementation-7-5/refinement/desktop.mjs) fixes the clock at 10 December 2026, 10:00 local, opens the test library and uses English (US) browser controls. Only the Oath probe advances time. The [identity check](../../phase-4h/implementation-review/measure.mjs) checks the application path, zoom and served bytes against the build. Each JSON includes the SHA-256 values and Electron version. No UI style, template or product source was changed.

The default is 1440 × 940 CSS px, 100% zoom, device scale factor 1, Standard text and Comfortable density. The constrained check uses 620 × 710 with Extra large text. Separate captures probe Compact density, the keyboard half rail, the minimum rail and the return to desktop width. The JSON gives the actual viewport, text and density at capture time. The [fixture](fixture.mjs) supplies the same anchor tasks plus related edge cases. Task order comes from the application.

## Evidence index

Each capture key has a corresponding PNG, for example [light-home](light-home.png) and [dark-home](dark-home.png). A box is [left, top, width, height] in CSS px relative to the captured component. Fractional bounds round to the enclosing pixel for screenshots. Some boxes are offscreen within a scrolling container. Read dimensions from open disclosures. A collapsed subtree can still have descendant measurements in Chromium. A screenshot preserves the real clipping and any adjacent UI visible inside the captured rectangle. In particular use the desk panel shots to judge the visible scroll region.

| Probe | Light | Dark | Examples |
|---|---|---|---|
| rows | [JSON](light-rows.json) | [JSON](dark-rows.json) | [Home](light-home.png), [open description and steps](dark-home-steps.png), [expanded](light-home-expanded.png), [tail](dark-home-tail.png), [Project](light-project.png), [Research](dark-resource-expanded.png), [desk](light-desk.png), [Workspace](dark-workspace-groups.png), [Due date](light-due-groups.png) |
| empty | [JSON](light-empty.json) | [JSON](dark-empty.json) | [All completed](light-all-completed.png), [disclosed](dark-only-completed.png), [empty Resource](light-empty.png) |
| pointer | [JSON](light-pointer.json) | [JSON](dark-pointer.json) | [Native hover](light-pointer-check.png), [title hover](dark-pointer-title.png), [keyboard focus](light-key-check.png), [step hover](light-pointer-step.png) |
| editors | [JSON](light-editors.json) | [JSON](dark-editors.json) | [Add](light-add.png), [Edit](dark-edit-steps.png), [importance](light-importance.png), [date](dark-dates.png), [description](light-description.png), [repeat](dark-configured-repeat.png), [constrained](light-date-constrained.png) |
| plans | [JSON](light-plans.json) | [JSON](dark-plans.json) | [Compact](dark-plan.png), [expanded](light-plan-expanded.png), [Planner](light-planner.png), [picker](dark-add-to-plan.png), [Oath](light-make-oath.png), [review](dark-review-oath.png), [Oath tasks](light-oath-tasks.png) |
| behavior | [JSON](light-behavior.json) | [JSON](dark-behavior.json) | [Uncommitted](light-draft.png), [saved and reloaded](dark-saved.png), [completed](light-saved-done.png), [step completion](dark-step-focus.png), [attachment](light-attached.png) |
| narrow | [JSON](light-narrow.json) | [JSON](dark-narrow.json) | [Long title](light-long.png), [focused location](dark-long-location.png), [date stack](light-dates-home.png), [desk](dark-desk-narrow.png), [half](light-half-first.png), [minimum](dark-minimum-first.png), [Standard](light-minimum-standard.png) |

## Findings from direct interaction

- The pointer probe records actual hover or keyboard focus before and after each capture. It uses Electron's native page capture to keep the hovered target under the pointer. The keyboard ring was checked separately. Native checkbox paint can differ with platform and scale. The picker disables the already included item's enclosing command. Its drawn status marker is distinct from a native disabled input.
- Space completed a step, retained focus and changed the count from 1 to 2 of 3. Clicking reopened it. Alt+Up moved a step, its text was edited and a new trial step added then removed before Save. The final order and text were read back. Description and step disclosure survived panel mode changes. The compact and expanded scroll positions returned to 77 and 47 px independently.
- On Archive field notes, choosing Should do affected the draft immediately. The store and panel remained unchanged through Cancel. Saving Should do and then Must do produced matching 3 × 32 px bars in the panel. Must do remained after renderer reload, completion and reopening. Completion moved keyboard focus to the closed Completed summary. No missing committed indicator was reproduced here.
- Shift+F10 offered Add to plan, Relink source, Edit and Delete. Escape restored title focus. The editor changed a location and removed then restored a due date. A folder opened Fieldwork. The attached Methods.md file opened from Research/Papers under the Forest survey workspace. Reopening and completing the fortnightly task again reused its 1 January 2027 successor.
- Planner accepted a selected task and removed it again. Delete task was absent for the bound task before and after the time Oath was fulfilled while continuing. The editor retained stationary header and footer during the constrained date check. These focused probes do not cover every permission, failure or recovery path. No spoken assistive technology output was tested.

## Narrow rail defect

At 620 × 710 with Extra large text the full 384 px task panel had 343 px rows and no lateral list overflow. The long title wrapped to a 170.52 px row and its breadcrumb was ellipsized. Left arrow reduced the workspace rail to 204 px. The first title then received **2 px** of width and its row was 559.64 px high. A real divider drag to the 170 px minimum left a 146 px panel, 120 × 67.70 px list, 105 px rows and 26 px horizontal list overflow. The description command extended from x50 to x74 relative to the row. The date began at x63.16. The long row reached 1918.33 px.

The collision persisted at 1440 × 940 with Standard text and the same 170 px rail. The first row was 469.23 px high. At the desktop keyboard half width of 282 px, its title received 58.34 px and the list had no horizontal overflow. These samples bound the issue without specifying a future breakpoint.

## Reproduction

With the same production build available, run `node docs/tasks-refinement/standalone/review.mjs rows light` from Itacan. Replace `rows` with a probe from the table and `light` with `dark` as required. This rewrites that probe's evidence. Run sequentially to preserve window focus. See [driver](review.mjs), [interaction checks](interactions.mjs) and [measurement reader](measure.mjs).
