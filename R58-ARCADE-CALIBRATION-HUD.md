# R58: private gameplay response model and clean driving UI

R55 was still served by the public test entry when the feedback arrived.
R56, R57 and R57b are retained in this combined development branch release.
No production/main changes. All measured results below are browser tests,
not iPhone hardware acceptance or real-world legal assessments.

## Presentation
- Remove the live pursuit rank, counts, round/progress, pressure, elapsed
  time and distance from the display. Keep physical patrols, lights, sound,
  rear camera, and short natural in-world prompts.
- Warning/repair prompts use one edge line, 1.2 s maximum, no fees/location
  or internal event labels, no pointer interception. Costs are itemized
  in the journey report. Remove diagnostic challenge indicators and
  legal-sounding conclusions from the result and report.
- D/R is fixed, dedicated 72x44 logical-pixel touch target. Route guidance
  and journal/parking/More actions are distinct, not replacements.
  Native 852x393, 667x375 and rotated 393x852: real D/R taps during pursuit,
  search, finished route and More; wheel gesture no unwanted menu.
  Warning 110.0x22.6 px; no UI interception.
  Regression deploy/tests/r58-hud.py.

## Game calibration (internal, never displayed while driving)
The previous count-based 5-level rule and a fixed percentage/time
threshold were replaced with evidence from the running engine. The unit
is a fictional design index, not a legal/scientific accident probability.

- Baseline model: car length 4.84 m from collision body; full-brake
  deceleration term 2.37+5.66 = 8.03 m/s² from the existing game integrator.
  Scene-clearance reference L + v_limit²/(2a) = 6.761806 m at 20 km/h,
  12.527222 m at 40 km/h. A departure reference adds half a car length:
  9.181806/14.947222 m. Physical displacement and elapsed in-game motion
  after an impact both must exceed reference; B clearance remains exempt.
- Speed dose integrates max(0, (actual / posted)²−1) times each physics
  dt; bound per-second input to the high-speed game benchmark for fair
  pacing. Calibration anchors from existing controlled 48/40 for 2 s
  (dose 0.88) and 62/40 for 3.25 s (dose 4.558125). Risk =
  log2(1+dose/4.558125). No duplicated charge during one episode;
  major upgrade adds only the difference. Episode resets after calm
  driving. A fleeting high-speed frame cannot instantly max out pursuit.
- Collision uses the actual relative vector of the two virtual car
  bodies. Prior measured 11.5 and 37 km/h impacts bracket the benchmark
  midpoint (11.5²+37²)/2 = 750.625 (km/h)². Risk is relative speed squared
  / reference; stationary light scrape does not activate pursuit.
- Red signal: half an incident unit for crossing plus measured speed /
  local limit squared; cumulative recent exposure matters, not count
  alone. Wrong-side motion uses actual traveled distance / scene
  clearance (normal overtaking exempt). Declining a challenge or leaving
  a chase does not add a new driving record or monetary penalty. The
  physical distance moved while an on-duty cruiser is nearby drives
  the challenge response, without a real-world label.
- Recent game risk decays with horizon 551.175/6 = 91.8625 game seconds,
  based on measured two-ring durations and 6 recognized street sections.
  The response interpolates tested chase profiles using a log-compressed
  internal score rather than jumping at a user-facing level.
  This is a designed calibration, not a statistically validated risk
  predictor. Physical closure and officer arrival remain prerequisites
  for the conclusion; nothing here applies brake, gas lock or steering.

## Regression measurements
Controlled rule telemetry test r58-risk-calibration.py:
- 40 km/h on 40 segment, 20 s: no record, risk 0.
- 62 km/h for 0.5 s: no record. 48 km/h for 2 s: minor, no case,
  measured internal episode index 0.25466882436.
- Following 62 km/h for 3.3 s: one upgraded record, case starts,
  index 1.14303185420; further 2 s index 1.49765378532; no duplicate fee.
  Physics dt 0.025/0.05/0.1 s results agree to <1e-12.
- Controlled 7.2 km/h signal mistake: 0.5324, second combined 1.0648;
  separate 35 km/h example: 1.265625. Challenge event alone adds zero.
- Real game wrong-side drive: first charge at 12.644590 m vs the
  calculated 12.527222 m; 33.984886 m still one record, dose grew.
- Actual pedal/steering speed test: 157.430485 m, dose integrated,
  chase begins after sustained movement; no road-boundary failures.
- Relative collision tests: 11.457 km/h -> 0.174886, minor only;
  37.014 km/h -> 1.825213, inspection; immediate cooperation releases.
- Real-game accident/pursuit: 30.05 game seconds to physical dual
  enclosure, officer and result, throttle 100%, brake 0 during body
  contact; open reverse 3.278280 m, turn 178.05°; no scripted input lock.
- 577 m rural stopped scene: actual enclosure/result 26.25 s.
  A and B patrol priority still passes (4.90 / 9.10 s controlled cases).
  Kamogawa dead-end: physical contact and result 11.55 s; open touch
  reverse 0.686 m. Prior R57b occupied pedestrian test remains in suite.
- Both complete assisted-driving loops including reverse parking:
  550.95 s and 551.40 s, no collisions, overspeed, violations or page
  errors. B actual stopped waits 1.90 s / 2.55 s; ordinary signal
  switch roughly 4.05 s, protected pedestrian clearance may be longer.

All identifiers and diagnostic tests in repository only; user sees
in-world cues and the fictional game result. Keep iPhone acceptance
separate; publish only the combined release to test after authorization.
