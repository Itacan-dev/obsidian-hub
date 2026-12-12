# Document Desk investigation · historical record

This is the pre-approval investigation of `62d2c63627e53040ea492696ad6f7e91fd237659` on 12 December 2026. Its recommendations, 13 discussion questions and proposed sequence reflect that moment. See the [refinement index](../README.md) for subsequent Product decisions.

- [Investigation and appendices](Investigation.html) · [portable comparison gallery](Gallery.html) · [original decision register](Decisions.md) · [original strategy](Strategy.md). Open the HTML locally. The gallery embeds all 103 original renderer PNGs once, including 22 Hub / Obsidian reference images. Its download links supply the original bytes.
- [Evidence guide](evidence/README.md) · [capture index and image digests](evidence/index.json) · [HTML verification](evidence/verification.json) · [measurements and fixtures](evidence/standalone/) · [host probes](evidence/prototype/prototype-evidence.json).
- [Source investigation](evidence/report.md) · [prototype](evidence/prototype/prototype.md) · [navigation and reproduction traces](evidence/navigation/navigation.md) · [persistence and interruption traces](evidence/persistence/persistence.md). The [late undo](evidence/persistence/undo.jsonl) and [rename controls](evidence/persistence/rename.json) belong to separate correction batches.

## Provenance and replay

The supplied review archive had SHA-256 `34f05b84b5b3f5e7d30d5e40ad413ab136d90b5785a7db7d2e2ad037cb9e42d1`. Its 53 files are represented here by 51 files. The two duplicate Markdown register and strategy entries are byte-identical to the files at this directory's root. The ZIP, loose images and disposable data are intentionally omitted. [Checksums](SHA256SUMS) cover preserved inputs. Run `node verify.cjs` here to check files and each embedded PNG against the original index.

[Additional historical probes](support/) include the original isolated persistence scripts and Hub fixture preparation and input sources. Run only from a disposable copy of the probes in temporary storage, never from this archive. The persistence scripts resolve dependencies from the ordinary Itacan working directory and write output beside themselves. The Obsidian steps are historical fragments for the isolated host described in the prototype appendix. Local generated launchers, machine-specific paths, installed binaries, dependencies and vaults are not part of this archive. No personal vault is a test target.

The historical cleanup of the disposable Windows profiles and test runtime was blocked by automatic approval review. They remain an environmental qualification. No cleanup was retried as part of preservation.
