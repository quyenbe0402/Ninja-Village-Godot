# UNKNOWN_COMBAT_MECHANICS — Original mechanics not recovered

Date: 2026-12-20 · Scope: original C 8.1 battle rules and evidence limits for `SEQUENTIAL_BP_V1`.

The repository contains **no direct C 8.1 battle log, replay or contact sample**. C 8.1
client code only displays server-provided replays (`NinjaWarsProcessLayer`,
`returnWarsProcessDataSuccess`), and C 8.1 provides skill/equipment data only. The only
battle sample (14 rounds / 39 actions) is from **APK A Ninja Coming 1.0.6** (Egret/JS);
videos are cross-version observations. See `COMBAT_EVIDENCE_PROVENANCE.md`.

## 1. Unknown or unverified original mechanics

| Area | What is unknown | What SEQUENTIAL_BP_V1 does (experimental policy) | Evidence status |
|---|---|---|---|
| Collision formula | Exact original server formula for basic/clash damage, rounding and ordering | `damage = min(BP_A, BP_B)`, both updated atomically from the same pre-collision state, no extra rounding | `INFERRED_VALIDATED` for APK A sample 14/14; cross-version video 84/84 `OBSERVED_LOW`; not verified on C 8.1 |
| Active pair selection | How the original picks which units act/collide; whether reserves exist as a model | First living unit in ordered roster per side; only the active pair collides | Experimental; sample structure shows front unit and next-unit carry-over 14/14 rounds with a single clash (13/13 ordering/carry-over checks), but original rule is not proven |
| Pre-contact skill order | Whether skills run before collision and whose side acts first; how multiple skills are chosen | Active pair only, allies first then enemies; one during-battle skill per active unit per confrontation by rotating skill order | Experimental; sample has opcodes 2/3/7 before clashes that are not mapped to skill IDs |
| Pre-contact effects vs collision | Ordering between deferred effects, pre-contact death and collision | Deferred effects at start, then pre-contact skills, revivals, replacements, then collision; no collision with dead target | Experimental |
| Revival rules | Original revive timing, which unit may revive, revive limits, poison interaction | Living unit that did not act pre-contact may use one revival skill (types 19/20) once per confrontation; `maxRevivesPerUnit` cap (default 1, max 10); poison blocks revive; revivals run before winner determination | Experimental; APK A sample has no opcode mapping for revives |
| Tie handling | Original behavior when both active units reach 0 BP, with/without reserves | Both are eliminated; continue with next living units if any; `draw` when neither side can continue; `draw` if final units both die and no revival keeps a side alive | Experimental; explicit note: tie policy is not promoted to VERIFIED |
| Winner / termination | Original victory condition, round/confrontation limit, timeout behavior | Victory after post-collision revivals; replacement before next confrontation; configurable `maxConfrontations` (default 100, max 10000) ends with outcome `safety_limit` and no forced winner | Experimental; sample 14 rounds does not reveal a round limit |
| Trigger/reaction ordering | Original ordering of on-death triggers, passives, death skills, counter/reaction effects and simultaneous eliminations | Reuses legacy trigger queue after each action/death; death processing before revivals; reserve units skip ordinary `enemy_ninjutsu_triggered` reactions (`trigger.reserve_skipped`) | Experimental; trigger order UNKNOWN in original |
| Team-target skill semantics in sequential mode | Whether team-wide skills should hit reserves and how targets are picked | Enemy target context is the first living enemy; team skills still see/affect the full ordered roster including reserves | Experimental; APK A opcodes not mapped |
| Ordinary/basic attack | Original non-skill damage source outside the clash | No separate ordinary attack is invented; only the collision rule and the 498 skill rules run | Legacy model has no verified ordinary attack; G1 remains |
| Type 13 A/B, type 22 gear ownership, type 42 eligibility | Original parameter/ownership/eligibility formulas | Unchanged from legacy: type 13 selectable A/B; attacker `gearPower` for type 2/22; type 42 does not prove Naruto identity; forms 15343/15346/16343/16346 unresolved | Still UNRESOLVED / INFERRED (see `docs/KNOWN_BUGS.md`) |
| RNG | Original random stream and probability policy | Deterministic remake RNG; sequential model adds no extra RNG draws and logs all draws | Experimental |

## 2. Evidence boundaries for the collision regression

- 14/14 sample contacts and 84/84 video pairs match `min` **when played pre-contact BP values from the records are injected**. This is not a replay of the full sample or videos.
- Sample rounds each contain one recorded opcode-4 clash; front/next unit ordering and BP carry-over match recorded events in 14/14 and 13/13 checks respectively.
- Full battle replay reproduction and skill activation reproduction are **not claimed**: sample opcodes 2/3/7 are not mapped to C 8.1 skill IDs, and no C 8.1 battle log exists.
- 0 direct C 8.1 evidence records exist in the repository.

## 3. Current classification

- `SEQUENTIAL_BP_V1` is `EXPERIMENTAL_ONLY`, model version `1`.
- The collision arithmetic is `INFERRED_VALIDATED` only in the scope of APK A sample + cross-version videos.
- All lifecycle ordering, revival, tie, replacement and safety-limit rules remain experimental and configurable where specified; none is promoted to `VERIFIED`.
- No fabricated formula, rounding rule, winner-forcing rule or post-termination action was added to fill these gaps.
