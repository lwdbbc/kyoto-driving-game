# Fifth round: road traffic high-quality shells 
Base: b31f03e650917ff54f4189eb7fd1e1bafe084b7b. New visual layer only. 

## Assets/source
Mint's publisher model pages label these CC0; downloaded source GLBs were refitted to game measurements; five PBR body atlases were downsampled to 1024px color and 768px normal/roughness. These are licensed generated reference meshes, not scanned photographs or verified representations of real Kyoto fleets.
- White sedan: https://mint.gg/free-3d-models/white-car
- Blue sedan: https://mint.gg/free-3d-models/blue-sedan-car
- Black luxury taxi shell: https://mint.gg/free-3d-models/black-luxury-car
- City bus: https://mint.gg/free-3d-models/electric-city-bus
- Kei truck: https://mint.gg/free-3d-models/japanese-kei-truck

The five GLBs total 4,591,892 bytes (approx 4.38 MiB) and 64,686 retained triangles combined. Source static tires are removed; existing active game wheels retain spin and steering, with extra vehicle wheel track adjusted only in high art. Near high models lazy-load sequentially, far routes fall back to old meshes, standard/eco never require these GLBs. Hysteresis distances: sedans 38/46m, taxi and kei truck 36/44m, bus 48/58m. Material emissive brake behavior is driven by existing gameplay states; bus/truck rear lamp fixtures fit the model surfaces. Fictional plates, taxi roof sign, Kyoto bus route sign and tea freight are original game decorations. Player and police cars untouched. Collision, traffic AI, camera, player control and movement calculations untouched.

## iPhone acceptance
Use iPhone Safari landscape and same existing test directory. Compare standard/high near white/blue sedans, green bus, dark taxi, white kei truck. Check vehicles have distinct curved body, wheel/lights styling, rotate wheels, stop at lights and resume, standard switches back to old model, no black screen or slowdowns. Police car remains original to preserve roof lights and police markings. This change alone does not claim camera-real photographic quality or device FPS.
