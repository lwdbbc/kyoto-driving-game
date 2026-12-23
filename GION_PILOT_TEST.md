# Kyoto Gion visual pilot — acceptance notes

This test branch retains the prior touch fix (351a295, descendant of 2a3d734). Production/main is not changed. Deploy the entire branch to the existing test directory, including the new assets/gion folder and lib/gltf-loader.js; serve GLB as model/gltf-binary or application/octet-stream, and WebP/JPG normally. Cache bust index.html and changed scripts; resources use relative URLs.

## iPhone test (Safari and WeChat separately, landscape)

1. At the start choose high, let assets download in the background, drive across the river to the first 63 m shop street (the building group between route s=161 and s=224). In the left guide, the high pilot indicator shows loading, ready, or partial fallback. If loading, let it finish before judging visuals.
2. Keep one hand on the steering pad and slide horizontally for 60 seconds; also hold gas/brake with the other finger. Page must not move, menu must never open without an intentional short tap, controls should release normally. System-level gesture edges are outside ordinary page control.
3. Stop at the same location facing the street. Switch standard/high using the prominent menu. Compare screenshots without moving the camera or time/weather. Verify that near building silhouettes, tiled roofs, lattice windows, three-dimensional human figures, clothing and paving differ immediately. Ensure high-to-standard restores originals and high-to-standard-to-high does not black the screen.
4. Drive slowly past several buildings and turn at the cross street. Check depth changes/parallax and the transition from 25 m near meshes to far baked front/side views. Avoid judging only the far distant street. Check responsiveness and whether loading/panning causes freezes.
5. Check fixed exterior camera, steering response, menu visibility and high rendering remain intact. Only actual physical iPhone tests count as acceptance; desktop headless comparisons are reference only. No claim of achieving photographic realism, a representative target-frame match, or iPhone FPS can be made without that acceptance.

## Implementation scope
Four independently modeled shop types repeated as sixteen distinct street-side bays. Authentic-style Japanese projecting signs are separate geometry. Traditional clothed static visitors and three types of rigged animated modern pedestrians replace the generated primitive people only nearby. Textured maple meshes and photographed PBR stone surface add depth/material distinction. LOD uses orthographic baked front/side images outside the near region; these are not a single picture over the screen. Pilot frame renders directly without the framebuffer filter. An unsupported desktop framebuffer copy also fails safely back to the native scene. CC0 source records are in assets/gion/ASSET-SOURCES.md.

The street is an artistic approximation, not a photogrammetry reconstruction. The next visual step if this is below the target is bespoke scanned/hand-authored Japanese buildings, façades, clothing and human faces—not additional bloom or color tint.
