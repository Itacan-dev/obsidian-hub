# Document Desk · publication and formal closure

**Published to development main and formally closed on 13 December 2026.** Product approved the final consolidation, all 14 of 14 implemented decisions and all 7 of 7 implementation batches. Live Preview is the initial default for new Markdown views without a saved choice. Phase 8 remains deferred and unstarted.

[Decision and implementation index](../README.md) · [Final Product acceptance](acceptance.md) · [Reviewed closure report](README.md) · [Verification and build fingerprints](verification.json)

## Publication chain

| Record | Git revision |
|---|---|
| Previous main | `62d2c63627e53040ea492696ad6f7e91fd237659` |
| Approved production | `a2145926699c85a75b1f57bb3ee5ddcda1980c5c` |
| Reviewed candidate | `008193ea61e371d7ad963fbc91cb99fe1d4fbc6f` |
| Product acceptance and confirmed first publication | `a57ee4a63281d695aff83fdcbfe98d03b62d1452` |

The ordinary checkout advanced main by fast-forward, preserving the 27 reviewed commits and the separate documentation-only acceptance commit. A fresh `git ls-remote --exit-code origin refs/heads/main` after the push confirmed the acceptance revision on origin. Local main and origin/main agreed. The commit adding this receipt and updating the index is the documentation-only closure revision. Its [file history](https://github.com/Itacan-dev/obsidian-hub/commits/main/Itacan/docs/document-desk-refinement/closure/publication.md) identifies it. From Itacan, use `git log -1 --diff-filter=A --format=%H -- docs/document-desk-refinement/closure/publication.md`.

## Publication checks

- The published history contains the reviewed candidate. All changes from previous main belong to standalone Itacan. The original investigation, individual batch records, corrections, approval files, [historical evidence](history.json) and reviewed closure report are preserved. The local, unstaged `docs/phase-7/implementation-7-3/light-location.png` remained outside publication with SHA-256 `8d7899b2e9c813d20c21a5798587f6cd2229aedbf20aa66772a62c606651578d`.
- The main-process, contracts and renderer tree IDs matched approved production. After publication, `npm.cmd run build` succeeded. The independent build comparison matched 82 outputs, 28 main-process files, nine contracts, the renderer index, all eight recorded artifact fingerprints and nine previously recorded [launcher hashes](launcher.json).
- Lazy-loaded `desk-6CWUAKOX.js` matched SHA-256 `9a3e5d254d2e903a36b8758ad7edfa194fb69f5b9c41546cca99fa91caf5192f`. The [offline verifier](verify.cjs) passed 15 PNGs and eight comparisons without page errors. The accepted [regression record](verification.json) applies to the identical production trees. Publication did not repeat the comprehensive campaign.

## Continuing qualifications

All [reviewed qualifications](README.md#qualifications-and-publication-boundary) remain in force. The [mode discrepancy](attempts.json), [Preset menu detachment](drag.json), historical drag failures and other intermittent observations remain unresolved. Successful retries establish no correction. The accepted editor and presentation boundaries, persistence and recovery limitations, accessibility and platform coverage gaps, dependency review, artwork and distribution restrictions still apply.

GitHub reported 34 repository-wide dependency alerts during publication, including 10 high, 17 moderate and seven low. Their applicability to standalone Itacan was not assessed. This development publication carries no commercial release or comprehensive release-readiness certification.
