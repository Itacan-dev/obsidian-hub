# Itacan 0.4.0-internal.1

This internal development build brings research documents, workspace tasks, daily planning, Regular Oaths and progress reports into one offline desktop window. Home opens your Projects, Resources and saved document layouts.

## Open for development

Double-click **Open Itacan.app** in this folder in Finder, or **Open Itacan.cmd** in Explorer. The launcher starts the current source with the project's installed Electron runtime and development profile. Quit and reopen after editing code to rebuild. Opening it again while it is running brings the existing window forward.

On a fresh checkout, install dependencies once on the machine you are using, as described under **Run and build from source**. Keep the launcher in the Itacan folder. On macOS you can drag it to the Dock for one-click access.

### Development checkout

On this Windows machine, work in `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work\Itacan`. Its Git root is the parent `Work` directory. Run standalone commands and the everyday launcher from `Itacan`. Check `git status --short --branch` before switching phase branches with `git switch`.

Use `git diff <revision> -- renderer` for source comparisons and the committed phase evidence for historical measurements. For the Phase 4H record, `python docs/phase-4h/implementation-review/verify.py` checks the recorded Git identities and evidence from this checkout. Archived transcripts retain the paths of the original runs. Temporary profiles, libraries and isolated test fixtures remain available for new checks.

## Open a library

Choose an empty folder to initialize a library, or select an existing Itacan library. To try the bundled example, choose **Try Field Library** and select where to create your copy. Itacan gives the copy a numbered name if Field Library already exists there. **Library guide** is available before choosing a folder. Open **Forest survey → Field notes.md** to try a local image, an equation and a link to a note in Research.

To switch an open library, use **Settings → Files & Data → Switch library**. The document desk’s **Library** button opens the same settings.

A fresh profile opens maximized. Subsequent launches restore ordinary window size and position within the available display. Use the title bar to restore, resize or minimize it. **F11** toggles fullscreen. After setup, development use is offline. On the next launch, Home opens the last library used by the development profile.

## Everyday use

On Home, expand **Workspaces** for the full Project grid or **Tasks** for the full-width list. **Settings → Workspaces** selects Custom, Recently accessed, Alphabetical or Category sorting within each status and Plan tier. In Custom, drag past another card’s center or press Alt+Left/Right. Escape cancels a drag. The library stores each status’s Custom order and the list of recently opened Projects. **Settings → Tasks** has one grouping choice for Home and another shared by full Project and Resource dashboards. The choices travel with the library.

Use the **+** in the Workspaces header to create a Project. Enter its name and choose a category, or select **New category**. Under **Settings → Workspaces → Project categories**, edit the category name, artwork and optional default Resource folders. New Projects receive those attachments at creation. Use a Project card’s **Change category** menu command to reassign it while keeping its individual attachments. Older Projects can continue to display **No category**.

