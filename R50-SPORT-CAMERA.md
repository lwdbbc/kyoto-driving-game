# R50: optional sports driving camera
Development branch only; keep the independent R49 test release available.

## Changes
- Menu immediately below graphics quality: **车外镜头 → 全景跟随 / 运动低机位**. Original view remains default; choice persists independently of graphics. The existing C / camera button still toggles cabin and exterior.
- Sports camera uses fixed relative rear offset, 1.96m high/6.65m back on level roads, compared with 3.22m and 5.15m on the sampled rural segment. The view settles into the lower angle with easing; reduced-motion mode skips the easing. Camera grade clearance uses actual road height.
- Restore the original wide view for B/A approaches, town, parking, reverse, garages, sharp road edges, nearby vehicle and solid-fixture obstruction. Sport only resumes after a short continuous clear interval. No new rendering passes, textures, models, effects, audio, or physics changes. The visible geometry may vary with camera angle, so this is not a measured iPhone GPU/FPS improvement.
- All static query versions use the new release. Build with deploy/prepare-release.py and retain immutable older releases.

## Verification
Actual Chromium iPhone-sized browser, same physical road coordinates, 60km/h, camera heights 3.22 → 1.96m and rear distances 5.15 → 6.65m. Both actual game trajectories under identical acceleration inputs were equal, with zero contacts or road departures. B junction, reverse, cabin and close-following-vehicle fallback checks passed; menu-selected preference restored after reload. These are not an iPhone device benchmark.

R49's police cases, sound files, B corridor memory budgets and vending collision logic were not modified. Real iPhone acceptance still required, including R49's outstanding crash report.
