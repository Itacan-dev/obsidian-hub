# Phase 6.2 · Calendar and Progress

**Product approved Phase 6.2 on 5 December 2026**, including the visual appearance, current Calendar and Progress dimensions, expansion behavior and both policies below. The reviewed revision is `d64d0f6bbc36c060f38e6c3af53ebae22fc347ac`. Everyday Home has rolling and annual Progress views. Settings opens History and Statistics. The ordinary launcher retains the task Calendar. The external-event Agenda runs in the same compiled Home renderer with controlled occurrences. Google Calendar integration and production cutover remain deferred.

## Renderer screenshots

These are captures of the actual offline Electron renderer at 100% zoom. Ordinary captures use a disposable library populated through the application’s work operations. Agenda captures use the same library and built assets, with an additional source of controlled external occurrences. Default captures use a 1440 × 1400 viewport and Comfortable density.

| Surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Everyday Home, task Calendar | [Home](home-ordinary.png) | [Home](home-ordinary-dark.png) |
| Home with controlled external occurrences | [Home](home-controlled-light.png) | [Home](home-controlled-dark.png) |
| Compact Agenda | [Compact](calendar-compact-light.png) | [Compact](calendar-compact-dark.png) |
| Expanded Agenda | [Expanded](calendar-expanded-light.png) | [Expanded](calendar-expanded-dark.png) |
| Confirmed empty external calendar | [Empty](calendar-empty-light.png) | [Empty](calendar-empty-dark.png) |
| Disconnected external calendar | [Disconnected](calendar-disconnected-light.png) | [Disconnected](calendar-disconnected-dark.png) |
| External source unavailable | [Unavailable](calendar-unavailable-light.png) | [Unavailable](calendar-unavailable-dark.png) |
| Rolling Progress | [Last 30 days](progress-compact-light.png) | [Last 30 days](progress-compact-dark.png) |
| Expanded Progress | [Year and reports](progress-expanded-light.png) | [Year and reports](progress-expanded-dark.png) |
| Rolling period with no saved reports | [Empty period](progress-empty-compact-light.png) | [Empty period](progress-empty-compact-dark.png) |
| Displayed year with no reports | [Empty year](progress-empty-year-light.png) | [Empty year](progress-empty-year-dark.png) |
| Settings → History | [Oath snapshot](settings-history-light.png) | [Oath snapshot](settings-history-dark.png) |
| Settings → Statistics | [Scoped statistics](settings-statistics-light.png) | [Scoped statistics](settings-statistics-dark.png) |

Additional captures show [past browsing and Back to today](calendar-browsing-dark.png), [Agenda at 740 px with Extra large text](calendar-constrained-dark.png), [the annual map and list at 540 px with Extra large text](progress-constrained-dark.png), [continuous Agenda travel at 110 ms](calendar-motion-110.png) and [the outgoing annual body at 55 ms](progress-motion-055.png).

## Calendar

The source supplies a snapshot of available occurrences and a subscription. Each occurrence has a stable occurrence ID, account/calendar identity when available, a title and either absolute instants or an all-day civil-date range with an exclusive end. The renderer projects these into device-local dates. A timed event ending exactly at midnight ends on the preceding day's display. Each occupied date gets its own row for a spanning event. Within a day, ordinary timed rows precede the alphabetized all-day and multi-day rows. Timed ties use title and stable occurrence identity. The row carries only time or dash and title. A clipped title supports pointer inspection and direct keyboard disclosure.

Only a complete, ready snapshot establishes an empty calendar. Historical-only data keeps Today visible, even with no events today. Loading, incomplete and unavailable snapshots have distinct states. Available cached records remain browsable during an error. The disconnected message is informational. The test source lives in the [review driver](review.mjs). No event examples, connection control or account credentials are installed by the ordinary launcher. [Source selection](../../../renderer/home/calendar.js) · [Local-date projection](../../../renderer/home/agenda-dates.js) · [Agenda](../../../renderer/home/event-agenda.js)

