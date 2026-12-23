# Sixth-round traffic visibility correction
Base: 93d9043. Original five Mint CC0 GLBs are unchanged; see TRAFFIC_ART_TEST.md for their source and geometry license.

## Found
- On touch devices, 93d9043 initially selected economy unless a saved choice existed; its old traffic-art was active only in high. Standard mode did not show the five newly delivered shells at all.
- Old traffic-art only started requesting a shell within the encounter radius, and switched to an old shell outside a 36–58 m radius. Slow phone loading could finish after a vehicle passed. 
- Reset used default roots for the three extra vehicles until the first physics step: all three were visible at (0,0,0), briefly overlapping near the player. In reset we now call the original updateExtraTraffic(state,0) after the existing signal update. This calculates actual visibility from the existing route data with zero elapsed time; no vehicle movement, collision or route logic changes.
- Player, police and parked/stationary cars are outside the five dynamic traffic shells. Do not attribute those static vehicles to this traffic upgrade.

## Fix
- High and standard use the original five distinct curved GLB shells.
- When enabled, queue all five sequentially from the beginning of the route, not from a close camera trigger. Economy requests none when opened directly.
- High shells start at 82 m (bus 94 m), retain to 96/110 m. Standard starts at 70m, retains to 80m; distant objects fall back to old models.
- Standard and far high use a lighter uncoated material with the source color UV atlas. Near high (34/42m hysteresis) applies source normal and roughness textures, clear coat, per-pixel window reflection enhancement, and spinning alloy/steel radial hub detail made for each vehicle. No new texture files and no collision/AI/camera changes. Opaque tinted window treatment is deliberate: these body meshes lack a detailed interior. Existing braking and turn signals remain driven by original state.
- Economy restores the original shell and wheel track.

## Acceptance
Natural desktop Chromium test uses iPhone UA, touch, mobile landscape, WebGL actual context (SwiftShader). Open real index and click existing Demo; use normal advance() function from the engine, no manually placed game actors, player or camera. Check model activation and camera distance for lead/opposite/bus/taxi/truck. Device speed, Safari rendering and user ability to perceive the difference still require the actual iPhone. Parked sedans and police markings are not altered. 

Initial observed engine-run frames:
- t=0: player (-3.87, 0), lead at (-2, -14 world Z), camera distance 20.00m, five assets loaded/requested, 0 GLB errors. Only lead active, no overlapping extras; WebGL context true. 625 draw calls, 270,618 triangles. 
- t=9s: original demo traveled to s=62.239m; opposing blue sedan at z=-94.334 and camera distance 38.155m. Both actual lead/opposite have new shells.
- t=10s: s=71.765m, speed 9.435m/s, errors=0, opposing camera distance 20.289m, both vehicles detailed; 580 calls/270,456 triangles, context not lost.
- Captures: high-lead.png, high-opposite.png are raw renderer outputs from the mobile-emulated natural demo, no move/position overrides.
- t=16s: s=127.243m, original bus at world x2.15,z-153.6; distance32.472m, bus upgraded model present on its normal oncoming lane. Raw capture high-bus.png. No actor repositioning.
- t=20s in a second naturally advanced demo: s=164.040m, speed9.200m/s, errors0; taxi and kei truck both in camera frustum and active high shell, at x=-26.213/-16.200 and z=-234.4; camera distances 79.909/77.465m. This confirms preloading and early activation but is not a close visual inspection of these two vehicles.
- Exact cfc67c3 baseline replay t=16 used the identical demo controller and original 0.01s simulation steps. Player x=-2.00000000075577, s=127.24265191355892, bus x2.15,z=-153.60000000001128, camera distance32.47236827185295m: these match the R6 natural bus encounter exactly. No manual placement. 
- t=24s: s198.053m, errors0, all five models active and loaded; taxi/truck at distances48.623/44.499m, BUT their cross-street is occluded by storefronts before the left turn. Not counted as a visible on-road screenshot.
- Same natural t24 state mode change verified: standard active four kinds (lead/opposite/taxi/truck), loaded5, detailed0, context not lost. Eco switches active0, originalsRestored=true, lead.skin.visible=true and original extra wheel tracks ±1.12/±.88/±.74; context not lost. Browser page errors=[].
- Exact same-angle t16 bus/lead comparison rendered from both commits: natural-bus-same-angle.jpg includes both full-size original renderer outputs and same-region pixel enlargement without fabricated detail.
- t=52s after normal original demo's left turn: player x=-15.6271726711, s230.0387150175, speed4.8395m/s, errors0. Oncoming black taxi at x=-36.2950837585,z=-234.4, camera distance26.871m; white kei truck at x=-18.8440112108,z=-234.4, distance10.228m. Both high models active/detailed. 758 calls/333,389 triangles, WebGL context not lost. Raw capture high-turned-taxi.png shows both unobstructed, white cargo truck prominently visible on the right and black taxi behind it. This confirms all five dynamic traffic types on the untouched natural driving route, not by manually placing actors. Actual iPhone frame rate/visual preference not verified.
