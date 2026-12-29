# R62C — scene integrity and visual polish
Based on R62B (042f531). Combined testing release, no production or main changes.

- Corrected the B junction visible asphalt pad to the real 264.9 boundary.
  Added authored deck offsets for return lane, B pads, reserve turning area,
  bus bay and lot. Vehicle meshes and accident actors use visual deck height;
  no road-mask, steering, speed or enforcement-physics adjustment.
- Actual building, wall, shelter column, glass, bench and planter footprints
  now registered in the two bus stop complexes and both attraction facilities.
  Existing crosswalk pedestrians now use the same static fixture sweep as
  ordinary crowds. Open shelters retain open entrances, not invisible boxes.
- R62 incident clone uses independently bound bones for skinned crowd rigs;
  old clone shared the animated skeleton. Separate road-level contact shadow
  replaces the tilted walker's shadow; shorten or redirect fall where registered
  scenery blocks it. Incident and arrest camera check the footprint along the
  view, blend orientation, and fallback to the driving camera if blocked.
  Driver compliance pose now straightens gradually. No graphic injury art;
  no changes to capture, physics, control locks, judgement or fees.
- Ninen / Sannen road stone texture distinct smaller blocks, softer grout,
  subtle weathered color and relief, at existing 512x256. Summit parking
  now uses the existing asphalt road material class (not sidewalk class);
  consistent road wetness and shallow normal scale. No new assets or passes.
  This is targeted improvement, not a photorealistic asset replacement.

## Browser verification
Mobile-sized Chromium controlled starting poses / actual game entry;
not native Safari or iPhone acceptance.

- R62B baseline 11 scene poses: 1,408 terrain rays, 0 positive turf cover.
- R62C candidate (before summit asphalt classifier correction): all 11
  rendered, 1,408 terrain rays, 0 cover, 150/165 pavement rays hit; all 15
  misses at summit, visually the asphalt was present but not in the road
  material registry. Reclassified summit and repeated exact final package
  summit scene: 15/15 pavement hits. Combined: 165/165 selected lane samples,
  zero wall-footprint overlaps and zero terrain covers. 510/510 repeated
  nearby solid center checks rejected pedestrian placement. Counts are
  scoped samples, not every possible world pose.
- Candidate verified actual pedestrian accident, departure, three police
  cars, officer/driver visible, ending at 23.15 measured game seconds.
  Cooperative stop releases; free mode collision records once, no chase.
  R57 B four-approach drives completed with zero contacts/violations or
  signal conflicts. Existing R61 memory budget unit regression passed.
  R49 fixture audit: 29 visible pedestrian samples, zero vending overlap;
  12/12 registered vending centers blocked and corrected, 2 swept
  crossings blocked. Candidate differs from final only summit asphalt
  material classification and script/documentation, no chase or traffic
  logic changed. Final exact summit test passed as above.
- Need combined iPhone acceptance for R61 crash/settlement, R62 incident
  narrative and R62C scene visuals; no claim that every possible clipping
  pose or iPhone OS-level loss is solved.

Release fingerprint r62c-fa4cc6af396a78e3; 235 files including entry,
90,298,752 bytes; entry SHA256
f86e67acea2bd839c7e1a97b729b5cc5ef2402ecf80170e7fa6af32a87420f71.
