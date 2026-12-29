# R64: incident response lifecycle

User device feedback on R63: actual pedestrian fall now visible, but no subsequent patrol/pursuit/capture. Fall/physics presentation is unchanged in R64.

## Root causes found in source

* Free sightseeing hard-returned at offence registration, accident-step and dispatch, and its per-frame parking branch reset any patrol. A genuine collision could therefore be logged and visibly fall, yet no case existed. R64 makes **witnessed major pedestrian collisions** the only exception. Ordinary free sightseeing retains advisory-only response and zero charges.
* Old parking/check state could veto pending accident dispatch. A new major pedestrian incident retires the obsolete parking workflow and owns its pending response.
* Broad B approach protection delayed the actual departure evaluation even well outside the signal conflict box. R64 uses the physical junction conflict area for pedestrian incidents, retaining the legitimate reposition grace.
* The previous five rear-only cruiser entrance candidates could all fail on occupied streets, approach ends and some parking/turning geometries. R64 uses collision-checked alternate scene entrances and extends actual incident route frames; ordinary traffic rules retain their existing scope.
* A confirmed accident-departure chase stays active through route transitions rather than dropping into ordinary search just because the primary patrol is far away.

The player retains controls before physical closure. Existing geometry-verified close, officer arrival, animation and idempotent final settlement remain. Fictional driving/accident records are not a player's real-world offences.

## Verified on packaged mobile-size Chromium (852×393; not iPhone Safari)

* Naturally crossing A road walker in free mode: actual swept vehicle contact, visible fall, one major pedestrian accident, live initial patrol, no charge, no JS errors.
* B-side controlled existing pedestrian, actual physics contact (not injected infraction), in both standard and free: first patrol at 0.20 game seconds, confirmed departure and 3 visible vehicle bodies at 4.45, physical enclosure at 15.30, officer visible at 16.00, ending modal at 22.40. No page exceptions; user input remains accepted before closure. Free mode recorded one witnessed accident and one actual departure, all monetary charges zero. Standard mode charged only game fees. Screenshot sequence shows encounter, reinforcement, driver/officer inspection and settlement.
* Standard cooperative stop released without a departure charge; the free collision awaiting inspection likewise had a real patrol, zero charges. Normal free mode without actual pedestrian collision remains exempt.
* Browser tests are controlled fixtures, not evidence of an iPhone device acceptance or full-route crash resolution.
