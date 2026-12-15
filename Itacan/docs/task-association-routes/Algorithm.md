# Choosing what to show

[Review](Review.html) · [Source and consumers](Architecture.md) · [Decisions](Decisions.md) · [Delivery and checks](Strategy.md)

**Recommendation.** Compare distinct associations within one panel. Keep the primary name and find the smallest set of ancestor names, in their original order, that identifies that association among its remaining peers. Prefer the closest useful names on ties. Measure meaning in names, separately from the space the control can actually display.

The approved contract fixes the outcome for ordinary cases. The precise identity, context, exceptional fallback and preview policies below are recommendations for [Product review](Decisions.md).

## Alternatives against the same collections

| Method | East and West share Plans / Drawings / Structure | A/Flat, B/Flat and C/Cabin all contain Notes.md | Four combinations of A or B with Flat or Cabin | Assessment |
| --- | --- | --- | --- | --- |
| Current origin and tail | Both Home labels read P › … › Drawings › Structure | All three keep owners and folders | Three names each | No peer awareness. Even a single task pays the cost. |
| Shortest unique **contiguous suffix** | East › Plans › Drawings › Structure and its West equivalent | A › Flat, B › Flat, Cabin before the file | Both parents required | Straightforward reverse trie, but common intermediate ancestors remain. |
| One varying depth for the group | East / West after skipping equal levels | First variation Flat, Flat, Cabin leaves a collision. Searching farther can use A, B, C for everyone | No single depth succeeds | Useful fast case. Unequal depths, repeated parents and combinations require a fallback. |
| Greedy recursive split | East / West | First separate Cabin, then add A or B to Flat | Both parents required | Can retain redundant Flat after A or B already distinguishes it. Results depend on split policy. |
| **Shortest independently identifying names** | East › … › Structure and West › … › Structure | A › … › Notes.md, B › … › Notes.md, Cabin › Notes.md | A › Flat › Notes.md, A › Cabin › Notes.md, B › Flat › Notes.md, B › Cabin › Notes.md | Minimum named context per association under the rule below. Handles different depths and several peers without a pairwise ordering dependency. |

“Shortest” here means **fewest names needed to explain which actual route this is**. Counting only final string collisions could leave one arbitrary Flat unqualified or give two owners different labels just by choosing different common ancestors. A common name supplies no evidence. Shortest character count also favours abbreviations that tell the reader less. The [bounded model and output](evidence/probe.json) include the brief's five cases, three-way and four-way sets, unequal depths, case and width variants, and a three-axis counterexample.

## 1 · Keep identity separate from spelling

Build an immutable descriptor from a permitted record, within its library session. Keep the task ID for row binding. For a live association use a structured tuple of **exact logical owner path, destination class (root or source), exact physical path or empty root**. Use the same key across different task IDs. Keep the original kind prefix of the owner, e.g. `Projects/Research` versus `Resources/Research`. A record with either missing flag gets a separate unavailable identity carrying both live and remembered fields and which part failed. Never merge damaged records into a working association by display string.

