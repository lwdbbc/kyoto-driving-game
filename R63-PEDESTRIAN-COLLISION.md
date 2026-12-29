# R63 — real pedestrian contact and visible accident record

Base: R62C b645c961fe196a55c2b5b2f5695a463c89df2a6f. Test release only.

## Reproduced problem
The old crosswalk controller repeatedly projected a visible pedestrian out of the
player's avoidance rectangle. At a 60-Hz physics step, the walker was pushed
ahead of the bumper rather than contacted. In the original game entry, a real
crossing actor starting at (1.3433,223.17) was pushed from s=223.17 to s=246.32
while the car travelled to s=243.48. No accident or animation was triggered.
The old pursuit route also ended at s=218, before the A zebra crossing.

## Changes
- Existing visible crosswalk/sidewalk/parking walkers wait at their actual
  positions instead of being projected along the road or hidden when close.
  New actors cannot spawn inside the car buffer. Ordinary walking, traffic
  phases and protective avoidance remain; a near miss is not an incident.
- Collision roster includes visible world transforms for both bus passenger
  systems, parking, crossing, street, police, route and Gion pedestrians.
  Check complete ancestor visibility and height. Sweep a real car envelope,
  prioritize earliest actual person contact, and reject a hit behind a solid
  obstruction. Deduplicate per actual person/episode, not global cooldown.
- Actual contact produces a recorded major game accident and exterior
  non-graphic stumble/fall scene, even starting from cabin view. Camera
  framing favors the visible scene while stopped; input is not locked.
- A pedestrian accident can dispatch from the real A crossing and parking
  approaches using the existing drivable road. Normal enforcement rules
  and other case types retain their prior scope.
- The travel log and final game summary have an explicit major pedestrian
  accident counter and a separate accident-judgment section. Game costs are
  fictional; independent ordinary driving score is unchanged. Free sightseeing
  records an actual collision, but does not charge or start a chase.

## Browser evidence (not iPhone)
Test deploy/tests/r63-live-pedestrian.py drives the same actual native
crosswalk actor at 60 Hz through the normal step function; no injected actor,
offense or case. Player starting pose is controlled; unrelated traffic is
disabled to isolate the bug. R62C: no incident; R63: contact at 0.60 seconds,
19.9 km/h, one major pedestrianHit record, physical stop, exterior scene,
patrol dispatch and ledger. Screenshots show the actual falling actor, aftermath
and the traffic record in the game. R62 pedestrian incident regression uses
a controlled existing actor on the B connector and exercises physical collision,
cooperation, departure, multi-car response, review and ending; free mode
records a major event with no charge/chase. Actual device acceptance pending.
