# Provenance, observations and limits

**Reconciliation addendum · 4 December 2026.** The [consolidation supplied by Product](reconciliation/product-specification.md) is archived byte-for-byte, including both appendices. Its SHA-256 is `c719d4b001555c7748d8d7c5b9f5ec99005b1110423a53f390266f45e2b1846e`. Local HEAD at review start was `868ba6bfb8cbe36140afe8ff2865d271a7b67227` on `investigation/phase-5-structure`, the ordinary tree was clean, and local main and its existing remote-tracking ref both resolved to `5063120cb5740080d058a9c97479fb35ee144a4f`. The renderer tree remained `bc7749b5e3fd064b06819eb8e4a4942970702e8d`. This review read current sources, scoped records and retained mounted evidence. No new runtime or external provider measurements were taken. The supplied Markdown references additional Product images without embedding them. Appearance decisions are attributed to Product. Timing, storage and event behavior here are sourced separately.


## Source identity

Investigation date **4 December 2026**. The ordinary checkout is the Git repository rooted at `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work`, with the standalone application in `Itacan` and the Hub dashboards and plugin in the same repository. Local main, its existing origin/main tracking reference and the initial investigation branch all resolved to **5063120cb5740080d058a9c97479fb35ee144a4f**. The approved Git tree for `Itacan/renderer` was **bc7749b5e3fd064b06819eb8e4a4942970702e8d**.

The governing records are the [ordinary-checkout instructions](../../AGENTS.md), [architecture](../architecture.md), [design system](../design-system.md), [convention registry](../ui-conventions.md), [manual adjustment guide](../ui.md) and [verification record](../verification.md). The closed Phase 4 visual families govern color, typography, spacing, boundaries, icons, buttons, inputs, selection, menus/tooltips and motion. The Product archive is indexed with dates, session identifiers, message ordinals and supersessions in the [decision register](decisions.md).

## Mounted evidence

| Item | Itacan | Obsidian Hub |
| --- | --- | --- |
| Running software | Existing production `Itacan/build/app`, ordinary checkout Electron 45.4.1. The fixture obtains app path, executable, PID, profile, zoom and served bytes from the running session. | Installed Obsidian 1.15.1 archive in the pinned Electron 39.8.3 host fixture. Hub plugin 1.1.0, Dataview 0.5.68. The host resolves and checks the actual mounted scratch vault and profile. |
| Identity check | SHA-256 for served index, renderer bundle and CSS matched the retained approved Phase 4J production launcher session, byte for byte. | The fixture verified a byte-identical production plugin bundle prefix, with one recorded fixture-only export appended. Manifest, plugin style, Dataview bundle, and the Home/Project dashboard JS and CSS matched the ordinary repository. |
| Working conditions | Classic Light, 100% zoom, disposable Field station library, fixed standalone clock of 28 November. Ordinary 1440 × 900. Project 740 × 740 and Inbox 620 × 710. | Light host, 100% zoom, collapsed host sidebars, disposable synthetic vault. Ordinary 1440 × 900 and constrained Project 740 × 740. Includes Obsidian title/tab/status chrome. |
| Data | Canopy survey, Observations.md, Literature and a populated Inbox; bundled art, tasks and work evidence. | Canopy survey folder, synthetic dashboard titled Hub, Observations.md, configured Knowledge Resource and an empty Inbox. Home cover is present. Synthetic Project/Resource art and some records differ. |
| Raw evidence | [Process, served hashes, regions and dialog anatomy](standalone-light/observations.json) · [Approved launcher comparison](../phase-4j/implementation-review/verification/launcher.json) | [Process, archive, source and fixture hashes](hub-light/host-native.json) · [Viewports, active paths, selected bounds and Planner limit](hub-light/observations.json) |

The final evidence check decoded each original frame, matched its dimensions to the observed viewport, verified the three crop files, and rechecked the served-file hashes against both the local build files and the approved launcher record. It also recomputed the Hub source hashes and checked the package’s local links and decision IDs. The two fixtures ran sequentially. The 20 full screenshots comprise 9 Hub and 11 Itacan captures. Three additional labeled sheets use unscaled crops from those originals. They cover ordinary dashboards, scroll positions, the working file, a genuine expanded Files host, short and long windows, and selected constrained states. Earlier evidence supplies dense or alternate states and the previously measured motion sequence. The first Product brief uses four fresh full-screen captures.

