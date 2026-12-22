# MasrMap coherent overhaul

Status: **local working revision**. No GitHub push, publication, or APK build was performed.

## What was preserved

The working `Board` and `MarkerBoard` engines, pointer/tap placement, geographic
Cairo metro, free-play modes, existing vector characters, rewards, leaderboard,
and legacy save data remain in place. Campaign attempts use fresh placement sets
so they do not erase free-play progress.

## Implemented as one system

1. **Audiovisual assets and regional identity**
   - 224 original SVG files: 135 governorate symbols/activity/scenes, six featured
     scenes, 82 stylized people portraits, and a narrator portrait.
   - Every one of the 27 provinces has animal, tree, flower, activity, scene and
     audio metadata in `campaign-data.js`.
   - `audio.js` adds 27 procedural regional themes with distinct modes, tempos,
     lead voices, percussion and activity signatures. Narrator lines use the
     existing voice picker, Arabic male/female preference and music ducking.
2. **Understated narrative**
   - Four prologue panels and ten interludes use river, reeds, stars, symbols and
     a recurring golden-thread visual motif. There is no explicit plot explanation.
3. **Levels and quests**
   - Ten sequential chapters: national map, geographic Cairo metro, Alexandria
     places, Dakahlia localities, routes, Port Said names, Luxor places, Giza
     names, Sinai places, and the final national rush.
   - Twenty-five persistent quests with unique-event tracking, XP, coins, points,
     badges where defined, and a quest log. Global discovery/read/club quests do
     not complete merely because a level opened.
4. **Expanded content**
   - 82 people (64 legacy + 18 additional), 66 new bilingual trivia records and
     six football clubs integrated into province/level themes and quests. The
     expanded catalogue feeds the original Faces of Egypt panel and placement
     hooks; football is not a disconnected mode. The content review corrected
   Ismailia's Arabic capital, Farid al-Atrash's birthplace and links, Necho II's
   Sais association, and several Arabic/temporal claims. Broad geographic
   features use an unassigned governorate label instead of a false single-province
   assignment; Zamalek is Cairo-based and linked to the Giza chapter.
5. **Invisible borders**
   - Internal administrative borders start hidden for every difficulty. Hard
     levels keep them hidden during placement and after locking. Piece shape,
     hints and the loupe remain usable without painting an answer border.
6. **Unified basemap grounding**
   - `basemap.js` defines `egy-artwork-800-v1`, one full-precision affine, a
     namespaced source registry, and quarantine metadata for `shippedD`,
     `shippedC` and `shippedBbox`.
   - Active playable geometry continues to use `d`/`c`; the broken legacy border
     set is not used. Places, cities, geographic metro and roads are labelled
     overlays in the same frame rather than independent basemaps.
   - Audited coordinate corrections were written back into the Python source
     catalogues. Place/city/road builders and the geographic metro builder now
     share `build/canonical.py`. Rebuild comparisons matched the corrected
     backups; road waypoint and Farafra alignment checks pass.

## Verification completed

- `node --check` passes for the changed JavaScript files.
- `node build/campaign_generate.js` passes its content integrity checks.
- `python build/generate_regional_art.py` generates and validates 224 SVGs.
- `node build/validate_basemap.js` passes 1,078 finite/bounds checks and 49
  affine round trips; data and metro affine metadata agree.
- `python build/audit_basemap_sources.py` confirms all audited coordinate
  corrections, region moves, road waypoints and content assets pass.
- `node work/domtest/smoke.js` passes the real page flow with no captured
  browser errors: prologue → campaign → national completion → interlude →
  geographic metro completion → all ten chapter launches → hard-border checks.
- `node work/domtest/quests.js` passes positive person, trivia, club, region,
  duplicate-suppression, real 27-province rush and free-play quest paths.

## Remaining limitations / assets to supply if desired

- **Portraits are original stylized illustrations, not historical likenesses.**
  Supply licensed portrait photographs or approved illustrations if realistic
  likenesses are required.
- **Narration is device text-to-speech, not a recorded voice pack.** A consistent
  offline narrator requires recorded Arabic and English narration or a licensed
  offline neural TTS voice asset. [NARRATION.md](NARRATION.md) records the
  evaluated free/AI options and the recommended prerecorded-audio path. Regional
  music and effects are procedural and need no external audio files.
- **The coordinate frame is unified, but the legacy GIS topology is not fully
  cleaned.** `build/basemap-source-report.json` records derived-anchor and
  polygon-overlap findings. A complete cleanup needs an authoritative shared-
  topology CAPMAS/ESRI boundary rebuild; the working playable paths were not
  blindly rewritten. Roads remain curated teaching corridors, not survey-grade
  geometry. Faiyum's legacy region membership is explicitly reported.
- Clearly supported corrections from the latest content fact-check are applied.
  Some legacy biographies and precise claims still need dated sources or further
  review. Governorate labels mean birthplace or strongest common association;
  `null` means that no single governorate is claimed.

## Rebuild and verification

```bash
node build/campaign_generate.js
python build/sync_coordinate_sources.py
python build/make_places.py
python build/make_cities.py
python build/make_roads.py
python build/make_metro_geo.py
python build/generate_regional_art.py
node build/validate_basemap.js --write
python build/audit_basemap_sources.py
node work/domtest/smoke.js
node work/domtest/quests.js
```

`work/domtest` is a test-only local jsdom harness, not a production dependency.
