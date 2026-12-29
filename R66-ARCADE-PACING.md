# R66 — arcade pacing and disposition balancing

The user accepted the R65 unified framework (20:08 local, 2026-12-29). R66 does not replace that state machine or change vehicle physics, road collision, input, scene layout, hidden counters, or the inspection commit guard.

The pure `r66ChallengeProfile` reads only the existing confirmed game event records. The same scoring facts drive review-time and the pacing of additional virtual vehicles; an unconfirmed challenge marker or scenery scrape cannot add severity. The 49-point instant-response anchor is the existing in-game major incident plus confirmed departure (25 + 24). There is no new real-world traffic rule or sentence.

Example game profiles (standard mode, not a real legal assessment):

| Game history | Points | Inspection animation after officer arrival | Cross-scene staging delay | Additional patrol staging delay | Extra fictional disposition cost |
|---|---:|---:|---:|---:|---:|
| Minor red light, willing stop | 10 | 1.80 s | n/a | n/a | 0 |
| Minor speeding + confirmed departure | 24 | 3.08 s | 1.43 s | 2.14 s | 4,800 |
| Major incident + confirmed departure | 49 | 3.70 s | no added delay | no added delay | 6,500 |
| Major incident + departure + renewed departure | 71 | 4.38 s | no added delay | no added delay | 8,400 |

The same actual collision surfaces and officer arrival are still required. Delays never disable controls or decide the outcome. As in R65, willing stops without departure have no extra disposition fee; free mode deducts no game currency. The final result adds a plain-language game severity; no technical pressure, pursuit rank, or unit counters are shown during driving.

`node deploy/tests/r66-pacing.mjs` checks monotonic timing/fees, boundedness, cooperative outcome and rejection of unconfirmed events. Run the R65 integrated tests using a freshly generated versioned release to protect both the stop-and-inspect and actual collision scenarios; browser tests are not iPhone device acceptance.
