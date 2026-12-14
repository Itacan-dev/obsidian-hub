# Decisions for product review

The checked state is settled. A completed task has a **solid accent-filled rounded rectangle** and a completed step a **solid accent-filled circle**, each with a contrasting tick. Open faces have a neutral line and a transparent centre. The same default applies to the other genuine checkboxes below. No outline-only checked variant is proposed. All changes remain on hold.

## 1 · How should the two shapes be drawn?

**Today.** An approved native 16 px square sits alongside two 16 px Lucide icons for open and completed steps. Decision 18C specifically names those two icons. Chromium paints the parent differently from Hub. The visible Lucide circle measures about 14.7 px across, and the check inside is about 6.7 px wide.

**A · Shared face and check. Recommended.** Keep each native input, put one 16 px face in its 24 px target and use a 4 px radius or a circle. Use the same official Lucide Check path on both, inset in a 14 px viewport with a 3-unit stroke on the 24-unit viewBox. This gives roughly 11 px of tick width and a 1.75 px stroke. It brings the circle up to the parent’s apparent diameter and lets the theme own both colours. It replaces the native painting rule and the specific icon pair in 18C, so it needs approval.

**B · Retain the step icons.** Give the parent the same controlled square as A. Separately colour the circle and path of the existing circle-check. This preserves the named icons and a quieter step, but keeps two drawing paths, a smaller tick and a dependency on the internals of that SVG.

**Affects** every executing task, draft, Plan completion row and the shared control owner. See the “Two step drawings” comparison.

## 2 · How close should the step text sit?

**Today.** Both compact lists place the parent centre at x20 and first step centre at x40 relative to each row. Hub starts the child text at x56. Standalone starts it at x60. The 8 px gap after a 24 px target leaves 12 visible pixels after a centred 16 px face.

**A · Restore the 8 px visible gap. Recommended.** Set only the executing step label gap to 4 px. The text begins at x56, as in Hub, with slightly more wrapping room. Some line breaks can change. Keep the approved parent title track at x40, indent at 20, and the editor’s reserved command slots.

**B · Keep x60.** Preserve existing wraps and give targets the same grid gap as parent controls. The child looks more detached from the text. Both options retain the first-line correction and the 24 px hit region.

**Affects** executing steps on dashboards, the desk and expanded Plan. The Add/Edit grid already has its own 4 px gaps. Its textarea adds internal padding. See “Step spacing”.

## 3 · What size should ordinary form checkboxes use?

**Today.** All day and the Files preview preference render a 13 px native face in a 24 px target here. Roadmap uses the same base. Smaller native controls receive a different corner and tick treatment.

**A · Use the 16 px rounded square. Recommended.** Reuse the task face in each genuine boolean field. Keep the same overall space and the existing label position. This increases the visible face by 3 px and gives each tick enough room. It gives a preference the same visual weight as a task.

**B · Use a 14 px field variant.** Keep ordinary fields quieter with a 3 px radius. The control will need a second size calibration and a smaller tick. The target stays 24 px in either case.

**Affects** Calendar, Settings, developer examples and dormant Roadmap fields. The older Oath task control represents task completion and would use the task family. See “Preference size”.

## 4 · How should passive task identities communicate completion?

**Today.** Planner, Plan history, Add to Plan and Oath cards contain small decorative boxes. In Add to Plan the selected open task still has an empty box because it is unfinished. The row carries membership separately. Unknown completion can also look open. A filled square could read like an invitation to complete the task.

**A · Distinguish status from action. Recommended.** Replace the small box on these passive identities with the existing task object symbol in the same slot. Retain the Open, Completed or Completion unknown wording where present and make it accessible. A candidate already filtered to open tasks needs only the task symbol, route and membership feedback. This removes a false affordance, but loses some at-a-glance completion contrast. This is a proposed exception to using a checkbox silhouette for task status.

**B · Use small, inert completion faces.** A completed identity gets a filled square and contrasting check. An open identity has the neutral outline. Use a distinct unknown symbol and accessible wording. This makes status easy to scan, with a higher risk of mistaking the marker for a second control. Do not equate selected with completed.

