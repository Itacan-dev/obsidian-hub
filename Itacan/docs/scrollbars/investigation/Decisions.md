# Decisions for product review

**15 December 2026 · Open · Standalone only**
[Interactive review](Review.html) · [Measured trade-offs](Findings.md) · [Proposed contract](Specification.md) · [Investigation index](README.md)

A reply of **SB-01 A, SB-02 A, SB-03 A** selects the recommended direction. Approval would settle the proposal only. Implementation needs a separate instruction.

The minimal neutral thumb, transparent background, interaction states, anchored growth, native scrolling, reduced motion and protection of surrounding content are settled. The questions concern real conflicts in the space available and platform support. All alternatives preserve the existing gesture rules in Workspaces and the Desk tab strip.

## SB-01 · Where should the thumb sit on Home?

In Calendar, active Plan and Tasks the scrolling list ends 14 px before the inside of the panel frame. A 6 px inset from the list and a 6 px inset from the panel therefore look quite different. These lists also have an existing scrollbar allowance. At the measured Windows scale, widening that allowance in place moved task dates by 1 px and made one Plan 51 px taller to scroll.

**A · Measure from the panel's inner edge. Recommended.** Reuse the current 29 px between the row and the frame. Put the 16 px interactive lane at the outside and leave 13 px clear beside the content. The thumb ends 6 px inside the frame. This preserves current text space and gives the pointer room away from the last command. Balance both sides of overflowing active Plan as today. The cost is a small layout change to the actual scrollport, including its clipping parents in Plan. Verify each host before extending this treatment. A separate pane owns its own edge.

**B · Keep the bar beside the list.** Move its outside edge only 1 px into the padding to recover the extra pixel required by the lane. The thumb then sits 19 px inside the panel. It is closer to the content and the surrounding layout changes less. Full-width row buttons can touch the hit lane, so leave system scrollbars wherever spacing fails. This may leave more permanent bars on Home.

**Constraint** · The 14 px inset alone cannot contain 16 px. A floating target there would take 2 px from rows. Choice A works because it redistributes the combined existing allowance. On a system with no such allowance, neither option licenses taking space from content.

Compare [6 px in Light](evidence/home-light-edge.png) and [19 px in Light](evidence/home-light-pay.png), then [6 px in Dark](evidence/home-dark-edge.png) and [19 px in Dark](evidence/home-dark-pay.png). The review's Position menu preserves the sample content while switching between them.

## SB-02 · How far should the custom appearance extend?

Some menus, selectors, toolbars, tree rows and document widgets put commands right against the scroll area. A narrow drawn thumb still has a wider clickable area. Editing the size of a native scrollbar also makes its distance from other controls an accessibility concern.

**A · Use the common treatment wherever it passes, with a named native fallback. Recommended.** Start with Home. Adopt the same treatment on other safe scrollports after checking layout, keyboard access and target separation. Preserve the platform scrollbar when a click, focus ring, stable width, author-controlled editor gesture or approved exception would be at risk. Some local bars will keep their system width, arrows or visibility. This avoids unnecessary blank space and prior layout changes.

**B · Reallocate space in constrained app-owned views.** Give the same painted bar a dedicated lane and enough clearance from other targets, or use a wider target where space allows. This would give more visual consistency. Short lists could show fewer rows, text could wrap sooner and some narrow windows could stack earlier. Review the affected layout changes individually before implementation. This option still excludes native picker interiors, specialist collections and third-party internals.

**Constraint** · A 16 px target is below the 24 px reference. Where it is author-sized, verify spacing or another applicable exception. Never place a transparent target over an existing control. The preserved native fallback is also required whenever the feature would otherwise lose input support.

## SB-03 · What happens when Itacan cannot read the system choice?

Windows delivered a 15 px Chromium gutter while its automatic hiding preference was enabled. A width measurement cannot tell Itacan whether someone needs scrollbars to stay on screen. Electron exposes different information on each platform.

**A · Follow a verified system signal, keep the platform control elsewhere. Recommended.** Use a small read-only Windows preference integration if it proves reliable in development and packaging. Use Electron's documented Mac facilities and keep device-dependent or unresolved behavior native. Respect explicit always-visible by keeping the ordinary thumb visible whenever content overflows, with the full system control for forced colours or incompatible sizing. If a preference is unavailable, the platform owns the bar. No new setting. Some platforms may keep their current appearance longer, and the Windows integration needs maintenance.

**B · Add an application accessibility choice where signals are missing.** Default to System. Offer a persistent visible option and an explicit opt-in to automatic hiding on unresolved platforms. A known requirement for persistent or high-contrast scrollbars still wins. This gives people a way to control an uncertain default. It introduces Settings, help, persistence, device-scope and verification work for a problem that may only affect a subset of platforms.

**Constraint** · The renderer has no portable always-visible query demonstrated here. Do not silently hide bars on an unknown preference. A platform fallback cannot guarantee an operating system's preference is honoured by Chromium on every device. Test the actual combination before claiming support.

[Platform evidence and limitations](Findings.md#platforms-and-accessibility) · [Scoped exceptions and review triggers](Plan.md#exception-register)
