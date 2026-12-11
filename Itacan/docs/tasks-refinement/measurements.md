# Measured differences · Tasks

[Discussion](decisions.md) · [Screenshots and findings](README.md) · [Hub measurements](prototype/light/observations.json) · [Hub enlarged](prototype/light-large/observations.json) · [Standalone rows](standalone/light-rows.json) · [Pointer](standalone/light-pointer.json) · [Narrow tests](standalone/light-narrow.json) · [Editor](standalone/light-editors.json) · [Plan](standalone/light-plans.json)

CSS pixels at 100%, 1440 × 940, Light unless identified. Hub uses the host's 16 px preference, Itacan uses Standard and Comfortable. Compare relative placement and like states. The two apps use different fonts, scrollbars, chrome, clocks and available height. Where possible the same task is shown in context. The matched In Plan comparison uses [this standalone run](standalone/light-in-plan.png), while the ordinary ungrouped measurements use [this one](standalone/light-home.png). A long description and open steps are independently variable. Coordinates start at the outer row edge unless indicated. Boxes below are observed, rounded to hundredths. A calculated lower bound or source value is identified separately.

## Check, title and importance

[Native Home comparison](comparisons/panels.png) · [5× pixel samples](comparisons/checks.png) · [Actual hover](prototype/light/check-hover.png) / [Itacan](standalone/light-pointer-check.png) · [Focus](prototype/light/check-focus.png) / [Itacan](standalone/light-key-check.png) · [Disabled reference](prototype/light/planner.png) / [picker](standalone/light-add-to-plan.png)

| Ordinary row | Hub | Itacan |
|---|---|---|
| Parent glyph / completion target | 16 × 16 / input 16 × 16. The surrounding row opens Edit. | 13 × 13 / 24 × 24 label. The title edits separately. A step's wrapping label includes its copy. |
| Marked and unmarked | Bar at x0 y8, 3 × 32, radius 2. Glyph x12 y16, title x40 y8. | Bar at x0 y8, 3 × 32, radius 2. Target x12 y8, glyph x17.5 y13.5, title x44 y8. |
| Visible gaps | 9 from bar end to glyph, 12 from glyph to title. | 9 from bar to target, 14.5 to glyph, 8 from target to title. |
| First line | Glyph center y24 vs title line center about y17. Hub effectively straddles title and route. | Glyph center y20 equals center of the 24 high first-line title button. Both apps top-anchor a long row. |
| Title | Host UI sans stack including system-ui / Segoe UI. 13.44 regular 400, line 18.144. Anchor title track 197.5. | Classic system-ui, Segoe UI, sans-serif. 14 regular 400, line 20.3. Anchor heading space 270, text button 163.92. |
| Title end | Deadline 105.16 wide, then 28 square info. The date is a different string from Itacan's example. | Button, 4 gap, 24 info, spare space, 8 gap to the separate date track. Deadline 78.66 wide. |
| Route and date | 10.56 / 15.84, chevron 10. Starts about 20.16 below title. | 12 / 16.8, chevron 9.59. Route begins 24 below title. A linked route consumes 24, an unlinked caption 16.8. Date text starts 2 below the title box top. |
| Title hover and focus | Hover can wash the row and accent the title. Keyboard title outline 2. | Light title hover #6540bd on #efebfa. Keyboard ring 2. No row-wide selection, target-specific hover. Completed copy is muted and struck. |

Both reserve the leading gutter even without a stripe. A step list does not stretch a bar past its cap. Hub's CSS cap is row height less 12, Itacan subtracts both list paddings. In [Research](prototype/light/resource.png) a root-level Hub Should mark measured 3 × 22.14. A 40 high Itacan title-only row could permit a 24 high mark by calculation. The sampled 40 high Project root row was **unmarked**. In the Itacan editor, a 4 px row inset and a stripe still using 8 px list padding can shift the stripe by 4 against the title. That is a geometry difference, independent of commit state.

| Light / Dark | Hub | Itacan |
|---|---|---|
| Should | #e0ac00 / #e0de71 | #775207 / #eec080 |
| Must and overdue | #e93147 / #fb464c | #9f303b / #ffadb5 |
| Main ink | #222222 / #dadada | #222222 / #e0e0e0 |
| Route/count | #5c5c5c / #b3b3b3 | #666666 / #a0a0a0 |
| Resting check edge | #ababab / #666666, transparent interior | #767676 / #858585, interior #fff / #3b3b3b |
| Hover edge | #5c5c5c / #b3b3b3 | #4f4f4f / #acacac |
| Keyboard on the check | 2 outer shadow #bdbdbd / #555 | 2 outline inset 2 on 24 target, Light #6843bc |
| Checked | #9873f7 / #8a5cf5, light / dark tick respectively | #8254e8 both, light tick |

