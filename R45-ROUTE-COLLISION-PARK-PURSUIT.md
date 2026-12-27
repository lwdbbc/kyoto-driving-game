# R45 — whole-route geometry, collisions, parking and pursuit

Input: R43 (5f7c591) real-device feedback. Based on R44 e2b97b9, including
instrumentation and sound. Development branch only; no main merge, official
site change, or automatic publishing.

## Geometry and signs
- The continuous loop landscaping was built at grade minus 0.42 m over the
  B1 mall garage, even where its floor is 2.35 m below grade. Split support
  mesh into four rectangular pieces, lower the garage support to grade
  minus 2.82 m, preserve the adjoining roads and approach.
- Trim old hill verge at LOT-1.1 and expand the final terrace asphalt to
  cover its physical entrance. Keep parking path and road mask identical.
- Move A intersection poles at s233 to s247; mast, banners, registry and
  wire spans move together. Move old hill signs and mirror bases out of
  parking entrances, anchor masts, face the correct approach. Narrow loop
  signs using actual road-mask checks; one dual-face sign replaces a pair
  at the same origin. Two posted sign positions moved off bus lay-bys
  without changing the speed-limit boundary.
- Source audit (separate from browser) used actual road mask, terrain
  geometry, and surveyed B shop footprints. Mall 387 driveable positions:
  197 old overlaps, 0 after; worst old +1.93m. Separately checked 1,821
  countryside patches and 27,980 triangles; no candidate turf at/above
  drivable road. Old verge/base sample audit found 32 significant summit
  overlap incidences, trimmed and rechecked (over 1.34M sample incidences).
  These are source geometry checks, not iPhone measures.

## Collision and pedestrian paths
- Register actual visible post/trunk locations and building footprints
  in a cell grid with ground-height discrimination, not giant invisible
  boxes. Prototype trees are registered only at actual cloned positions.
- Player oriented body vs circle or existing car-vs-car contacts.
  Collision movement must remain legal or reduce prior overlap; scrape
  can slide away rather than becoming a stuck car. Existing vehicle
  penalty/parking rules retained.
- Gion, route shop, legacy street/bridge, forecourt and patrol pedestrian
  appearances checked against registered footprints; keep last safe
  location or hide if no safe nearby position. Actual body positions
  participate in collision. No new downloadable asset.

## Assisted driving and parking
- Curvature and braking lookahead set actual player target, bounded by
  posted 20/40 limits, existing traffic lights and turn/parking yields.
  Ordinary AI fixed speeds are not inadvertently changed; manual mode
  retains uncapped acceleration and traffic consequences.
- Legitimate full-auto parking can be requested with the existing G
  entrance guide; safe real pedals/steering, no position teleport.
  After legal parking and settlement, one explicit restart/depart action,
  optional sightseeing, one visible get-out button; touch dispatch of Y
  included. At C the established reverse parking remains available.
- A real entitlement guard prevents restart bypass of an unfinished
  enforcement case. Existing photo history/fees retained.

## Fictional police pursuit
- Existing rear and support 3D cars, game-only continuous braking under
  refusal when an actual nearby cruising unit has issued a stop. A brief
  route-frame switch no longer cancels the stop order. Up to two active
  patrol meshes, added unit dispatched after sustained refusal/severity.
- Existing actual vehicle pass/checkpoint/escort and foot inspection,
  repeat case records, lawful/free mode safeguards. Optional system
  Chinese voice when available, independent siren toggle, no changes to
  background music or downloaded assets. Audio may be unavailable on a
  browser/device without an eligible voice; siren/visual warning remain.

## Verification scope
Tests in deploy/tests/r45-* exercise the actual game's browser entry.
Controlled road fixtures disable unrelated traffic only where noted;
real-device acceptance is still the owner's. No browser test is a claim
of iPhone OS-level stability or actual mobile FPS.

### Actual browser results
- Matched 11 scene camera positions and quaternion values exactly before
  and after. 1,408 road-surface samples on each build, 224 old positive
  terrain-cover hits (all at mall fixture, 414 samples including path
  duplicates), zero after. 33 unique displayed road speed/warning signs
  sampled in these scenes have no stem within the driveable mask.
  The actual pre-fix browser scene shows the grass sheet hiding the parked
  car; after the same camera can see asphalt, markings, the car and ramp.
- During integrated new→old return the new collision exposed an actual
  utility pole at (-7.19,233); it was not exempted. Both physical poles
  and overhead connections moved to s247. Final old→new 642.60 and
  new→old 634.90 game seconds (including C reverse parking); zero contact
  ticks, overspeed, violations or script errors. Both routes used the
  actual on-screen Y restart button at C, one get-out button and no photo.
  Normal peak 38.163 km/h and commercial peak 19.421 km/h.
- Mall automatic G parking and actual Y button resume, mall reverse
  direction, Ninen both directions: four legitimate stops and departures,
  no collisions/off-road/violations, no forced picture or check-in.
- Police controlled road continuous full accelerator: max 85.21 km/h;
  actual braking command, speed zero and check begins at 21.85 game s.
  Primary 10.89m ahead and support 12.53m at stop, no traffic contact,
  overlap, off-road movement, teleport or page error. Refusal test:
  one escape, one re-acquisition, 35.45 game s until stop/check,
  15 deliberate-contact ticks, no body overlap, off-road or jump;
  legal and light sightseeing do not activate pursuit.
- Collision browser inventory after representative scene loads: 533
  fixture circles (346 trunks, 85 lamps, 11 utilities, 73 signs, 18 signal
  masts), 103 building footprints. A real tree fixture at (-12,25.9383)
  is reachable by the road mask, as shown by identical input into R44
  and R45: R44 penetrated 1.216m, R45 reached contact with max penetration
  less than 0.000001m and reversed 1.864m with no further contact.
  55 live exterior pedestrian samples across selected Gion, lattice and
  commercial locations had zero registered wall/fixture test overlap.
  A separate actual building-footprint boundary probe had 0.45m
  overlap before correction and was moved to a clear, non-driving point.
  These are bounded samples, not a claim every possible moving pose was
  examined on actual iPhone hardware.
- Actual rendered pursuit capture repeated direct test with the same
  21.85s stopping outcome, actual close rear, adjacent pass, front
  checkpoint, stop, officer on foot and settlement frames.
- 60 physical seconds of single-contact browser steering: 0 visual
  viewport drift, 0 unintended menus, 0 lost gestures; release returns
  steering; route/save restore and all 10 current / 4 historic photo
  locations intact. Eight runtime copy audits (driving, menu, violation,
  outcomes and migrated legacy journal) contained no prohibited text.
- Actual WebAudio siren regression: median near/far RMS ratio 4.85,
  two-source total gain cap .15, background music .47 unchanged, pause,
  switch and inspection silence. Chromium voice service returned
  unavailable (hailing requested once); installed Mandarin system
  speech on actual iPhone must be checked, and siren/caption fallback
  remains regardless.
- R42 four driving-sound settings and actual WebAudio pressure-state
  checks (acceleration, coast, shift, wet road, brake, cabin, idle,
  sport, off) passed. Acceleration/coast RMS ratio about 2.74,
  off RMS zero, unchanged music .47; setting persisted after reload.
