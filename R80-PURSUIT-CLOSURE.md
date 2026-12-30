# R80 — complete pursuit and settlement across the fictional map

Scope: keep R79 visuals and controls; repair pursuit coordination when a
confirmed flight stops at a junction, a curved/sideways position,
a road end, or stationary traffic. Ordinary inspections remain one
responding cruiser and may release the player. An actual sustained driving
separation may still reach the existing escape ending.

- A stopped confirmed flight may receive an additional real patrol from
  an available game road. Already visible cars are never teleported onto
  the player; nearby vehicles take the same swept collision checks.
- Local enclosure plans include every present patrol, alternate road
  directions and radial contact goals for narrow bends. NPC movement is
  independent of the player's forward/reverse controls.
- Preserve stationary patrol poses while time-sliced reachability evidence
  is pending. No result on a timer alone: a real responding police body
  must obstruct an otherwise reachable route. A physically stopped NPC
  vehicle may bound another side, with its position revalidated.
- Only a proven stopped enclosure and actual officer arrival can commit
  the existing game-only verdict, settlement and detailed ledger. No
  premature game over, no frozen input, no remote arrest.

Regression: deploy/tests/r80-full-pursuit.py starts a controlled confirmed
flight at authored road positions; actual physics/control/patrol action
and capture/escape/visible settlement are then tested. The default
separate deterministic and ambient-traffic runs use a mobile viewport,
not an iPhone. Use KYOTO_CASES, KYOTO_LIVE, KYOTO_PROOF_DIR,
KYOTO_TEST_URL and CHROMIUM_PATH to reproduce. The existing R78/R77
gate, R70 collision, R75 split outcomes, R76 short stop, R74 vehicle
bodies/verdict, R73 ledger, ten-site round trip and R79 loading/HUD
tests remain available.
