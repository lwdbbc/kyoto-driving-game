# R69 — fictional chase pacing calibration

User acceptance of R68: improvement obvious; continue balancing visible play, not real-world traffic enforcement.

## Measured issue

R68 immediate-departure fixture had the first response at gameplay time 0.20 s, confirmed departure at 3.55 s, both additional units appearing at 3.55 s, player motion above 2 km/h for just 2.90 s after the confirmed departure, first subsequent low speed at 6.45 s, closure at 14.95 s, settlement at 20.85 s. Increasing NPC counts immediately compressed the interactive portion, while the existing closing animation consumed 8.50 s between first low speed and full physical closure. This is game telemetry only, not real police behavior.

## Parameter study

Mobile-sized Chromium, same controlled game incident, same input sequence, 0.05 s physics ticks. Temporary browser-local override of the two presentation delays, unchanged actual driving physics. Two scene variants (immediate departure and short pause) each at four candidate intervals. All eight runs produced a settlement and had no JavaScript errors, overlapping extra-car collision volumes, control-lock flags or off-road poses. Timings from the actual game's telemetry, not wall time or human-player performance.

| additional scene beat (s) | moving after confirmed departure (s) | first low speed to actual closure (s) | settlement since scene start (s) | short-pause settlement (s) |
|---:|---:|---:|---:|---:|
| 0 (R68) | 2.90 | 8.50 | 20.85 | 13.95 |
| 1.2 | 3.90 | 8.00 | 20.70 | 13.95 |
| 2.4 | 5.05 | 7.85 | 21.85 | 13.95 |
| 3.6 | 6.25 | 7.35 | 20.35 | 13.95 |

The longer candidate offers more playable motion in this one scene, but delays the first additional vehicle more; it is not a robust claim that longer is always better. Adopt the conservative intermediate beat and shorten it continuously with accumulated confirmed in-game incident score, using the existing 49 and 71 point calibration anchors. Extra visible entry is offset by a short beat rather than displaying all vehicles at once. First response, actual collision constraints, existing voluntary-stop/inspection and low-speed closure logic are unchanged; if actual containment is already complete, do not wait for a third vehicle. No new fees, gameplay penalty levels, objective indicators or control restrictions. No changes to scenery or real-world rules.

## Final implementation verification (fresh browser)

R69, same immediate-departure fixture, dynamic game-score beat rather than the fixed candidate in the sweep:

| measurement | R68 | R69 |
|---|---:|---:|
| First response | 0.20 s | 0.20 s |
| First visible additional car | 3.55 s | 5.60 s |
| Next visible additional car | 3.55 s | 6.35 s |
| Actual movement above 2 km/h after departure | 2.90 s | 4.65 s |
| First low-speed to true closure | 8.50 s | 6.90 s |
| Full settlement | 20.85 s | 20.30 s |

Motion +60.3%; non-moving/closure interval -18.8%. First response unchanged; total settlement -0.55 s. This is one controlled scene plus the short-pause variant and regression cases, not statistical player behavior or iPhone performance. Final acceptance remains iPhone real-device play. Only the development branch and test package may change.
