# R47 — playable pursuit contest

Based on R46 (871ec97) and jj's real-device feedback that the pursuit did
not yet feel like a competitive game.

## Changes

- While the two actual car models are adjacent, the pursuit opponent paces
  alongside rather than immediately accelerating out of the player's view.
  The pedal remains with the player during the contest. Existing safe pose,
  swept movement, traffic and collision checks are retained.
- A compact independent edge panel displays the live game pressure, round,
  alert level, elapsed driving seconds, actual patrol count and distance.
  Pressure builds only from actual close connected-road poses and decays
  with separation. Existing brief central warnings and mirrors remain.
  No new WebGL camera, textures, music, or extra post-processing pass.
- One fictional timing action per case: the gold contest button is enabled
  in its pressure window; tapping resets the contest pressure and grants a
  brief arcade intermission. It records refusal/escape and monetary
  consequences, retains physical patrols (no teleport), and re-enters
  pursuit when a real police car reconnects. This is a deliberately
  game-specific interaction, not a real-world driving technique.
- Under full pressure a real local patrol is required for the enforced stop.
  A forward game opponent aligns into the checkpoint while the player brakes,
  the second car remains nearby, and the existing officer walk/review handles
  the stopped player. In busy traffic a stopped player can be reviewed by the
  closer actual patrol, even if it is the support car. No endless stationary
  tail case when the reachable nearby patrol is the support.
- Settlement and report card include active chase time, contest stages,
  successful timing actions, peak pressure and existing fines/violations.
  Free sightseeing never triggers this action; legal driving remains quiet.
  No physics, route geometry, controls, parking or R46 vehicle visual changes.

## Verification (Chromium mobile browser, not iPhone Safari)

Repeated final source test through the actual index, viewport 852×393, DPR1:
same starting point, actual input and game physics, no pose or case overrides
after initial controlled placement. Controlled fixture with route traffic
disabled for the paired branches; a separate live route-traffic run was made.

- Direct continuous throttle: real side contest for about 7.1 game seconds
  while gas remained >0.8 and there was no stop order. Actual pursuit stages
  tail/pass/block/checkpoint, 2 physical patrols, pressure 100, 0 km/h and
  officer review at 21.75 s. Zero contact, road boundary, patrol boundary,
  car overlaps, discontinuous police poses or JS errors.
- Timing action: real Playwright touchscreen tap at 9.00 s, 58.05% pressure,
  immediately reset to 0% and 4.55 s later actual reacquisition, level 5.
  After the tap, the player input trace uses a moderate speed and marked-lane
  steering to make the second round controllable on the short route.
  Officer review at 30.45 s; one recorded escape, reacquisition and successful
  timing action, actual two police vehicles. Zero contacts, off-road,
  overlaps, discontinuities or JS errors. 5 serious violations, ¥15,200
  total trip penalty (balance + deposit), 102 points; no waiver for the
  timing mechanic. The two rendered proof sheets show the actual user
  game camera except one explicitly labeled elevated inspection shot.
- Live route traffic enabled: actual capture at 17.80 s, two patrols,
  6.25 s side contest, 36 collision-contact ticks in the deliberately
  noncompliant driving trace, but zero off-road ticks, police overlaps or
  pose jumps and no JS errors. This is not a clean-driving result; the
  stationary check fallback now progresses instead of hanging. Normal
  legal and free sightseeing fixture: no police case and no contest panel.
- Both assisted complete complementary loops 642.60 and 634.90 game sec:
  no collisions, speeding, violations or JS errors; optional Y departure
  and only one get-out button remain. 60-second single-touch wheel:
  zero page drift, menu misfires or lost touches. 10 active and 4 historical
  photo sites retained.

Release fingerprint r47-564a0ecba4e0fb2f, 228 files including entry,
90,070,115 bytes. Entry SHA256
a6c69cf8d26275b0afffcd6cdcd4571cff4301bb10efacd699e1f44c5dd9c9ba.
Deploy the test directory only. No main merge, no production replacement.
Actual mobile feel, frame rate and dramatic intensity still require the
user's iPhone acceptance.
