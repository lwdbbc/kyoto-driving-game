# R57: game pursuit priority / B single signal authority

The player reported a stopped pursuit in the rural connector (577 m remaining)
and the B signal wait and legacy display. The publicly served entry checked
during development still pointed at R55. R56 fixes remain in the branch.

- B: replace four mandatory slots with traffic-actuated, single-controller
  phases. Remove the redundant low vehicle light from all four masts and
  fallback; lamps, navigation, automatic control, offenses and cars consume
  that one controller. No fake fixed red countdown. Preserve mutually
  exclusive movement greens, yellow/all-red clearance and protected walk.
- A: both directions use the displayed phase, rather than a second raw-clock
  decision for east-west traffic, navigation and red violations. Actual
  severe-game-pursuit vehicles trigger a local priority phase at A/B;
  civilians keep collision avoidance and stop outside the intersection;
  pedestrians already walking may complete their crossing.
- Only actual visible on-duty cars participate. Ordinary parked or patrol
  cars do not acquire priority. No police velocity clamp or player input
  override. Civilian bus, bridge, cross, hill and return traffic observe
  active patrol bodies. The B protection against mislabeling legal red
  waits remains for routine driving/initial checks, not a reset of an
  already severe fictional pursuit.
- The south B road is now covered by the pursuit frame. Both police cars
  may use the existing physically checked local approach when the player
  is stationary: first reach a valid adjacent pose, then approach; don't
  cut through a second cruiser. Contact closure is still determined by
  the original player integrator, no timed capture, and the officer must
  reach the car. Open space and actual input remain usable. The R56 river
  end logic remains. No new models, assets, or main/production change.
- Replace the fixed-clock R56 B regression with deploy/tests/r57-b-demand.py;
  R56 timing assertions are historical and intentionally no longer apply.
  deploy/tests/r57-priority.py starts controlled cases on the real map and
  steps the game entry. These are Chromium results; iPhone Safari remains
  real-device acceptance.

## R57b pre-deployment check: already-crossing walker
The controlled A fixture places one existing walker in mid-crossing before
the dispatched primary cruiser reaches it. Priority prevents new walk
starts; the cruiser holds for the actual crossing body rather than the
ordinary phase. Breadcrumb and support routing now report zero velocity
on rejected movement (previously a stopped pose retained a stale speed).
The walker reached the opposite curb, no capsule overlap, the cruiser
continued across the zebra and beyond s=233; priority remained throughout
the real obstruction. A controlled case release restored normal signal
selection. Regression: actual in-game 577 m rural enclosure (26.05 s), A
and B moving-priority cases (4.90/9.10 s) passed again, no script errors.
See deploy/tests/r57-priority-crosswalk.py. These are browser checks, not
iPhone acceptance.