The default placement begins with Today, then advances only as far as necessary for the next two starts. The 309 px compact viewport placed the second start's lower edge at 308.69 px. The 781 px expanded viewport had room to return to the beginning of Today. A 79 px trial kept the first row fully visible below its sticky heading. Both modes use the same mounted list. When browsing, a visible occurrence and its offset anchor the list. Neighboring records supply a fallback if the anchor is deleted. This preserved the measured −54.92 px day offset through synchronization and resizing between modes. The renderer updated elapsed state, exclusive ends and relative headings across leap-day midnight while browsing prior events. [Calendar checks](calendar.mjs) · [Measurements](results.json)

During review, a native Home-key scroll could continue after Back to today had returned the list to its default. The command now cancels the outstanding browser scroll before placing the first two appointments. Five independently seeded Electron replays sampled the returned position for 240 ms and preserved the 773 → 639 → 773 px compact, expanded and collapsed offsets. Navigating away while browsing and returning to Home also restored the 773 px compact default. [Regression check](calendar.mjs) · [Navigation check](motion.mjs)

**Approved Calendar priority.** Treat a date-only commitment that starts today as underway for that civil day. Keep it unmuted until its exclusive end. For upcoming priority on a future date, place known timed starts first and break date-only ties by title. A future timed commitment spanning midnight retains its actual starting instant for priority and its row in the multi-day section. Count a commitment once on its starting date.

## Progress and reporting

The following captures and measurements describe the original Phase 6.2 release. [Monthly Progress and manual reports](../../monthly-progress/README.md) supersedes its rolling range and empty-day interaction.

Home uses one projection of stored report records for both views. The rolling grid has five rows by six columns, read down each column through today at bottom right. The annual view starts in the current year, uses Monday-aligned seven-day columns and subdues future dates. The selected year's report list sorts newest first and pages independently below the map. A populated square opens the existing daily viewer. A live list entry opens its own editor. A removed workspace entry opens its read-only snapshot, including when a replacement workspace has reused its path. An empty cell performs no action. The year, roving day and relevant scroll offsets survive a presentation change. The existing Project and Resource views use the scoped projection. Their full panel reconstruction belongs to later adoption. [Panel](../../../renderer/progress/panel.js) · [Projection](../../../renderer/progress/report-projection.js) · [Heatmap](../../../renderer/progress/heatmap.js)

**Approved Progress count.** Count each eligible saved workspace/day record once, including explicit zero and reflection-only reports. In the rolling period 6 November–5 December 2026, 12 saved records occupied 10 dates. On 5 December, Forest survey saved a zero rating and Research saved an unrated reflection. The square stayed at neutral intensity, opened both reports on Home and opened only the associated report on each workspace. The count uses existing records. Archived and replacement records can share a path and day.

Report creation remains available from the panel plus and bottom bar. The existing editor starts on today and offers a date chooser for backfilling an earlier day. Changing date with unsaved edits requires confirmation. The renderer verified cancellation with the draft intact, saving an earlier reflection, editing it through the list and clearing it. The daily viewer, evidence, optimistic revision checks and retry remain in their existing owners. [Report windows](../../../renderer/progress/report.js) · [Stored-record and renderer checks](progress.mjs)

| Measurement | Result |
| --- | --- |
| Rolling square geometry, both Classic themes | 62.61 px square, 8 px gap, 6 px radius and 2 px inset today stroke. Reversible adjustments gave 31 px squares, 3 px gaps, 9 px radius and a 4 px stroke. Both states retained the 460 px panel and 376 / 460 px dashboard tracks. |
| Semantic fill and accent | The neutral cell stayed RGB 232/232/232 in Light and 52/52/52 in Dark. The today stroke used the active theme's accent. The established positive-score intensity function and Classic opacity weights are shared across both grids. |
| Annual navigation and list | The leap year had 366 cells. Opening a populated day kept the list at 180 px with its previous entries and the heatmap stationary. Show more exposed the remaining nine of 59 records and focused the first added row. |
| Constrained annual view | At a 540 px renderer width with Compact density and Extra large text, the full switch strip fits above the centered year controls. The map had 463 px visible, 618 px content and 9 px cells. Its 80 px horizontal offset and the list's 180 px vertical offset survived collapse and reopening. |

