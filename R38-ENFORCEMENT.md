# R38 — traffic challenge, cumulative consequences, and B junction

Base: R37 580aa4e. This is a fictional browser driving game; all penalties,
points and money are entirely in-game. No main merge or production update.

## Game behavior
- A detected red light, sustained wrong-lane episode, very serious speed
  violation or vulnerable-road-user impact can open a moving traffic case.
  Each detected offense is recorded once with time, place, severity, score
  points, scheduled game amount and actual balance/deposit deductions.
  Ordinary 20%-over-speed fines, lawful passing and assisted 20/40 control
  retain their rules. Earlier recorded major incidents contribute to the
  new level; a warning does not itself create a fee.
- A short centered warning/police alert (2.8 seconds max for recorded fine
  or police) is noninteractive, expires from game and wall time, and
  collapses to a small edge status chip while an active case continues.
  Navigation and ordinary non-traffic notices remain at the edge.
- Pursuit has active following, genuine measured loss of contact, brief
  search, safe re-dispatch, front interception, compliance review or
  serious journey-ending resolution. The level rises with cumulative
  serious events; the new front checkpoint does not remotely lock a
  moving player from far away. A stopped compliant player is approached
  physically for review. Refusal and each lost-contact episode are
  separate charges; subsequent cases and unfinished serious checks
  remain on the current journey. Existing parking-related case
  escalation is also recorded. Free mode still charges no money.
- Final modal and journal overview/traffic tab/exported PNG show the
  actual ledger total, balance/deposit split, major count and points,
  pursuit/re-dispatch/interception stats, and driving score. A clean
  completed loop awards a score-only +10 bonus. Previously accepted
  photo archives are not deleted. No campaign or real-life legal
  instructions were added.

## Verified browser evidence
- Real game physics, clear-road controlled fixture, no stage/fee overrides:
  first dispatch at 1.80s; loss of contact at 9.35s; second pursuit
  at 17.40s; actual checkpoint after braking 25.10s; officer review
  33.00s; journey ends at 41.25s. No car contact, road-mask violations,
  cruiser/player body overlap or page errors. Police peak 73.52 km/h.
  Five actual incidents: speeding ¥1,000 (8 points), wrong lane ¥1,200
  (15), loss of contact ¥2,500 (22), refusal ¥1,500 (16), serious
  end-of-trip fee ¥8,000 (35): total ¥14,200, ¥10,000 balance and
  ¥4,200 deposit, 4 major, 96 points, driving score 4. Screenshot
  with actual game scene, final modal and report PNG corroborated.
- Physical B green crossing: zero events; physical red crossing:
  one ¥3,000 major event, correct place, save/restore same record and
  same balance; with braking, actual officer review and release,
  no second charge. Free mode zero cash and deposit; master unit
  fixture records 1.5x and a single unresolved-case settlement
  (total nominal ¥9,300, paid ¥100, deposit ¥9,200). No double charge.
- HUD browser tests 852×393, 667×375 and forced 393×852: centered
  warning, fine and police pulses, then edge chip; actual touch and
  menu inputs work, no page error. 60 individual steering movements
  over 60 physics seconds: no drift, no lost pointer, no menu opens.
- Four physical parking directions at Ninen/Sannen, entry/pay/photo/exit,
  no contact or traffic infractions; historical photos groups retained.
- B: 60s signal cycle, 4 original 9s green vehicle phases plus dedicated
  12s all-vehicle-red pedestrian interval, correct zebra markings and
  8 tactile waiting pads; 5,292 pad/fixture samples zero road or shop
  overlap, 8 businesses and 10 sights preserved. Both complete assisted
  routes (642.75s / 677.85s) zero contact/speed excess/citations/page
  errors; 2nd route slower from phase waits. See R38-B-CROSSINGS.md.
- Browser verification is not iPhone performance or visual acceptance.

## Package
r38-f61e7856ae287b06; 221 entry/version files, 220 version resources,
89,901,057 bytes. Entry SHA-256:
db25b0db71bc60d86a08ec54fc7618f635117a6c98af8f708dd40177b5f07f96.
Deployment is separately controlled by the site owner; version-directory
cache and MP3 Range are to be verified once the test site changes.
