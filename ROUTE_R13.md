# R13 — approved Gion standard extended to the rest of the route
Parent: 5bc48eeda61e7a8baca38fc2b346cda09a3a6b8c, passed on the owner's iPhone. Scope: population and storefront variety only; no vehicle, driving, camera, audio, gameplay or production changes.

## Assets and route coverage
R13 applies R12 appearance/attachment/absolute-pose logic to the existing route locations. 284 scheduled route visitors (versus 146 in R12), 284 distinct whole wardrobe combinations, 4 age groups and stable per-anchor identity. Regional counts from deterministic registration: city 147, hill 69, river/bridge/bridgehead 61, lookout 7. 38 paired individuals. Near/far skeletons share the same three existing rig meshes and original textures; no claim of independently scanned faces. Narrow hill walkers follow the original 1.14m sidewalk and terrain elevation; no new road crossings. Mobile high caps at 38 active route rigs/8 near, standard 32/6, reduced to 24 at Gion seam; 48 max pooled nodes in high, with only hidden nodes eligible for eviction. Gion's existing population remains unchanged inside its pilot.

For commercial art see SHOP_R13.md. 58 existing registered shops in city/hill, 34 new generated photos (16 city, 8 hill, 10 existing riverfront venues). City/hill share 16 existing R12 images too: 40 distinct source tiles, 25 business categories, 57 actual visual combinations over 58 addresses; unit assignment nearest repeated photo tile 85.87m. Ten distinct riverbank façades; no fictitious shops on bridge or scenic forest/wall sections. Total new atlases ~766 KiB. Existing buildings and door/road boundaries preserved. Lazy zone baking, fail-open optional atlas/JS, eco retains original visuals. R12 shared texture Promise prevents race/duplicate artwork on early initialization.

## Final preflight: actual game entry, not iPhone
Started through index.html in mobile landscape viewport 852×393, desktop Chromium SwiftShader. Original fixed exterior camera, same vehicle coordinates, same time/weather and FOV matched numerically between versions at nine checkpoints. Vehicle state is set at each route checkpoint for inspection rather than a continuous drive; the renderer is actual unchanged game chase view. Zero page/console/HTTP errors; startup ready; high/standard/eco render, no GL context loss.

Route-life active counts exclude legacy NPCs/police and Gion. Visibility is camera-frustum, not a guarantee that every actor is unoccluded by buildings. All selected active wardrobe IDs distinct.
| Checkpoint | R12 -> R13 route people | R13 frustum | Active distinct storefront tiles | R12 -> R13 triangles | R12 -> R13 draw calls |
|---|---:|---:|---:|---:|---:|
| Kamo bridge s68 | 9 -> 38 | 15 | 10 river venues | 306969 -> 347855 | 564 -> 612 |
| Kamo east bank s112 | 9 -> 38 | 19 | 10 river venues | 336031 -> 386905 | 739 -> 810 |
| City x-27 | 17 -> 24 | 21 | 19/19 (16 business types) | 351313 -> 388741 | 705 -> 737 |
| City x-82 | 18 -> 38 | 30 | 12/12 (12 types) | 316151 -> 375235 | 638 -> 704 |
| Hill d192 | 7 -> 14 | 6 | 8/8 | 203223 -> 190597 | 500 -> 510 |
| Hill town d218 | 7 -> 13 | 11 | 5/5 | 200119 -> 216277 | 521 -> 539 |
| White wall scenic d352 | 1 -> 7 | 2 (largely occluded by the curve) | no shops | 102179 -> 107615 | 293 -> 298 |
| Pine/vista d780 | 5 -> 10 | 9 | 2/2 | 275735 -> 286581 | 500 -> 521 |
| Gion s176 | 0 -> 0 (Gion itself 56 unchanged) | Gion 56 active /56 wardrobe | Gion 16 unchanged | 719353 -> 711857 | 1297 -> 1297 |

Held three actual checkpoints (bridge, city2, hill-town), 20s each, 20Hz, 35,600 actual bone samples, maximum local head joint 21.363°, 0 >45°, 0 head position deviation; max 48 pooled /38 active /8 near; no route errors. Original R11 bounded head implementation and user-approved controls are unchanged. All three updated zones are below the accepted Gion total draw/triangle counts at these sampled views; actual sustained iPhone FPS and single-finger touch are not measured here and still required. White-wall curved scenic section deliberately remains quieter and some pedestrians are occluded; don't claim that every frame is bustling. No film-level real-face or fully modeled interiors claim. Real iPhone segmented acceptance required before further vehicle work or production merge.
