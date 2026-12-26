# R38 B crossroads — accessible safe public realm

R37 baseline: 580aa4e, R38 branch integrates without merging main. The
route geometry, actual road mask, four vehicle approaches, B reserve
south arm, eight B merchants and bus facilities are preserved.

## Concrete corrections and new facilities

- The previous east crosswalk followed the old hill bearing diagonally
  into the north branch. It now crosses the actual B arm perpendicular to
  the grade-aligned carriageway. Every crosswalk rectangle is individually
  checked against the existing road mask; four surveyed road widths:
  10.5 / 10.9 / 13.8 / 8.8m and 13 / 14 / 18 / 11 white zebra stripes.
  Four stop lines are retained at the actual rule boundaries. Four
  clear lane-surface 徐行 approach markings are added.
- Eight pedestrian waiting pads, tactile tiles, railings and real
  red/green pedestrian icon heads (two sides of each crossing) plus eight
  lightweight existing-system night-light pools. Four corner plazas
  replace grass and link toward the already unique shop fronts. 1,072
  surveyed paving tiles are batched into four sloped meshes before
  material batching; four distinct low flower/bench combinations leave
  the road's sight triangle clear. No new downloads or real-time lights.
- The old redundant 5.2m return sign at x=-693.4, s=288.891 was
  confirmed by renderer raycast to be the broad black reverse panel
  masking the north waiting area in normal driver view. Removed only
  that sign. Existing four dedicated B directional boards cover guidance.
- Original four vehicle movement intervals remain 9s green, 1s amber,
  2s clearance. One dedicated 12s all-vehicle-red pedestrian interval
  follows the four phases: 10s WALK opportunity plus 2s clearance.
  A vehicle occupying the crossing/conflict area suppresses WALK;
  no new WALK admission after 2s into that interval, and a new intrusion
  revokes the grant until the next interval. This adds real signal
  behavior and waiting areas; **no new moving pedestrian crossing NPC
  paths** are claimed. The existing people, traffic and bus animations
  remain untouched.
- Actual B red violation is counted once per independent arrival, not
  once per entire signal cycle. An oscillation before clearing the same
  approach is not repeatedly fined; a new arrival after clearing the
  conflict box is counted. Existing physical stop lines, signals and
  legal wait logic remain authoritative.

## Repeatable browser verification (not iPhone hardware)

`deploy/tests/r38-b-crosswalk.py` actual entry:
5,292 geometric samples of the eight pads and four low corner fixtures
had zero intrusions into vehicle surface and zero shop-plot overlaps.
Eight distinct R37 merchants, ten sights, zero failed fixtures. Four
existing phases sampled at 0.25s over 60s each yielded 36 green samples
(9s), 40 walk-green samples (10s) and 48 all-vehicle-red pedestrian
samples (12s). Zero overlap of vehicle greens or walk/vehicle greens.
Occupied/late/new intrusion/regrant cases gave red as designed.
South reserve connector physically driven from t=47: 1,011 waiting
frames, including 112 during pedestrian interval, crossed its own
green t=98.24, reached s=279.04, no contact, no offroad, no conflicting
signal, no infraction or page error. All four approach screenshots,
day/night normal stop views and a fixed matching overview were captured.

`deploy/tests/r33-auto-journey.py` (four vehicle greens plus pedestrian
interval, before final visual-only sign removal): actual complete old
outbound/new return 642.75 game seconds; new outbound/old return
677.85 seconds. Both included normal C parking, route choice and
handover. No contact, overspeed, infraction, script error. Compared
with R37 647.60 / 638.70 seconds, the phase offset adds waiting on
the second route; this is intentional real traffic control, not a
route length/handling change.

`deploy/tests/r31-stops-browser.py`: 15,708 full bus body samples,
zero road violations; actual same B→A bus onboarded four and alighted
two, two departures completed; zero road or script errors.
