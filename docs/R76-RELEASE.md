# R76 — Parking guidance, actual photographs, ordinary lane-stop reminder
Base: R75 `0d3eaac`. The four fixes are scoped to ordinary travel; severe violations and the distinct R75 flight challenge retain their existing behavior.

- Parking action ownership: one contextual action for each parked-state transition. Preserve manual takeover, independent reverse control, automatic entry/exit and the existing settlement.
- Qingfeng Garden (青枫庭院): earlier optional parking selection while touring, followed by the existing tested entrance geometry once safe. No unsolicited stop or forced turn.
- Two real photographs per Ninen-zaka and Sannen-zaka, bundled local WebP assets and linked photographer/CC attribution in `photos/credits-r76.html`. Original R28 previews remain and one-time per-location migration preserves prior local uploads and ordering among old entries. Photo loading is still on demand.
- Ordinary stationary lane: every stop has five seconds of grace. Three spaced text reminders precede one inspection. The trip continues after the first three paid fines; a fourth paid fine ends it. Free sightseeing zero-fee checks never trigger this paid-fine ending. Real traffic waiting and parking access remain protected. R75 ordinary inspection/flight branching remains separate.

Tests:
- `deploy/tests/r76-real-photos.py`: actual guided drives from controlled approaches, paid parking, opening and decoding both photographs at each stop, check-in, prior saved-album migration twice without duplicate rows.
- `deploy/tests/r76-lane-stop.py`: controlled actual game physics and HUD; five-second boundary; three reminders; one responding officer, successive fees, same trip movement; fourth paid fine report; legitimate queues, free and serious/flight isolation.
- `deploy/tests/r76-garden-parking.py`: garden approach, guidance and button transitions.
- Previous R75 chase/inspection outcome and R74 physical collision/verdict tests retained. Browser runs are not iPhone Safari acceptance.
