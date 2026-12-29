# R68 — game chase staging and visible movement

Scope: fictional game animation only; no new penalties, no changed R67 ordinary-vs-severe threshold, no changes to player steering, throttle, reverse, collision envelope, score-based forced stop or road network.

- A second virtual car can arrive at the authored game scene mark using an eased swept roll-in rather than rotating at a single point. Every intermediate pose must fit the existing game road and avoid the actual collision objects; if space closes, stop at the last valid pose. An already visible inspection car only uses the optional transition where there's enough game-space clearance; near existing contacts keep the prior proven behavior. An abandoned trial that attempted the transition at close range caused prolonged enclosure and was rejected.
- Existing validated closing animation uses acceleration/deceleration along its path; turns and rolling wheels, brake lights, and subtle body load now respond to actual animation speed. The third car shares meshes and textures but has independent wheel/lamp animation. The actual physical collision pose is never moved by this cosmetic body load.
- Short cues distinguish closing from ordinary pursuit; existing audio clip can accompany a real closure sequence. No internal counts or oversized HUD, no new audio asset.
- R67 eligibility and <=2 km/h with actual blocked arcs, 0.35-second hold, remain unchanged. No change to production branch/deployment.

## Identical controlled scene measurement (mobile Chromium, not iPhone Safari)

The browser loads the packaged entry, uses existing game vehicle and pedestrian, real integration and game inputs. Standard repeated scene uses a brief brake after the collision; immediate-departure variant uses only one physics tick of brake. 0.05 s game ticks. Distances are sampled from actual rendered car root/collision pose coordinates, not target speed; no collision is fabricated.

| Game scenario | R67 | R68 |
| --- | ---: | ---: |
| Brief pause: actual closure obtained | 11.50 s | 10.50 s |
| Brief pause: settlement | 14.95 s | 13.95 s |
| Immediate departure: first front unit travel after appearing | 0.00 m (rotates in place) | 4.64 m (rolls and turns) |
| Immediate departure: third unit actual movement | 11.44 m | 11.44 m |
| Immediate departure: maximum observed support displacement per 0.05 s tick | 0.00 m | 0.163 m |
| Immediate departure: review begins | 16.30 s | 15.00 s |
| Immediate departure: settlement | 22.15 s | 20.85 s |

Both revised runs reach officer gesture and actual settlement modal, no JavaScript errors, no programmatic trap flag. The alternate input case reverses 9.35 m while open and retains cumulative game records. Normal overtake at 47.03 km/h in the controlled 40 zone has zero offenses and no pursuit, ordinary sustained speeding uses one patrol (no heavy reinforcement), 1.8 km/h with open reverse path does not start blocked clock, 2.1 km/h with blocked fixture does not start clock, 1.8 km/h genuinely obstructed enters review after .35 s. These are game telemetry, not real-world driving figures or hardware testing. iPhone verification remains pending.