[Manual adjustment paths](../../ui.md#adjust-calendar-and-progress) · [Raw geometry](results.json)

## History, Statistics and expansion

Settings → History opens historical Tasks, Plans, Oaths and Activity. The renderer opened an actual task, an archived Plan with an entry, an Oath snapshot and a source note. A workspace dashboard supplies its scope, and an active Oath restricts historical access to its workspace. Source navigation protects unsaved Settings edits. Settings → Statistics opens the existing footerless window with its scope, five ranges and seven metric groups. Portable settings now appear under **Library appearance**, while **Device overrides** contains local bindings. The tests compared historical data before and after navigation. [Settings destination](../../../renderer/settings/history.js) · [Renderer checks](history.mjs)

The dashboard-local owner keeps its established 220 ms translation and clip and 110 ms halves. Calendar changes viewport with one mounted Agenda and replaces only the header. Progress replaces its header and body, including a scrolled outgoing report list. At 55 ms, the two outgoing Progress visuals had 0.50 opacity and retained the 117 px report-list offset. Direct switches, repeated requests, an interrupted reversal, resize, navigation away and live reduced motion all settled on the requested state. Task disclosure and the original Project card survived direct switches. Escape restored the compact expansion control. The ordinary switch order is Tasks, Workspaces, Progress. Supplying external events adds Calendar in its approved first slot. [Motion proof](motion.mjs) · [Shared host](../../../renderer/ui/panel-expansion.js)

## Verification and limits

The final verified production commit is `624bd0108fb6e04110d85e8e5ffe32ed1b8b33f0`, with renderer tree `8c915d4aaf85b1141a1dea42cc01834a4e8008e8`. It includes the reconstruction at `d2de271431eab522c5d035f73efd97dc739f299d` and the corrections for keyboard scroll interruption and constrained switch-strip measurement. Phase 6.1 approval was recorded separately at `1b73bf9c5b67f0d6d5aa797afaef699e8b8947a2`. Evidence was captured in the ordinary checkout on the review branch.

| Check | Outcome |
| --- | --- |
| Production application | Production build passed. Electron 45.4.1 served identical HTML, JavaScript and CSS for the ordinary and controlled-source runs. The full Phase 6.2 replay recorded zero uncaught renderer errors. [Results](results.json) |
| Everyday Windows launcher | A fresh instance opened a disposable copy of the bundled Field Library. Keyboard navigation reached Workspaces, annual Progress and Tasks and restored focus after collapse. The three served assets matched the independently verified build by SHA-256. [Launcher receipt](launcher.json) |
| Domain, laboratory and targeted regressions | 47 domain and foundation tests and all 120 laboratory appearance combinations passed. The five date and report projection tests also passed in Europe/Stockholm and America/New_York. The deterministic Preset save/retry and commitment replays passed, including active-Oath history scope. |
| Wider desktop suites | The general desktop replay initially timed out on a desk-tab drag. An isolated retry passed through split editing, Progress, Statistics, Presets, search and restart. The dedicated navigation replay reached its previously documented close timeout. The focused Settings and source-navigation checks passed separately. |

Run `npm.cmd run build`, then `node docs/phase-6/implementation-6-2/review.mjs`, then `node docs/phase-5/implementation-5-4/launcher.mjs docs/phase-6/implementation-6-2` from the ordinary checkout. Both drivers create disposable profiles and libraries. For the domain suite on Windows, set TEMP and TMP to the full local temporary directory and run `npm.cmd test`. The laboratory, Preset and commitments commands remain in [the verification guide](../../verification.md).

Retain the approved Agenda spacing, heatmap geometry and Progress body replacement. Overall dashboard-height calibration remains scheduled after Plan reconstruction. Live Google behavior, physical OS preference switching, native tooltip timing and Narrator spoken wording remain unverified. Historical navigation position, scoped search, navigation close, intermittent Project-card reordering and Inbox timestamp clipping retain their documented qualifications. Public redistribution rights for the prototype placeholder artwork remain unresolved. The accepted 56% artwork coverage, 30% cut and card dimensions remain at their Phase 6.1 adjustment paths. [Phase 6.1 approval](../implementation-6-1b/README.md) · [Authoritative Calendar and Progress specification](../../phase-5/reconciliation/product-specification.md)