- **Documents and workspaces** — Open a Project or Resource from Home. The folder tree selects the directory shown alongside it. In the file list, click to select, double-click or press Enter to open, and use F2 to rename. New folders and notes are named in place. Create notes inside workspace folders. Right-click a row for file operations. Drag Project cards within their Home status group or use the ↕ handle shown when a top-level folder row is hovered or keyboard-focused to change its display order. Drag a folder name or selected file-list rows onto another folder to move them on disk. Dropping external files into a workspace folder copies them and preserves existing names by numbering collisions. Deletion uses the operating system's Trash or Recycle Bin, with a library Trash fallback.
- **Tabs and splits** — Opening a note uses the active pane. The file menu opens a new tab or splits the current pane right or below. Drag a tab onto a tab strip to set its position, into the center of another pane to join it, or to any pane edge to split. You can also drag a note from the rail. Middle-click a note to open it alongside the current pane. Close any tab with its × or a middle-click. Ctrl+W closes the active tab and Ctrl+Tab cycles tabs. A tab's context menu also offers placement and close commands. Drag a divider or focus it and use the arrow keys to resize. Escape cancels a divider drag. Multiple views share the same draft and Save operation.
- **Resume and presets** — **Workspace** returns to the folder browser. **Last File** resumes the most recent desk from Home or that workspace’s desk from Full view. Use **Presets → Save as new preset** to remember open tabs, the active pane, split sizes, explorer state and document positions. Use the ellipsis beside a preset to update or rename it. Drag a preset name or focus it and press Alt+Up or Alt+Down to change its order.
- **Editing** — Choose Read, Edit (source) or Live Preview. Idle autosave is the default. Use Save, Command+S or Ctrl+S for an immediate save, or choose manual saving in Settings. Multiple views share text and undo, with separate selections and scroll positions. If a file changes externally, a clean view reloads on revalidation and a dirty view offers recovery. Save a copy to retain competing edits.
- **Documents and search** — Read mode renders Markdown, TeX, local raster images and ordinary relative links. Live Preview reveals Markdown syntax around the caret. PDFs open in tabs with page, zoom and selectable text where the source has text. Images open with zoom and pan. Last File and presets restore mixed layouts. Missing tabs can be relinked. Search by filename, task or a line in a Markdown note. Manually authored Markdown links keep their literal paths when reorganizing files.
- **Resources** — Knowledge, Research, Explorations and Inspiration are fixed workspaces. On Home, right-click a Project card or focus it and press Shift+F10. Choose **Attach Resource folder** to browse and edit the original files under that Project. The card menu lists attached paths for detachment. The attached folder’s own menu also offers detachment. Both keep the files.

  Research lives at `Resources/Research`. When an older library has only `Resources/Literature`, opening it renames that directory and updates its saved destinations together. If the rename is pending, Home explains why. An outstanding Oath or a recovery draft can be resolved before reopening the library. If both directories exist, the Research card opens Research and **Other folders in Resources** opens Literature. Each retains its files and records. [Migration and recovery](docs/phase-7/implementation-7-1/refinements/README.md)
- **[Calendar](docs/calendar-refinement/README.md)** — Home combines native events, assigned Plan appointments and permitted unfinished task deadlines in one offline Agenda. Select an entry to inspect its record. Use + for New event, New Plan or New task. Expand Calendar to browse months. Choose a date to jump within the Agenda or use Back to today to return to the next commitments.
- **Tasks** — Set Start for eligibility and Due for a deadline, each with an optional time. Choose a workspace and optional source, and add steps, importance or a description. Completing one task removes its deadline from Calendar. Reopen it in Completed to restore the deadline. [Task model](docs/tasks-refinement/t0/README.md)
- **Quick Add and Inbox** — Open Quick Add with Ctrl+Shift+Space on Windows. Type text, or choose, paste or drop files. Enter sends text to Inbox and keeps Quick Add open. Shift+Enter inserts a line break. Closing retains the draft. In Inbox, choose a row to edit or file it. Ctrl-click or Shift-click to select compatible items for a common destination. Destination collisions retain the unresolved captures.
- **Daily Plan** — Use the Plan panel on Home. Choose tasks, documents and workspaces in one picker. Drag an entry or press Alt+Up or Alt+Down on its reorder control. Finish the plan to keep a snapshot. Hide the finished preview and choose **Show earlier plans** to read the history. Plan notes save as you type. The day boundary is the next midnight where the plan started. Reopening after that boundary archives it. History retains the original labels and routes and can open associated content that is still available.

- **Oaths** — **The Oath** starts a Regular session scoped to a workspace and selected tasks. Set a duration, choose Until ended, or tie fulfilment to completing the selected tasks. Break Oath explicitly ends an unfinished commitment. History keeps the outcome. Strict remains platform-specific and unavailable in this internal build.
- **Settings and Music** — Set appearance, reading width, document mode, saving, keyboard bindings and period-specific Home covers for this library. Open saved websites in **Shortcuts** and registered applications in **Device overrides**, where you can also override a library binding on this device. For local audio, enable the player under **Settings → Music** and save. Return there and choose **Open music player** to add tracks, reorder, seek, adjust volume and control playback. Closing the player keeps the current track playing.
- **Progress** — The compact panel shows this month, Monday through Sunday. Expand it to see a year and its saved reports. On either heatmap, choose today or an earlier date to view saved reports or start one for an empty day. **Log progress** and **+** also let you choose an earlier date in the header. Rate a workspace from 0 to 4, write a reflection, or do both. Home includes workspaces with recorded activity and offers a workspace selector on an empty day. Project and Resource dashboards stay within that workspace. **View work done** shows the recorded evidence, which can be empty. Closing after a visit or new work still offers the existing reporting choices.
- **History and Statistics** — In **Settings → History**, review Task and step completions, archived Plans, Oath outcomes and file or Project activity. A full workspace opens History with its workspace selected. Archived Plans retain their cross-workspace snapshots. Outside an active Oath, **Settings → Statistics** opens the existing period and workspace filters.

