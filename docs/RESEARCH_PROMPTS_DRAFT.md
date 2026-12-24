# Prompt nghiên cứu độc lập · bản nháp

Chưa nhận được Ninja-Village-Restoration.md. Bốn câu hỏi dưới đây xuất phát từ chứng cứ đang có. Chưa gán mã B00–B03 hoặc coi đây là phiếu theo Section B hay prompt chuẩn Section C. Mỗi khối tiếng Anh dùng riêng được. Chỉ cung cấp những trích đoạn bạn được phép chia sẻ. Không gửi hồ sơ người chơi, thông tin đăng nhập hoặc bản sao lưu.

## Xác định phiên bản và phạm vi chứng cứ

```text
You are auditing sources for a faithful offline restoration of Ninja Village in Godot. Determine which supplied evidence identifies a particular game build and which evidence cannot establish the owner's intended edition.

Use only the owner's authorized materials. Request the relevant excerpts if unavailable. The inputs are ORIGINAL_DATA_INVENTORY.md, research/APK_INVENTORY.md, research/collection/recovery02/BAO_CAO_PHUC_HOI.md, the version field of research/collection/recovery02/device_pull/resource_cache.lst, and the package metadata and hashes of the three locally owned APKs. A is com.gfinder.ninja 1.0.6 code 7. B is com.dygame.hzyz 8.1 code 13. C is com.pn.web 8.1 code 13. The supplied cache manifest reports 81041. The C observation report identifies server S84. Treat these as claims to check independently.

Separate APK package, version code, localized title, asset revision, capture session and server. Compare the manifest values and hashes with their cited sources. Determine whether any evidence actually binds cache revision 81041 to the S84 footage. Look for contrary evidence. Do not infer an edition from a similar title, matching resources or the availability of more files. Do not select a target on behalf of the owner, access a server, request credentials, modify files or implement gameplay.

Return a source matrix, a conflict list and the smallest missing artifact or owner decision for each unresolved issue. For each claim cite the exact file and field, checksum or video timestamp, give the check another reviewer can repeat and classify it as VERIFIED, OBSERVED, INFERRED, EXPERIMENTAL, UNKNOWN or REJECTED. If inputs are missing, identify them explicitly and leave the claim UNKNOWN.
```

## Quan hệ giữa thẻ và hình nhân vật

```text
You are checking original portrait references for the offline restoration of PocketNinja, package com.pn.web 8.1 code 13, APK SHA-256 34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b. Work only with owner-authorized C materials. Request missing excerpts by name.

Inputs are the C atlas metadata under assets/TP/*.plist, research/phase03-c81/SKILL_DATABASE_C81.json (forms and evolutionSteps), research/collection/recovery02/data/hero_collection_436.json, the optional C81-frame-index.tsv, and relevant collection and evolved-character screenshots. An earlier scan found one exact <heroId>_big.png frame name for each of 436 roots and no such exact name for 437 evolved forms. Independently check those counts and test the limitations of the naming rule.

Trace at least two complete evolution chains using actual IDs. Compare exact frame keys, atlas texture references, duplicate names, any explicit art identifiers, parent relations and observed images. Distinguish a file-name match from proof of what the original client displays. Do not assume evolved forms inherit parent art. Do not substitute B assets, generate artwork, bypass protection, modify packages or implement a fallback.

Return a table with each sampled form ID, root ID, source field, atlas path and key, observed screen or timestamp, alternative explanations, and the next evidence needed. Record counterexamples and unresolved cases separately. Cite repeatable checks and classify each finding as VERIFIED, OBSERVED, INFERRED, EXPERIMENTAL, UNKNOWN or REJECTED. If a source is unavailable, say so and do not invent results.
```

## Hình ảnh và tương tác của màn hình gốc

```text
Audit original screen evidence for an offline Godot restoration of PocketNinja com.pn.web 8.1 code 13. Restrict the observations to the owner's C client materials. The recorded server is S84. Do not assume that the unpatched APK and recorded client have identical assets.

Ask for any missing inputs. Use research/gameplay-runtime/evidence/videos/guest.mp4 and tutorial.mp4, the screenshots continue.png, intro.png and begin.png under research/gameplay-runtime/evidence/screenshots/, and metadata for assets/TP/VillageMap.plist, VillageMapBuild.plist and assets/ccb/ from APK C. Use research/gameplay-reference/UI_REFERENCE_MAP.json only as a lead because it also references package A. Do not substitute screens or layouts from A or B.

Document the visible order of guest entry, server selection, initial choice and village arrival. For each independently witnessed transition record the timestamp, source resolution, visible label, control bounds in source pixels if measurable, touch evidence, and next visible state. Separate cuts between recordings from continuous interactions. Identify any directly supported asset-to-screen mapping. State what cannot be determined about hit boxes, animation timing, default account state or navigation. Never reconstruct missing art, use a screenshot as a playable interface, contact a server, publish private information or write gameplay code.

Return a compact transition table, asset evidence table, contradictory observations and minimal additional captures needed. Cite each exact source. Classify each claim as VERIFIED, OBSERVED, INFERRED, EXPERIMENTAL, UNKNOWN or REJECTED. Do not claim that an unavailable video has been reviewed.
```

## Đội hình và điều kiện mở ô

```text
Independently assess formation capacity in owner-supplied PocketNinja com.pn.web 8.1 code 13 materials for an offline restoration. Use only original C observations and applicable C data. No other APK, remake, simulated battle or test expectation may serve as proof.

Request any missing files. Check research/gameplay-reference/FORMATION_UNLOCK_REPORT.md against research/gameplay-reference/evidence/ui/runtime/lv5.png, evidence/new/home6.png, evidence/new/boss35.png and evidence/new/end10.png relative to research/gameplay-reference/. Also inspect research/gameplay-runtime/evidence/videos/team.mp4 and the supplied C user and config tables under research/skill-effect-recovery-02/data/decoded_EN/ if available.

Distinguish player level, ninja level, occupied slots, available slots, visible locked slots, beast slots and skill unlocks. Test whether the evidence proves an unlock exactly at level 6 or only proves availability by that level. Determine what the level 11 label actually demonstrates. Identify any contradictory readings, missing transitions, tutorial effects or server-specific conditions. Never extrapolate a fixed team size or full level table. Do not change a save, contact a server, or implement rules.

Return a per-observation table with source path, frame or timestamp, visible values, interpretation, competing explanation and repeatable check. Classify each claim as VERIFIED, OBSERVED, INFERRED, EXPERIMENTAL, UNKNOWN or REJECTED. State exactly which transition still needs recording. Leave unsupported thresholds UNKNOWN.
```
