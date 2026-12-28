# R59: physical containment → inspection animation → game outcome

## Scope
The live public test entry was still R55 when the owner reported the
B-junction screenshot. This branch includes R56–58 as well as R59.
Do not merge main or replace the production site.

## Behaviour
* A close police car or a stopped speedometer is not a completed
  interception. Actual contacting police vehicles and the existing road/
  fixed-object geometry must block both forward and reverse swept
  steering arcs. Nearby pedestrians and passing civilian vehicles do
  not establish containment. This works independently of the current
  chase presentation stage, including a diagonal front obstruction.
* Once a real enclosure persists, retain all normal input and physics.
  If any escape arc becomes available, cancel the inspection and resume
  the game; no programmatic immobilization before the outcome.
* The officer walks from a physically accessible cruiser door, using
  the ordinary road or narrow obstacle-checked shoulder, to a reachable
  player-car window/front-side position. The real officer raises a hand
  and writes on the existing citation pad. The camera frames actual
  cars and officer and gently closes in during inspection. Only after
  the visible inspection finishes, while real enclosure still holds,
  finalize one disposition and show the final card.
* The card explicitly shows the in-game outcome, driving behavior
  counts and game points, independently recorded accident story events
  and virtual money. It does not invent a legal verdict against the
  player, expose pursuit telemetry, or charge for internal challenge
  counters. In a controlled scenario with no driving record, zero
  violations remain zero. Temporary alerts and the independent reverse
  control from R58 remain in place.

## Browser evidence
- Unmodified packaged-entry r55-contact regression: real collision,
  sustained departure, game pursuit, dual-body physical enclosure with
  both gears and steering still receiving input, officer animation and
  trip ending. One disposition only; the original measured ledger
  totals ¥16,500 (¥10,000 balance, ¥6,500 deposit). One speeding entry
  with 14 game points; accident evidence and costs separately. Minor
  contact and cooperative inspection remain non-ending cases.
- B controlled-geometry proof uses a test-only response hook to arrange
  actual cruiser bodies at B. In the initial front-only arrangement
  a rearward input moves the player approximately 1.18m in 1.6s.
  A subsequent run where the support cruiser was reset during startup
  allowed the real support controller to approach until it actually
  contacted the rear. The diagonally placed front body and actual
  second car blocked the envelope; officer reached the car, wrote the
  record and opened the game result approximately 6.96 game seconds
  after the confirmed two-car enclosure, with no page errors.
- deploy/tests/r59-ending.py uses the same actual B location, distinguishes
  open rear space from two actual contact bodies and tests the natural
  runtime review/ending logic. The fixture hook is not shipped.
- Chromium browser/mobile sized viewport, not iPhone Safari acceptance.
- R56 riverside terminal regression on final packaged entry: 12.5854s
  to disposition after the actual road boundary and contacting patrol;
  forward/reverse remained physically constrained rather than locked.
  Open rear-space touch input moved 0.686m and no disposition occurred.
  No page errors.