## Investigation-specific observations

- On standalone Home, Project and Resource at ordinary size, the mounted cover begins at x = 32, y = 16. The Home working panels and Project Files begin at y = 475. Home’s upper panels occupy about 445 × 320 CSS px each, with the Projects/Resources panel about 903 × 404 below. At 740 × 740, Project Files is about 688 px wide, with Tasks beginning below at y = 1139. The 45 px global bar remains at the foot of the viewport in these samples. This is a geometry observation for these states. The broader cross-view design authority is the earlier [Phase 4C alignment record](../phase-4c/implementation/README.md).
- In the Hub scrolled Home capture the measured Project card is 138 px high. The selected expanded Files capture reports a preview region about 454 × 499 CSS px. Both compact and expanded Files report the same active Project path. Earlier Hub motion traces establish continuity of the explorer element through the transition. [Fresh Hub measurements](hub-light/observations.json) · [Retained transition evidence](../phase-4j/panels.md)
- In standalone the sampled Name, Quick Add, Inbox and Settings bodies all allow vertical scrolling. Quick Add and Inbox expose a 1 px upper border on their direct body. Name and Settings have a 0 px upper body border. All four sampled footers have a 1 px upper border. The form error region exists separately and was hidden in these successful initial states. [Current region data](standalone-light/observations.json) · [Dialog code](../../renderer/ui/dialog.js)

## Reproduction

From the ordinary `Itacan` directory, the following commands run the two established fixtures sequentially and derive the annotated crops. They require the existing local release, pinned host dependencies, installed Obsidian archive and existing Python imaging environment. Each fixture stages its synthetic data in a disposable location. The capture adapter checks baseline source correspondence outside this investigation directory before invoking a fixture.

```powershell
python docs/phase-5/collect.py hub
python docs/phase-5/collect.py standalone
python docs/phase-5/details.py
```

[Fixture adapter](collect.py) · [Hub actions](native-tail.cjs.txt) · [Standalone actions](standalone.mjs) · [Crop coordinates and labels](details.py) · [Underlying Hub identity gate](../phase-4f/host-gate.cjs) · [Standalone identity probe](../phase-4h/implementation-review/measure.mjs)

## Evidence limits

- Fixtures match by role, working width, host zoom and recognizable synthetic tasks or documents where practical. They use different clocks, seeds, contents, artwork and application chrome. The desktop rail screenshot represents a working desk in each host with different note lengths. The images support a structural comparison. A pixel diff across hosts would conflate those differences.
- The current Hub run captured Quick Add and Inbox. The Planner activation did not yield a visibly mounted Planner in this fixture. The catalogue links a **retained** actual Planner capture, source and dated decisions. The host reports a task renderer database-service disposal warning at teardown after completing the captures. The recorded active paths, identity gates and captured windows passed. Neither observation establishes a production regression.
- The six D4 body treatments have prior Hub evidence and a future standalone specification. New captures show settled states. They do not measure interruption timing, prove screen-reader wording, establish absence of a one-frame artifact or demonstrate a dense fourth Project row. Report/Picker/Oath and other specialized windows use retained evidence and current source where a new pair would add little. [D4 acceptance and temporal limitations](../phase-4j/panels.md)
- Historical navigation-position, scoped-search, navigation-close and intermittent Project-card reordering observations remain open and non-blocking. Native/platform rendering, native tooltip appearance, Narrator spoken wording and Strict Oath platform qualifications retain their existing scope. [Phase 4 verification](../verification.md) · [Native menus/tooltips](../phase-4i/implementation-review/README.md) · [Selection and assistive technology](../phase-4h/implementation-review/README.md) · [Strict Oath](../strict-oath-verification.md)
- This investigation used source correspondence and mounted production samples. The previous production build, launcher, domain, accessibility and regression results retain their original dates and limits. It did not repeat the complete Phase 4 verification suite.
