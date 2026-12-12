# DD-2A · Product approval

**Approved 12 December 2026.** Product accepted the [implementation and reported verification](README.md) at `ab944dc70bdb9527fd96402a10b4f20130ad94ae` on `implementation/document-desk-refinement`. Production `7db35759681a332c0aff469225757d4094056b7c`. The [comparison gallery](Gallery.html) records the working geometry at approval.

## Accepted continuity decisions

- Constrain the header and body to the available pane. Give the current name priority when truncating the location. Keep direct document and media commands with their existing targets. Exceptionally short panes may scroll the toolbar independently while retaining meaningful space for the document.
- Reveal the complete selected tab and Close on relevant selection, restoration and geometry changes. Preserve intentional strip browsing through unrelated updates. Each pane selects its own document. The current pane owns document commands.
- Use the existing per-view media snapshot for restoration. Separate views of the same physical file have independent positions. Preserve the [implemented precedence](README.md#ownership-and-precedence) for existing and new views, moves, explicit Presets and Last File. Accept clamping to the actual scroll range.
- Keep the improved native drag diagnostic fixture. The two original failures to initiate a drag remain unexplained. The original interaction passed four of six trials, then six of six each on DD-1 and DD-2A. Neither native initiation nor insertion changes were justified.

## Boundary

Product approved these functional guarantees. Tab and toolbar geometry remained provisional. Only DD-2B presentation under C1A–C4A is commissioned. Its exact calibrations require review. The earlier [qualifications](README.md#qualifications-and-product-review) continue to apply.
