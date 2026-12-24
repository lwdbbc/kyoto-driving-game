# R18 — mobile parking and sightseeing guidance

Parent: R17 `66dc7f7`. One focus: make the existing sightseeing workflow easier to operate on a small screen. No new road geometry, photos, vehicle, people, traffic, sound, steering, physics, police, costs, or save format. No production deployment or main merge.

- The original parking button becomes a context-sensitive two-line status: an upcoming attraction within 100 m, an actionable G entry only when the game's existing entry gate grants it, a missed-entry notice with no sudden stop/reverse direction, active entry guidance, aligned bay / P / handbrake / countdown / settled state. Forecasts and countdowns are noninteractive. The gas station retains its original G entry and existing fuel workflow. Safety/traffic and mountain reverse instructions remain authoritative.
- The existing right-side context action prioritizes G when eligible, the first legal viewing L when settled, then existing B departure after viewing, even if the visitor chose not to collect a stamp. Each action still goes through the original key handlers and parking checks. No automatic steering, parking, charging, album opening or departure is added.
- The roadbook displays actual sampled-road progress, distance to the original destination, next voluntary plan stop and estimate of outstanding sightseeing parking fees (no extra charges; actual fees depend on original rules). A passed entrance does not become an instruction to reverse.
- The postcard result now lets the player return directly to the still-parked car, keeping local photo/stamp, balance and position. Existing card save/share and original return control remain.
- Mobile touch handlers, quality toggles, camera, and 3D renderer are unchanged.

Acceptance: at the same approach to Gion, check the new notice and contextual G; miss the entry and confirm it becomes non-actionable. At a legal river bay, use P, B, wait 3 seconds, view the photo, check in, return, release handbrake. Review roadbook with classic plan and ensure red-light/head/steering/quality behavior stays intact on iPhone. Desktop browser emulation is not actual-iPhone acceptance.

## Verification before push
Actual Chromium mobile viewport 852×393, WebGL software rendering over loopback HTTP. Original R17 and R18 loaded without page errors or missing HTTP resources. Same fixture coordinates, camera and autumn/sunset mood for comparison screenshots; fixed positions are used for reproducibility, not a complete road drive.

- At 70 m before Gion: noninteractive preview. At 50 m: actual entry button G enabled, contextual right button G instead of reverse; clicked the button and the original entry state became gion. At 10 m: disabled missed-entry guidance.
- River legal bay: clicked contextual P then B, advanced simulation to 1.5s; both countdown and context action disabled, no fee. At 3s: original ¥200 parking fee charged exactly once (¥10,000 to ¥9,800). The new contextual L opened the existing real-photo album. 
- Clicked photo check-in, verified postcard preview and new return action; returned to car with one stamp and unchanged ¥9,800 balance. Context button B resumed departure; clicked to release handbrake. Routebook classic plan updated actual route progress/next site/remaining fee estimate.
- Both baseline and final candidate runs finished without page or HTTP errors. Verify physical iPhone response, frame rate and menu/steering separately; no emulator claim about real-device behavior.