[Dark Hub](prototype/dark/observations.json) · [Dark rows](standalone/dark-rows.json) · [Dark hover](standalone/dark-pointer.json). Hub has a 1 px outline and 4 px parent radius. Round steps use 50%. The standalone native input reports appearance auto and zero CSS border and radius. The sampled pixels show a one-pixel edge with approximately 2 px corner rounding. It is unsafe to specify the native tick or radius from computed CSS alone. Counting high-contrast inner pixels gives roughly **9 × 7 in 16** and **9 × 8 in 13**, so the latter tick fills more of its box. This estimate uses the inner area, excluding outline and rounded corners, and a green-channel threshold of 185 for a light mark or below 58 for the dark Hub mark. It varies with rasterization. The loupe enlarges 28 × 28 source samples by nearest neighbor.

Hub's historical Planner checkbox is 16 square, opacity .6, disabled. In ordinary Hub rows unavailable locations and read-only sources can also inhibit toggles. In standalone a pending parent click is guarded, out-of-scope work may be absent, and a disabled selector command can contain an inert outlined status mark. The latter is not a disabled execution checkbox. No artificial disabled style or unavailable-owner fixture was injected. Native disabled painting on every OS and spoken focus/label wording remain unverified.

## Row rhythm and steps

[Native checklist pair](comparisons/steps.png) · [Both disclosures](standalone/light-home-steps.png) · [Compact density](standalone/dark-compact-density.png) · [Completion](prototype/light/home-checked.png) / [Itacan](standalone/light-only-completed.png)

| Case | Hub | Itacan |
|---|---|---|
| Ordinary leading / trailing / block padding | 12 / 5 / 8 | 12 / 0 / 8, block becomes 4 in Compact |
| Unplanned folder task | 51.98, 52.98 with preceding stroke | 64, Compact 56 |
| Root, no local location line | 35.14 including adjacent stroke in Research | 40 in Project, derived Compact floor 32 |
| Workspace caption on Home | 52.98 with stroke | 56.8, Compact 48.8 |
| Anchor closed / checklist only / checklist plus inline description | 84 / 172.94 / tooltip overlay | 88.8 / 181.98 / 230.58. Compact closed 80.8. |
| Count | 11.52, “1 of 3 steps”, 378.66 × 28. Starts x12. | 12 / 16.8, same wording, 73.88 × 24.8. Starts x44. |
| Guide and child | 1 guide near x20, first check x32, text x56. Child 16 round. | 1 guide x56, target x65, glyph x70.5, text x97. Child 13 native. |
| Child type and height | 12.48 / 17.47, 24 then 40.94 for the long second step. | 14 / 20.3, 24.3 then 44.59. First-line target remains 24. |
| Boundary | 1 at the top of adjacent siblings, approximately 405 long on Home, #e4e4e4 on #f6f6f6 or #333 on #282828. | 0 between siblings, 1 between partitions. The group rule does not separate every task. |

A check grows with the enlarged host setting in Hub. In Itacan text grows independently of the 24 target and 13 native input. The **41 px** difference in step text origin matters more than the **4 px** difference for a parent. The count shifts left in the existing standalone editor. Hub and Itacan both keep child labels clickable in execution, strike completed text and wrap long titles. In ordinary Itacan a step's authored newline can collapse as normal whitespace, even though its editor can hold multiple lines. The Hub input strips line breaks. The wrapping example is one long authored line.

## Panels, groups and the constrained case

[Workspace pair](comparisons/workspaces.png) · [Groups](comparisons/groups.png) · [Desk](comparisons/desk.png) · [Enlarged](comparisons/enlarged.png) · [Narrow desk](comparisons/minimum.png)

| Surface | Hub panel and body or available region | Itacan panel and list |
|---|---|---|
| Home compact | 446.66 × 320, 416.66 × 257 | 445.66 × 376, 415.66 × 309 |
| Project compact | 446.66 × 262.98, 416.66 × 192.98 | 445.66 × 376, 415.66 × 309 |
| Research compact | 446.66 × 276.53, 416.66 × 206.53 | 445.66 × 376, 415.66 × 309 |
| Home expanded | 1364 × 349, 1334 × 286 | 1361 × 848, 1331 × 780.5 |
| Project expanded | 1364 × 609, available 1334 × 539 | 1361 × 848, 1331 × 780.5 |
| Research expanded | 1364 × 640, available 1334 × 570 | 1361 × 848, 1331 × 780.5 |
| Document rail, 564 wide | 540 × 215.36, 510 × 150.36 | 540 × 227.7, 514 × 160.7 |
| Home, 620 × 710 enlarged | 544 × 320, 19 host preference | 573 × 428, 543 × 361, Extra large |

Hub's available region varies with host chrome and vertical positioning. Its Project and Resource expanded lists can hug shorter content inside the region. Compact Home content starts at +48, workspace +55. The In Plan label is 10.56 semibold in a 13.72 box, with an accent rule and +9 inner offset. The initial Home row starts at +66.72 with that group. Itacan starts at +52 in both contexts, following the header's +47 rule and 4 clearance. An unheaded first glyph's target starts at +60. A heading adds 26.89 (4 + 18.89 + 4). Both leave 15 from the outer dashboard frame at the bottom. The last row's own padding stays with the scrolled content. There is no terminal sibling rule. The list ends with counted summaries if applicable. Hub measured 33 for a disclosure. Itacan's lone Completed summary measured 36.3.

