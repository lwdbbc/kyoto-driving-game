# R17 — voluntary sightseeing and photo passport

Parent: accepted R15/R16 `fabf701`. The only focus is interaction for sightseeing. No new geography, driving routes, geometry, assets/photos, physics, vehicle/person animations, camera, HUD driving controls, fuel prices, policing or audio implementation. No merge/deploy to production.

## How to use
1. Tap the existing top-left scenic progress/roadbook button. Choose 自由兜风, 古都经典 (river, Gion, Kiyomizu, summit), 街巷慢游 (river, mall, Gion, lattice town, garden, bamboo street, summit), or 八景全收集. Fees are just in-game yen estimates per stop, calculated from current PRICES; free mode is free. The suggestion uses the original route trace and real along-road distances. It does not steer, reroute, teleport, or override red-light/rule prompts. Passed stops are marked, not a reason to reverse improperly. Plan choices and check-ins are saved with the existing journey. The user's old saves without R17 fields still load.
2. At one of the existing eight sightseeing bays, enter the marked space, stop completely, select P, hold handbrake for 3 seconds, settle original parking fee once. Press 下车 / O or existing L. Choose actual album image or card via 景点讲解. The real Japanese places are distinguished from four game-designed composite spots (格子町、青枫庭院、竹影小径、东山眺望台). Links to official Kyoto tourism / shrine / temple pages support the factual cards; distances and fees on the routebook are in-game simulated only. The fuel station remains a service, not a ninth sightseeing stop.
3. Click 📷 拍照打卡 after the photo is decoded. Create one local postcard from original selected photo (contains full original picture without cropping, place label and visible 游戏内打卡 / 非现场拍摄 label); no synthetic pictures, no uploaded-photo replacement. Save/download or use the device share sheet where supported. The stamp is separate from the original 实景/visited photo counter, does not charge a fee and cannot be earned on the roadway, moving, with invalid parking, without a settled bay or by previewing an album. Reopening a saved postcard leaves counts and fees unchanged. Gas has no new check-in status.
4. Return to car any time, including from missing/empty-photo state. The current photo controls keep their subdued auto-hide behavior; the two new touring action pills stay reachable. Driving simulation, movement and trip clock stay frozen while outside the car. The slideshow pauses on guide/postcard overlay, then restores when closed. Original roadbook, receipt, music and menu are retained.
5. In 旅行日志 → 景点与收藏, click the saved 纪念照 for any stamped site. A unique per-trip key stores the compressed postcard separately from routine journey metadata in the existing browser IndexedDB, avoiding large recurring autosave copies. There are no uploads; original local/website photo settings are kept. The old routebook now reflects actual photo counts instead of hard-coding five. A missing/broken photo cannot falsely create a discovery/check-in; local album override is respected, including an explicitly empty album. Static config refresh parses arrays as JSON without evaluating refreshed script text.

## Sources used for factual cards
- [Kyoto City tourism — areas](https://kyoto.travel/en/travel-inspiration/choosing-accommodation-key-features-of-each-area/)
- [Kyoto City tourism — comfortable access to Gion](https://www.kyoto.travel/en/getting-around/comfortable-access-to-gion-yasaka-jinja-shrine/)
- [Kyoto City tourism — Yasaka Shrine](https://kyoto.travel/en/destinations/yasakajinja-shrine/)
- [Kiyomizu-dera temple history](https://www.kiyomizudera.or.jp/history/)
Composite scenic points are explicitly identified rather than pretending they have real-world addresses.

## Acceptance
Use an iPhone in landscape. Tap routebook, choose classic, return to normal driving. Stop in river bay, verify P/B/3-second gate and standard mode ¥200 original single settlement. Open album, select a photo, view guide, create and save postcard, check real photo and stamp separate, return to car and reopen in journal. Repeat at other stops. Verify old steering, menu, first-load, quality, people, cars, R15 life and R16 audio. Desktop mobile-viewport test does not certify physical iPhone interactions or iOS file-share behavior.

## Reproducible desktop browser acceptance (before deployment)
Chromium mobile viewport 852×393, software WebGL, loopback static server; baseline and candidate both booted. Legal bay coordinates were fixed by a test fixture, then actual P/handbrake inputs and elapsed stop time were exercised (not an iPhone or complete driving run).
- Roadway and 2-second stop rejected; river parking settled at 3 seconds, ¥200 once. Original photo discovery counted independently from an explicit stamp.
- Route choice/classic, guide, photo check-in, duplicate prevention, original-image postcard (downloaded JPEG 1280×850) and journal reopen succeeded. While out of car the trip clock and position stayed unchanged; original car/menu restored.
- Gion parking settled ¥600 once. Explicit empty local album did not create discovery/stamp; a valid local photo did. Reload restored both stamps, route choice, ¥9200 balance and the original 279287-byte river postcard from IndexedDB.
- No page, HTTP resource or console errors in the completed candidate run. Real iPhone acceptance remains pending. No claim of real-device frame-rate or touch validation.
