# DD-0B · Product approval

**Approved 12 December 2026. A1B is implemented and approved in full.** Product accepted the [implementation and reported verification](README.md) at `e71d668106cbee3cb486de9d12403e74f64acd10`, including production `8a874191ca70784a79ff456549328b12b55c4727`. [DD-0A approval](../dd-0a/approval.md) remains in force.

## Accepted implementation decisions

- Establish filesystem-object continuity through the open handle during a live managed move.
- Record the newly verified identity within the existing recovery journal.
- Retain exact identity and applicable byte-digest checks during recovery.
- Require Library recovery when an interrupted operation lacks sufficient evidence, including when creation time differs before the verified identity has reached the journal.
- Refuse completion when filesystem, work-state or journal evidence is contradictory.
- Integrate recovery-draft relocation into the existing managed operation.
- Protect destination drafts before retiring original records.
- Refuse moves when destination protection cannot be established safely or an existing destination draft would be displaced.
- Include unopened descendant drafts in managed folder operations.
- Accept conservative refusal when unreadable profile-draft data prevents safe relocation assessment.
- Retain the approved DD-0A restricted-exit safeguard and revised authorization fixture.

The separate [Windows replacement refusal](../dd-0a/authorization/README.md), [synthetic redo observation](renderer/README.md) and all other applicable verification qualifications remain open.

## Next boundary

Only [DD-1 · Sidebar refinement](../strategy.md) is commissioned. Stop for Product review before DD-2A. Publication requires separate final authorization.