Hub's Home body gives 404.66 to ordinary rows, leaving 12 for its right scroll channel. Itacan reserves 15 at the right even in the short Resource list, leaving 400.66. Standalone Home scroll range was 385, Project 368, Resource 0 and desk 495 in the base captures. Expanded Home's 1316 wide rows put the deadline far from a short title. Hub's 1313 wide first card measured 104.73 high, title 12.48 / 17.47 and secondary 11.52. Its lower date and disabled route preserve proximity but drop the compact description control. The standalone viewport can exceed the physical capture height under dashboard minimums. A 952 high expanded allocation at 620 × 710 is a component measurement, not a claim that the full dashboard fits onscreen.

On the enlarged Home fixture Hub's title becomes 15.96 / 21.55, metadata 12.54 / 18.81, check 19 on a 16 track and anchor 90.38 high. Itacan gives the title 17.73, a 27.7 minimum measured button height and an anchor height of 96.98. The long title wraps in 398.44 to a 119.11 row, but the elided route suppresses 251 beyond a 484 box. Home's single-column response gives **more** row width here than desktop compact. The desk exposes the actual small-width limit.

| Itacan rail and setting | Row width | Anchor title width | Anchor height | List horizontal excess |
|---|---:|---:|---:|---:|
| 408, Extra large | 343 | [163.38](standalone/light-desk-first.png) | 122.69 | 0 |
| 282, Standard | 217 | 58.34 | 127.69 | 0 |
| 204, Extra large | 139 | 2 | 559.64 | 11 |
| 170, Standard | 105 | 2 | 469.23 | 12 |
| 170, Extra large | 105 | 2 | 580.92 | 26 |

**Confirmed defect.** At minimum width the leading 44, the date track and its gap leave under 12 for a flex heading that also needs 4 + 24 for the nonshrinking info control. The title collapses to its border, wraps almost character by character, and the control spans x50–74 while the date starts x63.16. The collision is 10.84. Extra large at 170 produced a 1918.33 long row inside a 120 × 67.7 list with vertical scroll range 5449. The collision also occurs with a wide desktop viewport. The 204 case demonstrates title collapse before the exact overlap. The samples establish a failure range, not a new breakpoint. See [layout owner](../../renderer/tasks/tasks.css#L18) and decision 34.

## Live editor, Plan and selection

[Add](comparisons/add.png) · [Edit](comparisons/edit.png) · [Importance](comparisons/importance.png) · [Due](comparisons/dates.png) · [Constrained Due](comparisons/editor-small.png) · [Plan](comparisons/plan.png)

| Case | Hub | Itacan |
|---|---|---|
| Empty Add / Edit with open checklist | 560 × 443.25 / 560 × 559.81 | 560 × 512.8 / 560 × 688.17 |
| Card | 526 wide, Add 100 high, Edit open 216.56 | 511 wide, Add 98.8 high, Edit open 238.17 |
| Card origin and treatment | x17, Edit y113.25. Background panel, 1 line, radius 8, 8 × 12 padding. | x17 y104, same padding/radius and panel treatment. 526 body leaves a stable 15 scroll gutter. |
| Edit controls relative to window | Bar x30, check x42, title x70, title input 301.84 wide, 14 location icon. | Bar x30, check x47.5, title x74, input 326.34. Blank Add title gets 441. |
| Commands | Four visible, 488 × 32, normal 13.44, title required for availability. | Six blank or seven with Repeat, 499 × 36, 13 semibold, 16 icons. |
| Due section | 488 × 100, 206 × 36 endpoint surfaces. Local Apply and Cancel. | Native pair, 82.48 added height in ordinary Edit. Single body, no Apply. |
| Importance | Two choices with clear action, separate 4 × 20 choice mark. | None / Should do / Must do, separate 3 × 1.15em mark. Live stripe 3 × 32. |
| Constrained Due | 560 × 603.5 in the 19 startup profile | 560 × 603.5, 272.84 high card. Header/footer stay while card top scrolls 25. |
| Planner | 820 × 790, current and evidence presentations | 760 × 650, management. Picker 680 × 680. Make/Review Oath 640 × 592.95 / 640 × 739.47. |

Of the 128.36 px difference in Edit height, **116** comes from the additional command-stack height (252 vs 136). The Hub due/importance captures keep steps open. The ordinary Itacan property captures close steps first. Compare the section, not gross window heights for those two shots. Itacan's closed Edit measured 548.8. Its importance, due, description and repeat states measured 600.8, 631.28, 668.98 and 706.47 respectively.

Compact Plan retains a 3 accent and an independent 3 importance stripe in Itacan. The first executing row measured 404.67 × 64 with an active location. The same task in expanded active Plan was 644.08 × 161.69 with steps open. Hub suppresses the stripe in this Plan list and has a sparse active task. A summary, historical entry or selection surface never implies the same execution rights. See the [consumer map](standalone-owners.md) before choosing which dimensions should propagate.
