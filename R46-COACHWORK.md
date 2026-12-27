# Round 46 — player coachwork and wheel finish

Scope: one visual refinement following round 45. Keep the original dark green
four-door coachwork, dimensions, wheelbase, movement, collision body, camera,
touch controls and all route, parking and enforcement logic. The user has not
yet accepted this on iPhone.

## Implementation

- Reuse the existing authorized coachwork GLB and reflection environment,
  with dry/wet and standard/high clearcoat and roughness; no extra texture,
  reflection render target, or downloaded model.
- Fit front optical housings and daytime/projector lights, rear paired
  horizontal LEDs, center brake, turn lamps, bumper diffuser and trim directly
  to the existing body surface using the included deterministic fitting script.
  13 small meshes, 2,040 fitted triangles. Lights follow existing actual
  engine, brake and turn state; individual indicators remain independent.
- Player wheels have five pairs of machined spokes, separate rotor grooves
  and fixed calipers on steering carriers; calipers do not rotate with tyres.
  Low-segment detail rings keep the incremental geometry bounded. Existing
  traffic wheels and the economy body fallback remain.
- Preserve the existing night headlights, wet-road brake reflection and
  rain spray. This is a visible detailing step, not a photorealistic remodel.

## Browser verification (not iPhone performance certification)

The included deploy/tests/r46-coach.py compares the real R45/R46 game at identical
position, heading, camera quaternion, FOV and speed, using Chromium mobile
viewport 852×393, DPR 1. Six paired canvas captures: standard front/rear,
high rear, moving wet road, wet braking, economy fallback. Actual input trace:
0–65.07 km/h in 6.55 game seconds in both builds, zero contact or road
boundary failures, braking at 54.47 km/h after 0.60 seconds. No JS errors or
lost GL contexts in these sampled frames. The standard rear sample increased
from 111,823 to 119,547 rendered triangles and from 127 to 135 calls;
high rear from 114,851 to 122,575 triangles and 136 to 144 calls. Economy still
uses the original low-detail body and had 139,086 versus 133,294 triangles
in its sampled scene. These samples are not a frame-rate measurement.

Regression browser runs: both assisted full loops, old outbound/new return
642.60s and new outbound/old return 634.90s including parking and signals;
zero contacts, over-speed ticks, violations or JS errors. Single visible
get-out button, optional Y departure without photo flow verified. Controlled
pursuit still progresses tail, pass, adjacent, block, brake order, stop,
officer review and journey settlement; stop despite continuous accelerator,
zero overlap or off-road ticks in the main case. Free and legal driving
not pursued. 60 seconds of single-pointer steering, zero page drift,
menu misfires or lost touch; ten active sights and four historical photo
entries preserved. Route/control/pursuit source files unchanged.

Deployment: immutable version layer r46-4cffb26b31ab2210; 228 files including
entry, 90,061,904 bytes. Entry SHA256
27327d971a3f7112c4901a0975cc55b08593a23c4b50615969756a13d8feb2b1.
Use chatgpt-dev only; no main merge or production replacement.
