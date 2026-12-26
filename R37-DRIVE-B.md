# R37 — manual driving and the B crossroad

This release changes chatgpt-dev only. There is no production deployment or main merge.
Browser checks are not iPhone acceptance.

## Changes
- Manual-only progressive engine power and braking, speed-sensitive steering, swept collision checks, stable high-speed chassis/wheel visuals and modest camera FOV. Assisted, automatic, parking, reverse and low-speed driving retain their baseline behavior.
- Police interception remains physically driven; high-speed interception is used only where the road permits and retains the existing review, fees and road safety constraints.
- B stays a four-arm crossroad. Move four signal poles and four direction sign posts to positions outside the drivable mask; place the reserve turnaround sign outside the road. Road markings, signal phase logic and route geometry persist; correct overlapping asphalt surfaces locally. South reserved connection remains available for future development, not a new sightseeing route.
- Eight individually designed shops: 呉服 染乃屋, 美甲 爪彩, パン工房 朝麦, 花こよみ, 竹紙堂, 山吹庵, 陶雨 and 青葉薬房. Independent roof profiles, dimensions, lettering, facade style, products and windows; seven safe ground-only pedestrian pavement patches. Existing scenic pagoda and bus facilities retained. No additional photo checkpoints.

## Verification
- Native browser touch test on a fixed 237m clear rural road: 0–40 km/h 9.15→4.30s, 0–60 7.65s (baseline reached 44.67 km/h at peak), new peak 74.25 km/h; no contact, road-boundary violation, lost touch or menu opening. Keyboard 0–40 8.90→4.00s; 0–60 7.35s. These are game physics times under controlled browser conditions, not a real road test or a device benchmark.
- B integrated geometry: 8/8 visible individual businesses, 9 sign/pole footprints, 4519 buffered shop footprint samples, zero road/pagoda intrusion, zero shop overlap or facility/shop conflicts. Four signal directions all reach green and no conflicting green. Road mask compared to R36 unchanged across 3264 points; all 474 full-vehicle samples in north/south arms safe. Actual reserved south arm red-stop/green crossing succeeds. Bus route preserved.
- Full browser assisted loops old-out/new-back 647.60s, new-out/old-back 638.70s, no collision, traffic citation or page error. Ten current sightseeing photo points remain, historic photo records retained.
- Release fingerprint r37-b57e33ecd33ea2db; entry SHA-256 07fe9a389aa3c79156d695e39214874857bcfbfc04c5e9f64b9bdee9793598de; 221 entry+version files (220 version resources), 89,861,434 bytes. Versioned cache configuration retained. Live deployment still needs verification.
- Final version controls: 60 single-touch steering moves, 60 physics seconds, zero page drift, no lost touch, zero menu opens; route choice and ten current/four historical photo groups restored. Four Ninen/Sannen entry directions tested for parking and check-in. High-speed police refusal case: cruiser peak 74.88 km/h, physical interception followed by review and journey ending; no contact or road violation. 
