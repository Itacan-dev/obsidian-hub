# Effective typography by role

Dimensions are CSS pixels. Each cell reads **family · size / requested weight / computed line height**. N = installed Obsidian in a synthetic vault. F = Chromium fixture using the installed Obsidian stylesheet, embedded host fonts and current Hub/view CSS. All standalone cells are from mounted production components. The last column gives standalone sizes at Large and Extra large.

S = host system sans stack, resolving to Segoe UI for the sampled Windows Latin text where glyph attribution was available. I = Instrument Sans, B = Baskervville, C = system monospace resolving to Consolas. The fixture textarea returned no platform glyph record; its family is the computed host stack. Full stacks, selectors, tags, tracking, italic state and available PostScript face names are in the [native](native.json), [CSS fixture](prototype.json) and [standalone](standalone.json) records.

| Element | Prototype | Standalone Standard | Large / Extra large | Property owners, prototype → standalone |
|---|---|---|---|---|
| Home greeting | N S · 26.4 / 700 / 31.68 | B · 29 / 400 / 31.9 | 29 / 29 | Home/view.css .home-greeting + native h1 → shared.css .dashboard-heading h1 |
| Workspace title | F S · 26.4 / 700 / 31.68 | B · 29 / 400 / 31.9 | 29 / 29 | Project/view.css .project-title + native h1 → shared.css .dashboard-heading h1 |
| Panel title | N S · 16 / 700 / 20 | B · 32 / 400 / 35.2 | 32 / 32 | Hub .hub-panel-identity / .hub-panel-heading-label → shared.css h2 |
| Modal title | F S · 21.93 / 680 / 26.316 | B · 26 / 400 / 28.6 | 26 / 26 | Hub .hub-window-title-context + host h2 → shared.css .dialog-titles h2 |
| Section heading | F S · 14.4 / 700 / 21.6 | I · 17.55 / 700 / 26.325 | 19.89 / 22.23 | Home/view.css .home-subtitle → shared.css h3 margin reset + browser h3 |
| Project card | N S · 16 / 700 / 20.8 | I · 15 / 600 / 22.5 | 17 / 19 | Hub .home-project-title → home/home.css .card-caption |
| Resource card | N S · 16 / 700 / 19.2 | I · 15 / 600 / 22.5 | 17 / 19 | Hub .home-resource-title → home/home.css .card-caption |
| Task row title | N S · 13.44 / 400 / 18.144 | I · 13 / 600 / 19.5 | 13 / 13 | Hub .home-task-text → shared.css .button via tasks/tasks.js |
| File name | N S · 13.44 / 400 / 17.472 | I · 15 / 400 / 22.5 | 17 / 19 | Project/view.css .hub-explorer-detail-row; explorer name child → workspace/workspace.css .file-row + inherited button |
| Supporting summary | N S · 12.48 / 600 / 18.72 | I · 15 / 400 / 22.5 | 17 / 19 | Home/view.css .home-context → shared.css .muted + root |
| File timestamp | N S · 10.56 / 400 / 13.728 | I · 12.5 / 400 / 18.75 | 14.1667 / 15.8333 | Project/view.css .hub-explorer-time → workspace/workspace.js small + browser relative size |
| Standard action | F S · 12.48 / 400 / normal | I · 13 / 600 / 19.5 | 13 / 13 | Hub scoped button + host button → shared.css .button |
| Compact year action¹ | F S · 16 / 800 / 16 | I · 13 / 600 / 19.5 | 13 / 13 | Home/view.css .home-progress-nav → progress/progress.css .progress-years .button + shared .button |
| Task title input | F S · 16 / 660 / 20.8 | I · 15 / 400 / 22.5 | 17 / 19 | Hub .hub-task-title-row > textarea.hub-task-title-input → tasks/tasks.js .task-title + shared.css .text-input |
| Form label² | F S · 13.44 / 600 / 17.472 | I · 13 / 600 / 19.5 | 13 / 13 | Hub .hub-capture-field-title / scoped label → shared.css .field |
| Menu item | F S · 13 / 400 / 16.9 | I · 13 / 600 / 19.5 | 13 / 13 | host .menu-item / .menu-item-title → shared.css .action-menu .button |
| Calendar event | F S · 13.44 / 400 / 18.144 | I · 13 / 600 / 19.5 | 13 / 13 | Home/view.css .home-calendar-title → home/calendar.js agenda quiet button + shared .button |
| Calendar date | N S · 15.9667 / 640 / 22.3534 | I · 15 / 700 / 22.5 | 17 / 19 | Home/view.css .home-calendar-day-heading + host h4 → home/calendar.js strong + foundation |
| History entry | F S · 13.44 / 400 / 17.472 | I · 13 / 600 / 19.5 | 13 / 13 | Home/view.css .home-recent-title → progress/progress.css .progress-row .button |
| Empty agenda day | N S · 11.52 / 400 / 17.28 | I · 12.5 / 400 / 18.75 | 14.1667 / 15.8333 | Home/view.css .home-calendar-day-empty → home/calendar.js small.muted + browser relative size |
| Inline document title | N S · 25.888 / 700 / 31.0656 | I · 26 / 600 / 35.1 | 26 / 26 | host .inline-title → document/document.css .reading-title |
| Reading prose | F S · 16 / 400 / 24 | I · 15 / 400 / 26.25 | 17 / 19 | host .markdown-preview-view → document/document.css .prose |
| Reading subheading | F S · 23.392 / 680 / 28.0704 | B · 27 / 400 / 29.7 | 27 / 27 | host .markdown-rendered h2 → document/document.css .prose h2 + shared h2 |
| Source, ordinary line | N S · 16 / 400 / 24 | C · 15 / 400 / 24.75 | 15 / 15 | host .markdown-source-view.mod-cm6 → document/document.css .source .cm-scroller |
| Live Preview, ordinary line | N S · 16 / 400 / 24 | C · 15 / 400 / 24.75 | 15 / 15 | host .markdown-source-view.mod-cm6 → document/document.css .source .cm-scroller |

