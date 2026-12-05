# Inbox timestamp comparison

**Inherited from before Phase 5.3.** In both approved renderers, a fully visible Inbox row clipped 8 px off the timestamp text range. The row had room for the first line and part of the second. Its own hidden overflow clipped the text inside the row. The Inbox reconstruction owns the correction. [D7 workflow record](../reconciliation/workflows.md#capture-location-and-inbox--d6d7)

| Renderer at 1440 × 1000 | Row width × height | Timestamp top | Bottom of text range | Row clipping edge |
| --- | ---: | ---: | ---: | ---: |
| [Phase 5.2 row](inbox-row-5-2.png) | 422.09 × 37.30 | 28.30 | 44.30 | 36.30 |
| [Phase 5.3 row](inbox-row-5-3.png) | 422.09 × 37.30 | 28.30 | 44.30 | 36.30 |

Coordinates are CSS pixels from the row's top. Both runs used the same 33 test captures, selected row, 456 px list viewport, Classic Light, Comfortable density, Standard text and 100% zoom. Both loaded their approved HTML, CSS and JavaScript by SHA-256. The comparison read historical renderer modules from Git in the ordinary checkout and used its existing ignored build output. [Hashes and measurements](inbox-baseline.json) · [Reproduction driver](inbox-baseline.mjs) · [Reviewed ordinary Inbox](../implementation-5-3/inbox-allocated.png)