**Affects** all consumers of `planItem`, including source buttons, review and disabled rows. Keep one button where there is one today, with the same selection, open and permission behaviour. No new inline completion in Planner. See “Plan selection”.

## 5 · Should a rendered Markdown marker use the same face?

**Today.** Live Preview alone draws a square. Its font tick touches the edge, and the checked and empty boxes sit at different heights. The approved editor contract keeps this marker inert. Read, Edit and the active Live Preview line already show source brackets.

**A · Share the paint at prose scale. Recommended.** Keep the .92em inline marker, 3 px corners and source spacing. Use the filled checked square and shared tick. It reconciles the two baselines and keeps the editor footprint. Some readers may expect a clickable task, so retain the text cursor, no hover treatment and source reveal.

**B · Show literal brackets in Live Preview too.** This makes editability clear and avoids mimicking a control, but removes an approved visual cue and changes line lengths. It would require a separate DD-4 amendment.

**Affects** inactive parsed task markers in every Live Preview pane, including nested, numbered and quoted lists. Both choices leave all source, Read, stored capture and Progress rendering alone. A new task-list extension or interactive checklist would be a different feature. See “Markdown”.

## 6 · What should happen where the title cannot fit beside the target?

**Today.** Under 10rem of task content width, standalone deliberately puts the title under the controls. At a 170 px rail with Extra large text, the measured row was 105 px wide. Keeping both controls beside that title would leave about 33 px for words.

**A · Retain the stacked exception. Recommended.** Preserve the compact top control row, full-width title below and reduced step indent. This protects reading space, the companion command and the hit targets. It is the one proposed exception to first-line alignment for an adjacent task title. It does not change checkbox paint.

**B · Keep the check beside the first line.** Keep the full 24 px check column and move the information command to another line. This preserves the pairing, at the cost of much narrower text, a taller row and changed placement of a neighbouring command.

**Affects** the narrowest desk rail and any task face crossing that local threshold. Normal wrapping, a long date and multiple lines of step text do not justify this exception. See “Minimum rail”.

## 7 · How should the filled control remain legible on changing surfaces?

**Today.** The default Dark purple has 4.79:1 against its white tick but only 2.79:1 against a hovered task row. Applying the existing pending opacity to the new Light face reduces its tick to about 2.42:1. Hovering an open step currently turns it accent-coloured.

**A · Preserve the chosen accent and add a local edge where needed. Recommended.** Keep full opacity. Use a 1 px inset accent-indicator edge for the low-contrast Dark default pair. The fill remains solid. Darken or lighten the neutral outline on open hover, use the paired hover fill on checked hover, retain that response while held and keep focus independent. This matches the product colour and leaves row hover intact. The fine perimeter is visible in Dark.

**B · Use a separately calibrated checkbox fill.** Choose the nearest approved accent shade passing against each supported surface and pair it with a verified tick. A single-colour edge looks simpler but can diverge from other actions and adds a colour to maintain per affected theme. Both options must preserve readable states during pending and disabled intervals.

**Affects** every checked face, including any adopted passive markers. See “Contrast and interaction”. The thinner edge is a paint choice, never a substitute for the solid interior.

## 8 · May system colours replace the product accent in forced colours?

**Today.** Native faces follow the platform. Standalone’s custom step changes its outline to system colours. An author-defined fill can disappear when the system overrides backgrounds.

**A · Use the user’s system palette. Recommended exception.** Draw a solid Highlight face with HighlightText tick and CanvasText open edge. Retain both shapes, use a separate visible focus outline and indicate unavailability with system text or edge treatment. This respects the selected contrast scheme. Its hue can differ from the Itacan accent. Verify on Windows before accepting it.

**B · Delegate the face to the native checkbox in forced colours.** Platform rendering reduces custom high-contrast CSS. The step may become square and the fill, tick and disabled appearance would be platform-controlled. That additional shape exception would apply only in this mode.

**Affects** actual form controls and any retained visual markers in forced colours. Native fallback cannot turn inert content into an input. No exception is proposed for ordinary Classic themes, custom accents, disabled or pending checked faces.

The recommended choices are **1A through 8A**. Approving this review would settle the scope for a later implementation. No option is applied to the application here.