## Library and backup

```text
Field Library/
  itacan-library.json
  itacan-work.json
  Inbox attachments/
  Trash/
  Projects/
    Forest survey/
      Field notes.md
      canopy.jpg
  Resources/
    Knowledge/
    Research/Papers/Sampling protocol.md
    Explorations/
    Inspiration/
```

The work file appears on the first structured change. It stores tasks, text captures and attachment records, the active Plan, finished plans, workspace/day reports, timestamped activity, explorer preferences, last desks and named presets, shared folder references, Regular Oaths, project roadmaps, portable preferences and playlist order. A new report or an edit to today's report captures the recorded work for its workspace and date. Edits to earlier reports preserve their saved evidence. Earlier standalone libraries acquire these fields as needed. Staged files live in **Inbox attachments** until filed or removed. **Trash** can retain deleted files if the system Trash is unavailable.

The marker identifies format `itacan-library`, version `2`. The upgrade from version 1 saves its prior metadata under `.itacan-recovery/before-format-2.json`. Earlier 0.3.2 clients refuse the newer marker. The Research folder migration preserves the directory’s contents and rewrites its portable work references. Use a separate copy for testing an upgrade. The first folder under Projects or Resources is the workspace. Its name and nested folders determine how it appears in the app. Notes are UTF-8 `.md` files. A note requires no frontmatter or generated ID. Ordinary saves retain a UTF-8 BOM and the document's LF or CRLF convention. Use relative links so the library can move. For a path containing spaces, write `[Protocol](<../Papers/Sampling protocol.md>)`.

Copy the entire library for a backup, or move it and choose its new location. Projects, Resources and all authored content travel together. The profile holds the last library path, local application bindings, device keyboard overrides, window geometry, audio volume and recovery drafts. The library’s portable records remain in its folder. OneDrive-backed folders work as ordinary local folders when their files are available on the device. Use one writer at a time across machines.

## Run and build from source

Use Node.js 24 or later with npm. Run these commands in the standalone `Itacan` directory.

```sh
npm ci
npm exec -- install-electron
npm start
```

Initial development setup downloads dependencies and the Electron runtime. Subsequent `npm run build` uses installed dependencies. `npm start` builds and opens the app. Use a normal Terminal or PowerShell session. If an IDE sets `ELECTRON_RUN_AS_NODE`, clear that variable before starting. Development uses its own last-library setting. Use **Try Field Library** for a writable development example.

In Windows PowerShell, use `npm.cmd` for these commands if the execution policy blocks `npm.ps1`. After setup, double-click **Open Itacan.cmd**. Quit and reopen it after a source edit to rebuild.

```sh
npm test
npm run test:desktop
```

The desktop tests supply temporary libraries and profiles. From this directory, run `npm run design-lab` to inspect production UI components with synthetic content. Run `npm run test:design-lab` to verify their rendered states and keyboard behavior. [Laboratory setup](docs/design-system.md#laboratory-development) · [Classic theme review and verification](docs/phase-4a/2026-11-29-final/README.md) · [Phase 4B typography review and screenshots](docs/phase-4b/implementation/README.md)

[Source and dependency map](docs/architecture.md) · [Manual UI guide](docs/ui.md) · [Verification results](docs/verification.md) · [Calendar refinement closure](docs/calendar-refinement/closure/README.md) · [Tasks refinement closure](docs/tasks-refinement/closure/README.md)
