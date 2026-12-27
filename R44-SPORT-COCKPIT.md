# R44 — sports cockpit and lighter instrument updates

Base: 5f7c591 (R43). Development branch only. Retain the R43 interception,
B-junction construction/texture budgets, physics, camera, siren, engine sound,
weather, route, parking, save and traffic rules.

* Restyled the existing dashboard texture: actual speed and RPM on distinct
  high-contrast dial rings, actual D1/D2/D3/D4/P/R, shift indication tied to
  the existing shift state, real pedal feedback, and unobscured fuel/distance.
  The previous overlapping distance/brand text is removed.
* The two small green/red pressure indicators are in the existing RPM cell
  of the edge HUD, not a new overlay. Pressure values come from game state,
  including actual automatic braking; no camera movement or new draw passes.
* Reduce repeated redraws of the two existing cockpit canvases. Screen HUD
  updates independently; speed, route and device controls remain responsive.
  Gear, signal, view switch, pedal endpoints in cabin, parking and navigation
  changes redraw immediately. Otherwise the dashboard updates at most once
  per 0.068 game seconds in the cabin, 0.12 near B on touch devices, or 0.50 in
  exterior view. No new GPU texture allocation, geometry or downloads.
* The instrument refresh schedule is visual only, not a change to physics
  timing, automatic driving, steering, brake or police interception.

## Regression procedure

Use actual browser entry in capture mode, 852x393, mobile profile, actual
keyboard/pedal physics with a controlled empty road. The R43 comparison
uses identical initial state, speed trace, weather, route and camera;
instrument snapshots are actual game canvas output. Counts are canvas
texture dirty/version marks, not measured GPU transfers or iPhone FPS.

Run deploy/tests/r44-cockpit.py against R43 and this checkout, and the
existing R43 pursuit, R29 single-contact touch, R31 two-route/parking and
R43 B-junction rendered-loop regression. The user's iPhone remains the
acceptance platform.

## Verification record (browser, not iPhone)

* Matched R43/R44 actual acceleration to 65 km/h: 6.55 game seconds;
  x/s, camera pose, actual gear D3, RPM, throttle and brake exactly match.
  After 0.60 s braking, 54 km/h, 100% brake/0% throttle, both real display
  and physical state match in the final R44 capture. HUD rectangle remains
  187.22×46.50 CSS pixels. Immediate switch back to cabin refreshes the dash.
* During the 6.55 s near-B acceleration, each existing canvas texture has
  252 → 90 dirty/version increments (126 → 45 redraw cycles, 64.3% fewer);
  in the controlled 1 s exterior interval 40 → 4 (20 → 2 cycles, 90% fewer).
  These are redraw counters, not GPU memory/frame-rate measurements.
* R43 sustained-throttle test: 23 game seconds to stop, primary/support
  police distance 7.9/12.5 m at stop, officer inspection and end-state.
  No contact, overlap, off-road movement, police jump or page error. Legal
  and free-view cases did not trigger pursuit. R43 chase algorithm untouched.
* Two actual continuous physics loops including parking and return:
  old→new 642.75 s, new→old 677.85 s, no collision, overspeed, violation or
  script error. Single-finger 60 physical seconds: zero scroll/viewport
  drift, menu misfire or lost input. 10 active and 4 archived photo sets
  preserved. These regression runs preceded the final pedal-endpoint-only
  redraw rule, which does not affect physics.
* Final old→new route with actual sampled WebGL renders: 87 samples, B
  outgoing and returning, 642.75 game seconds, 8 shops and 4 signal heads,
  zero observed context loss, road contacts, overspeed or infractions;
  at most one identified heavy construction job per B-neighborhood render.
  Mobile UA, Chromium software renderer; no claim of iPhone stability.
