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
