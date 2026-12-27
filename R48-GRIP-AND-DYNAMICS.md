# R48 — wet/dry manual dynamics and contact feedback

Based on R47, 082008f674bfc4a8a4423868e4e488c476b14851. This is an incremental
racing-game driving improvement, not a real vehicle/tire performance model.

## Implementation
- Dry manual acceleration, turning, and braking physics remain the established
  reference. Rain on the existing route changes manual high-speed grip
  continuously from low speed, with less lateral authority, lower drive
  traction and longer braking; no hard posted speed clamp. Assisted driving,
  low-speed parking, existing collision geometry, and enforced pursuit
  stop remain calibrated to their previous behavior.
- A measured speed/yaw load blends into the existing sprung-body pose and
  responds more promptly during manual high-speed maneuvers. Ground contact
  wheel hubs, body footprint, fixed camera and tilt travel limit remain.
- Dry/wet and actual load are displayed in the existing compact RPM cell,
  and the same existing in-cabin texture gains its small load indicator.
  No additional interactive HUD, no camera shake or new render pass.
- Hard braking or sustained high lateral load emits world-space rear tyre
  contact traces at observed wheel paths; both sides and segment midpoint
  must be drivable. Bounded 64 pairs / 256 triangles, one reusable geometry,
  fade in game time; no extra textures or downloads. Hidden in economy and
  reduced-motion modes. Old R41 rain spray and lighting retained.

## Browser results
R47 and R48 actual game entry, controlled empty road, viewport 852×393,
DPR 1. Input and actual physics not overridden after fixture initialization.
- Dry manual 60 km/h braking: both 2.10 s, 19.0402 game meters, exact stop
  location. The same camera position, quaternion and FOV at 0.80 s, and the
  same turn trajectory. Wet braking from the same starting point and speed:
  R47 19.0402 m/2.10 s, R48 21.6933 m/2.35 s (+13.9%). Wet 0.50 s
  identical steering input: peak game lateral acceleration 4.1823 to
  3.1796 m/s² (-24.0%), heading change 0.12137 to 0.09259 rad.
  No contacts, road-boundary issues, lost WebGL context or JS errors.
  These are game model measurements only.
- Wet assisted stop at 30 km/h: identical 1.35 s and exact pose. In standard
  dry braking frame, HUD 187.22×46.5 to 193.73×46.5 pixels; rendered 191 to
  192 calls, 129,769 to 130,025 triangles (one bounded 256-triangle mesh).
  Real screenshot shows the dark wheel traces from their actual positions.
  Economy and reduced-motion tests hide traces. No new textures/assets.
- R47 pursuit direct and timed action regression: exact 21.75 s and 30.45 s
  review times, 4.55 s reacquisition, zero contacts/road-boundary/overlap/
  jump errors, legal/free no false pursuit. Both assisted complementary
  full loops 642.60 / 634.90 game seconds through park and optional departure,
  zero contacts, overspeed, violations, JS errors. The 60-second actual single-contact browser steering test had zero page drift, menu misfires and lost touch; 10 active and 4 historical photo entries preserved.

- Extended actual manual test: 0–65 km/h dry 6.55 s, wet 7.15 s, no speed cap or contacts. Same 0.60 s sustained turn input in both weather modes generated 2 clipped-to-road trace pairs, zero contacts and out-of-bound ticks, wheel-arch travel 0.0395/0.0323 m below the existing 0.043 bound. Reset clears all traces and history stays intact.

Release fingerprint r48-6e58908131fdd823; 229 files including entry, 90,077,205
bytes; entry SHA256 1a7a27020868e135d4a76fc39db2a5941e6ce0d694fb41277b8124f33e6a36df.
Test directory only. No main merge, formal version untouched. iPhone frame
rate, subjective handling and image quality must be accepted on device.
