# R11 — bounded, non-accumulating head animation

Base `e8ebcbca7f709bc40ce00f66cef08265bae52954` (R10). iPhone report: pedestrians move, but some heads spin or look detached. This patch changes only the shared pedestrian pose controller and its cache/diagnostic label. No new GLB/texture, no traffic/route/steering/collision/quality/material/lighting/police change.

## Root cause and implementation

R10 called `AnimationMixer.setTime(t)` then incrementally rotated `Head` and `Spine02`. The mixer's property bindings use change detection; when the gait phase stopped advancing, the same track value could leave the already-modified quaternion untouched. The next additive turn compounded it. Idle pelvis blending/arm aim also depended on the previous sampled pose being reapplied. This is reproducible with all six actual near/far assets, not a texture or missing-model problem.

- R11 explicitly evaluates the original GLTF animation tracks through their existing interpolants and writes absolute position, quaternion and scale into each cloned bone on every evaluation, even when phase/time is unchanged. All six model types map all 72 original channels (zero missing). Original walk phase and measured stride are unchanged. No repeat-frame additive accumulation.
- Neck and head use the authored rest translation/scale. The neck quaternion is neutral relative to torso; the head is an absolute anatomical quaternion relative to the same parent, derived from current body heading, not arbitrary GLTF local axes. The head attachment is never reparented. Upper spine weight shifts remain small and are applied after the freshly sampled clip. Pose remains compatible with existing arms, props, foot grounding and distance-based LOD.
- System hard caps relative to the body: yaw +/-32 degrees, pitch +/-12 degrees, roll +/-3 degrees; combined head quaternion angle <=35 degrees. Gaze targets while steadily walking are at most 4 degrees yaw and about 1 degree pitch. Angular velocity limits: yaw 24 degrees/s (12 walking), pitch 12 degrees/s (8 walking), roll 6 degrees/s; smooth exponential approach and a raised-sine glance envelope. A brief occasional glance occurs within an individual 7.1–9.98s cycle; the remainder faces forward, the shop or conversation partner. Action changes ease rather than snap. During a body turn the head follows its root, with a small bounded relative offset. Actual face geometry remains the original full-body integrated face; no unsupported facial expression claims.

## Reproducible per-rig regression

Using the real existing GLBs, actual Three.js/SkeletonUtils clone, fitted body proportions, original `walk` clips and the shared runtime controller (Chromium, no synthetic model), six rigs (three near and three decimated far) each run four 60-second 30-Hz scenarios: fixed gait phase waiting, fixed gait phase photography, moving walk, and walk/meet/pair/umbrella/browse transitions. In each version: 24 runs x 1,801 samples = 43,224 actual head-joint samples.

| Metric | R10 | R11 |
|---|---:|---:|
| Maximum joint angle relative to authored neutral | 179.993° | 21.029° |
| Samples above 45° | 23,889 / 43,224 | 0 / 43,224 |
| Maximum steady-walk head joint angle | 19.993° | 3.825° |
| R11 maximum measured yaw / pitch / roll | not bounded | 20.262° / 6.769° / 1.385° |
| R11 max measured yaw / pitch speed | not bounded | 24.000°/s / 11.166°/s |
| R11 maximum total local head angular speed | 5305.64°/s (R10 fault) | 26.440°/s |
| R11 head translation change from authored rest | R10 clip offsets | 0 |
| Neck local joint deviation from authored rest | R10 original clip | 0° |

R11 all 72 tracks mapped in all six rigs; no non-finite pose values. The maximum observed toe-joint rise across the tests remains approximately 0.2403 m in both versions. R10 worst fixed-wait accumulated over 19,276 degrees of angular travel in one simulated minute. R11's observed bounds are lower than hard limits; numbers are not iPhone frame-time claims. The body shape, authored facial mesh, gait phase, behavior routes, camera and controls are retained.

## Actual-game held-view regression (not physical iPhone acceptance)

Both R10 and R11 launched through their own actual `index.html` entry using Chromium, iPhone UA, touch and 852×393 landscape viewport. Standard cold-open succeeded (`ready=true`, `failed=false`); switched to High and advanced the natural demo to 21.3s, x=-2, s=175.9996108, chase camera [-2,3.225,-170.2496108], exact matching FOV 57.4151017°. Held camera/car position and stepped the actual Gion crowd update 1,200 times at 20 Hz over 60 simulated seconds (not a 60s device playback performance test). Both had 56 active roles each step, 64 distinct IDs, 67,200 head-joint samples and IDENTICAL action-state counts: e.g. 33,184 stroll samples; 2,679 photograph; 953 umbrella; 6,737 meet; 5,220 greet; 2,427 queue; 223 enter and 208 exit; plus browse, window, shop, pair, leave, approach, pause. Max simultaneous overlap count (distance <0.34 m) remained 1 in both.

- R10 actual scene: 20,476/67,200 head-joint samples above 45°; maximum 179.989°. R11 actual scene: 0/67,200 above 45°; maximum 21.083°; maximum commanded yaw 20.310°, pitch 6.761°; 0 head-local translation offset, all 72 tracks mapped, no non-finite transforms. Actual head joint minimum relative height improved from 1.062 m to 1.257 m (not head-top/body height).
- Initial matched screenshot both 56 skeletal actors, 32 walking/24 gesture states, 1,446 draw calls and 866,464 triangles, exact same scene geometry. Old screenshot had 21 actors with head-local deviation >45° (not all in frustum), new zero. At 30s hold both 56 actors, 26 walking/30 gesture, 1,441 calls / 908,201 triangles; old joint max 179.70°, new 16.84°. At 60s both 56 actors, 29 walking/27 gesture; 1,443 / 896,665; old 122.38°, new 12.83°. Exact same FOV and chase pose at each matched capture. No new 3D draw load from R11; JS performance on physical iPhone still unverified.
- R11 Standard/High/Eco rendered, no page errors, shader/console errors, HTTP errors or lost WebGL. No claim of phone FPS or touch acceptance. User should inspect normal test URL on iPhone for a full minute once deployed.
