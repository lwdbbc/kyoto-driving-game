# R70 — vehicle accident inspection returns to the same trip

The R69 inspection terminal used the same irreversible end-of-trip path for every traffic case, including an ordinary witnessed car-to-car impact followed by cooperation. Keep dispatch, actual patrol and officer approach/check, but resolve an ordinary vehicle-only accident to the existing in-game release path. The player does not need to restart, and the already-recorded repair expense is never charged twice. A collision is a vehicle incident only if the actual collider belongs to the live traffic vehicle roster, not a road boundary, roadside object or an already active police car; static collision fees and existing numerical repair method remain unchanged.

For each witnessed vehicle contact, record actual pre-contact relative position, orientation and speed. Clear rear-end/being rear-ended/reversing cases receive a **game-only** responsibility label; ambiguous geometry stays “责任待定”. The label appears on release as a short nonblocking cue and persists in the trip's traffic record. No real-world legal assessment or additional fee. Case eligibility is based on the current incident and cooperation, not old historical records. Ordinary contacts alone don't become escape pursuit on count; major new offenses, actual person impact, or confirmed departure retain the existing serious case logic.

## Actual game entry regressions (mobile-size Chromium; controlled existing NPC / scene objects, not iPhone Safari)

| Case | Observed |
|---|---|
| Rear-end 18.7 km/h contact | Patrol and officer visible, check at 8.85 gameplay seconds, game responsibility recorded, original 1,500 repair charged once, no end panel; real reverse input moved 1.29 m afterward |
| Offset rear-end 30.2 km/h contact | Patrol and officer visible, check at 9.45 s, responsibility recorded, original 3,000 repair charged once, no end panel; real reverse input moved 1.29 m |
| Actual roadside tree contact | Original 500 repair, zero game driving points, no accident/police case, still driving after 8 seconds |
| Actual road-envelope edge contact | Original 1,500 repair, zero game driving points, no police, no end panel |
| Confirmed continued departure after actual vehicle collision | Existing pursued outcome and settlement still reached |
| R69 pedestrian incident departure stage | Existing severe scene and real closure retained: 4.65 s moving after confirmed departure, 6.90 s low-speed to closure, 20.30 s settlement |

Game-only assessment unit assertions cover frontal rear-end, rear-car contact, reversing into stationary car, uncertain/side contact. No production deployment or main merge. iPhone acceptance pending.
