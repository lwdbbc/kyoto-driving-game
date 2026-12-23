# Gion 63 m art pilot, version 1

Only high-quality mode uses these assets inside the pilot, while the existing standard/eco and original fallback are retained. Geometry is genuinely three-dimensional; these are **not photographs of a real surveyed Kyoto street**. Some model packs are authored/AI-generated models with physically based textures. Do not describe them as photogrammetry or motion capture. The people below are rigged characters with authored walk animations, decimated in Blender to 35,000 indexed triangles each, retaining joints/weights and both walk/run clips. Two kimono characters are stationary visitors. The architecture is 19–34k triangles per source mesh, matched in dimensions to the pre-existing block. Tree meshes are original asset-library models (not scans). Near models receive real-time directional shadows. Far buildings use front and side orthographic renders of the same models on simple depth proxies. Road and sidewalk use captured surface textures, normals and roughness from Poly Haven. No external requests are made at runtime; retain these files on the test site.

## Sources (CC0, verified on the publisher's pages 2026-12-23)
- `machiya.glb`: Mint, [Kyoto Machiya Townhouse](https://mint.gg/free-3d-models/kyoto-machiya-townhouse).
- `machiya2.glb`: Grab3D, [Japanese Machiya Townhouse](https://grab3d.com/models/buildings/japanese-machiya-townhouse/).
- `ramen.glb`: Mint, [Japanese Ramen Shop](https://mint.gg/free-3d-models/japanese-ramen-shop).
- `wood-house.glb`: Mint, [Japanese Wooden House](https://mint.gg/free-3d-models/japanese-wooden-house).
- `kimono.glb`: Mint, [Woman in Traditional Kimono](https://mint.gg/free-3d-models/woman-in-traditional-kimono).
- `geisha.glb`: Mint, [Japanese Geisha Character](https://mint.gg/free-3d-models/japanese-geisha-character).
- `man-rig.glb`: Grab3D, [Man in T-Shirt and Jeans](https://grab3d.com/models/characters/man-in-t-shirt/).
- `woman-rig.glb`: Grab3D, [Woman in Knit Sweater and Jeans](https://grab3d.com/models/characters/woman-in-sweater/).
- `business-rig.glb`: Grab3D, [Business Woman](https://grab3d.com/models/characters/business-woman/).
- `maple.glb`: Mint, [Japanese Maple Tree](https://mint.gg/free-3d-models/japanese-maple-tree).
- `red-maple.glb`: Mint, [Red Japanese Maple](https://mint.gg/free-3d-models/red-japanese-maple).
- `road-color.jpg`, `road-normal.jpg`, `road-rough.jpg`: Poly Haven, [Cobblestone Pavement](https://polyhaven.com/a/cobblestone_pavement), 1k diffuse/OpenGL-normal/roughness maps.

Static-model textures were resized to at most 1024 px (768 px normal and packed material maps), and the glTF binary repacked; near meshes kept their original topology. The eight WebP distance assets were rendered from the corresponding meshes in Blender Cycles with light and transparent background (then cropped/resized). No generated still is represented as an in-game screenshot. Three.js r160 loader/triangle utility/skinned clone helper derived from the upstream MIT-licensed r160 sources; see `lib/THREE-LICENSE.txt`.

## Visual pilot revision 2 (2026-12-23)
- `shop-photo-v2.webp`: original AI-generated **photorealistic artwork**, depicting a tea room, pottery shop, ramen shop and textile shop; not a photograph of actual Kyoto shops. The prior `machiya.webp` atlas remains a separate source of four elevations. Both atlases are rendered onto split, physically displaced planes for recessed merchandise displays, timber jambs, sloped tile eaves and noren; the existing CC0 GLB supplies side walls, roofs and building depth. Near façade parts are batched by material, while the far LOD uses simpler geometry.
- `maple-photo.webp`: original generated botanical cutout, WebP with actual alpha channel, three crossed spatial planes with leaf silhouette cutouts and a real 3D trunk. This is a photographic-style vegetation impostor, not photogrammetry. Tree geometry casts directional alpha-cut shadows.
- `man-rig-hi.glb`, `woman-rig-hi.glb`: same CC0 originals listed above, 70,000 triangles per source (prior 35,000). Blender decimation retains skeleton, joints/weights and the existing walking clips; maps are up to 1,536 px. Higher tier is loaded only near a pedestrian (11 m preload; 8 m entry, 10 m exit) and original 35k rig keeps walk animation and phase elsewhere. No new identities or mocap claimed.
- None of these replacement assets requires online access during play. No third-party image or private sightseeing album has been added. Reuse identical texture materials across the scene.