¹ The prototype year chevron carries a heavy glyph-specific treatment. Its 800 weight is unsuitable as a general compact-label default. Ordinary compact Hub controls use the 0.78rem role.

² The label comparison uses a Hub capture label and a standalone Settings field. The task-title row compares editable titles; it is separate from an ordinary Settings select. The latter computed to Instrument Sans 13/600 with native `normal` leading at every preference. Standalone context search computed to 15/17/19, weight 400.

Additional standalone roles include the desk rail title (B 22/400/24.2), toolbar note name (authored I 14/600, normal leading, ellipsis), save status (12 px), and decorated Live Preview heading (I 20.25/600/28.35). All are fixed across text preferences. Native inline code in the fixture used Cascadia Mono 14/400/21. Bare code and syntax tokens may select other faces.

Tracking was normal for the sampled standalone roles. Hub heading tracking included −0.396 px for the greeting/workspace title, −0.241 px for the fixture modal, −0.128 px for the task-title textarea and approximately −0.080 px for the live date heading. Native heading rules account for these differences. The empty calendar day was italic in Hub and upright in standalone.

Source keys: [Hub CSS](../../../.obsidian/plugins/hub-project-menu/styles.css), [Home CSS](../../../System/Dashboards/Home/view.css), [Project CSS](../../../System/Dashboards/Project/view.css), [shared CSS](../../renderer/ui/shared.css), [foundation](../../renderer/ui/foundations.css), [dashboard](../../renderer/home/home.css), [document](../../renderer/document/document.css), [workspace](../../renderer/workspace/workspace.css), [progress](../../renderer/progress/progress.css). Host selectors refer to the installed Obsidian 1.15.1 app.css.