Build an ordered vector with roles and exact text. The logical owner is first. If the physical workspace differs, add its name and role, then every physical component below the root. An attached reference `Projects/Forest survey` + `Resources/Research/Papers/Methods.md` therefore has four names. The last is primary. A root has one. Preserve a complete typed description such as “Project Forest survey · Resource Research / Papers / Methods.md”, even if a shorter current `full` string would conflate the kinds. The existing [workspace contract](../../contracts/workspace.cjs#L1) still decides where it opens. Do not query directories, infer kinds from extensions, change path spelling or write a display key into work data.

For **comparison only**, use a common deterministic display key for primary, ancestor and heading names. The model uses NFKC, locale-independent lowercasing and trimmed, collapsed whitespace. Preserve original Unicode, punctuation, accents, case and extensions everywhere the user reads or activates the route. This catches composed/decomposed, case, width and spacing variants without conflating paths. Lowercasing is imperfect for special case mappings. Different scripts, confusable glyphs, bidi controls and every font-specific similarity cannot be inferred reliably from it. Isolate name runs from separators, keep exact text inspectable and test real scripts. Avoid blanket accent removal and speculative transliteration. See D3.

## 2 · Discount only context the user really has

- Feed the actual ordered [panel groups](Architecture.md) and current disclosure map into the comparison. A closed section contributes no competitors. A row outside the scrollport contributes exactly as a row at the top. Scope each input and cache to the current session and host.
- Collect a bucket per normalized primary. Count each association once, with its occurrences. Two tasks on Forest survey / Fieldwork / Canopy.md stay “Canopy.md”. A closed Completed task in River transects changes nothing. Opening it makes **both** Forest rows “Forest survey › … › Canopy.md” and the River row “River transects › … › Canopy.md”. Closing reverses all three.
- Credit an Open workspace heading only when it represents the occurrence's actual owner and its displayed name identifies that owner among the relevant headings. Two occurrences are separated by context if **both** are under different such headings. Same heading, identically spelled headings, an absent heading, or a peer under Future, Completed, a due date, Oath or In Plan still require comparison. A common Project or Desk header can suppress its own repeated root, but cannot distinguish two rows inside it. A folder being browsed, the current document, an importance bar or an arbitrary task title proves no ownership.
- For an association repeated under several contexts, test against the union of peers that conflict with **any** of its occurrences. Use the same distinguishing names for those repetitions. Thus a grouped and an ungrouped copy cannot make an ungrouped competitor look unique. A fully redundant workspace root keeps its present title description only when genuinely unambiguous. Reintroduce a passive qualified root if needed. No phantom focus stop.
- Compute this without all row pairs. Within a bucket mark an identity with its sole trusted heading, or “unscoped” if any occurrence lacks that heading. A scoped identity competes with its own heading and all unscoped identities. An unscoped one competes with the entire bucket. Count unique associations per signature globally, unscoped and per trusted heading. For a scoped query use its heading count plus the unscoped count. Recheck heading uniqueness when grouping changes.

## 3 · Find the shortest meaningful route

1. **Unique after context.** Use the primary, subject to the established redundant root and unavailable treatments. If an association has peers, qualify each conflicting identity. Never let record order pick a bare “winner”.
2. **Use known semantic differences.** For the same exact physical path with different logical owners, compare the **owner slot**. A physical Resource name appearing inside a Project route does not make that Resource the logical owner. Use Forest survey and Research respectively, with an explicit Project/Resource qualifier if the names collide. For a root versus a nested homonym, use the known root role. For same-owner local versus attached paths whose names coincide, disclose physical origin with its role. Carry such required cues through the remaining search. Test for conflicts against the entire relevant bucket, including third parties.
3. **Try one ancestor.** Enumerate candidates from the immediate parent outward. A candidate is evidence only if no competing full route contains that same normalized ancestor name before the primary. Count occurrences once per identity even when a name repeats in that path. Use the first unique candidate. Retain the actual positions for rendering.
4. **Try two ancestors.** If the first pass fails, index all ordered pairs of ancestor positions, including nonadjacent pairs. Compare against **all** competing identities, including ones solved earlier. Choose the unique pair with nearest inner ancestor first, then nearest outer ancestor. Order by position from the leaf, independent of row order, locale sorting and viewport. Equal names at two positions are legal. Never use an ellipsis count alone as evidence.
5. **Render in original order.** Insert a single omission marker between retained names if at least one internal component was skipped. No leading or trailing marker. Render a literal filename “…” as data, with an accessible spelling or qualifier if necessary. Keep tokens structured so a filename containing › cannot create a fake jump. Verify final displayed signatures including roles and context. Escalate residual collisions instead of silently publishing duplicates.
6. **Hard cases.** A shorter path can be wholly contained in a longer one, e.g. P/Map.md and P/Archive/Map.md. First use a truthful relationship like “directly in P” versus “Archive”. With no adequate two-ancestor signature, apply D5. An exhaustive unbounded subsequence search would grow exponentially. The minimum guarantee covers one- and two-ancestor solutions under the evidence rule, not arbitrary compression of every possible library.

A mixed-depth set illustrates the tie-break. With P/East/Logs/Notes.md, P/West/Notes.md and Q/North/Station/Logs/Notes.md, Logs is repeated. East, West and Station each suffice. Station is closer than North or Q. Adding a fourth P/North/Station/Logs/Notes.md can change the third label without changing that task.

## 4 · Fit hover and keyboard into three names

Reserve the primary and the required distinguishing names first. If they exceed three names, leave the longer persistent line visible and use the D5 cue in both places. Keep the primary, any required logical owner and the nearest distinguishing names that fit. Otherwise fill spare slots with the nearest unused parents, preferring physical origin for an attachment. Restore original order and gap markers after selection. Do not duplicate names just to reach three. Gap markers and role words carry no additional location name.

| Complete association | Persistent example | Pointer and keyboard preview |
| --- | --- | --- |
| Forest survey / Fieldwork / Canopy.md | Canopy.md | Forest survey › Fieldwork › Canopy.md |
| River transects / Logistics | Logistics | River transects › Logistics |
| Forest survey / East / Plans / Drawings / Structure | East › … › Structure | East › … › Drawings › Structure |
| Forest survey / Research / Papers / Methods.md, shared physical destination | Forest survey › … › Methods.md | Forest survey › Research › … › Methods.md |
| A / Flat / Notes.md, all four owner/folder combinations | A › Flat › Notes.md | Already complete. Suppress an identical preview unless clipped. |

A role word must clarify a real type. The three-name limit cannot be evaded by packing several ancestors into one string. A typed, unabridged description and an explicit full-location view remain separate from this preview. A short popup cannot safely be the sole way to inspect a long or ambiguous destination.

## Edge cases that change the answer

| Case | Outcome to verify |
| --- | --- |
| Same filename in two folders, or a folder actually named Notes.md | Compare full components including the extension. Qualify using parents. The task record has no reliable file/folder flag. A folder can end in .md. Siblings with exactly the same path cannot be two different live entries in an ordinary directory. Replacing an object at a path is beyond current path identity. |
| Project Research and Resource Research | Keys and ownership differ even under identical headings. Show “Project Research” / “Resource Research” when needed. Roots stay passive. A physical origin matching the logical owner's spelling needs both roles in complete text. |
| Project A and B attach the same Research folder, with its own Resource task | In ungrouped Home compare three owners. A sees A and the Resource, B sees B and the Resource. The Resource sees only itself. A shared physical destination can open in the same context for both tasks. Distinguish ownership without changing that navigation. |
| Project-only association under a Project heading | No repeated root line while safe, full information on title. If a folder or another owner has the same primary, restore the typed root cue, retaining note semantics. |
| Two broken Notes.md references, or a live file named Location unavailable | Keep warning and separate Relink. Use remembered primary and then remembered qualifiers when needed to distinguish broken sources. Mark them as former locations. A warning must never be treated as an ordinary filename. With no permitted remembered path give status only. |
| Location lost, owner lost, external change, unsupported entry | Preserve separate flags, warning, available live command and existing recovery exactly. Do not synthesize a file type, expose an inaccessible location from another row, auto-repair, or rewrite the record on hover. |
| DATA.md and data.md, composed and decomposed é, full-width Notes | If the comparison key collides use real parent differences. If even full normalized paths coincide, preserve exact spelling, role and D5 cue. No assumption about filesystem case or Unicode equivalence. |
| ``East/West × Red/Blue × Draft/Final`` above Map.md | Eight valid destinations. For any choice of two ancestors another route shares both. All three independent axes matter. Three names including Map.md cannot identify them by names alone. [The probe](evidence/probe.json) returns eight explicit unresolved values. D5 preserves a cross-reference between label, preview and full view. |
| Deep paths, repeated ancestor words, RTL and very long unbroken strings | Compare ordered positions, isolate each direction, wrap the meaningful components if necessary. Keep full text selectable and scrollable. Never derive navigation from text, indexes, direction or truncation. |

## Cost and limits of the experiment

[Node model](evidence/probe.mjs) · [All repetitions](evidence/probe.json). This isolated model accepts ordinary active paths with no heading or attachment-specific overrides. It measures grouping by primary, exact path deduplication and one/two-name indexing. It asserts order reversal, uniqueness of resolved labels and representative outcomes. It deliberately returns null for unresolved cases. No proposed UI or policy has been shipped.

| Synthetic distribution | 1,000 rows | 10,000 rows |
| --- | ---: | ---: |
| All different primary names | 0.81 ms | 7.31 ms |
| Repetitions of 100 paths | 0.23 ms | 0.37 ms |
| One shared primary, one distinguishing ancestor | 1.89 ms | 22.30 ms |
| Two distinguishing ancestors needed | 2.81 ms | 32.35 ms |

Windows, Node 24.22.1, median of seven timed calls after two warm-ups. Paths were allocated before timing. These measurements exclude real eligibility, sorting, role and context processing, row construction, layout, accessibility and paint. They are directional evidence only. A 10,000-item collision group can consume more than a frame even without rendering.

For N occurrences and U distinct ordinary paths of depth D, the comparison pass is linear in input characters plus O(U × D) single-name work. A bucket that needs pairs costs up to O(U × D²) signature operations with corresponding temporary storage for that bucket, before string costs. Process one bucket at a time. Avoid pairs for solved buckets. Bound work for extreme depth by switching to the explicit full-location fallback under a measured budget. Never quietly discard distant ancestors. Keep an initial simple panel pass, then profile grouping, comparison, changed controls and layout separately. Reuse unchanged bucket results for membership-neutral edits if real timings warrant it. No persistent index, filesystem scan, global listener per task or background service is justified by this model.
