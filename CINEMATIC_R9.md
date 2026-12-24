# R9 — 原场景整体材质重构

Base 6d55062845724f21a7d22f10cc6e02ec7eab8cdf (R8). User feedback: the earlier incremental improvements were not visually obvious enough. This pass changes the surfaces and lighting across the actual native scene, rather than adding only numbers of small distant props or filtering screenshots.

## What changes in actual runtime

- Standard and high: new shared photograph-style asphalt and granite paving maps, weathered cedar, ceramic tile texture, and derived tangent-space relief. City street, cross street, Gion pilot surface, hill lane, existing wood and roof materials use real UV mapping. No extra road planes over lane markings, no collisions or road geometry changes.
- Upper machiya: four orthogonal generated photograph-style upper-storey elevations, projected onto the physical building front with separate eaves, beams, walls, window framing and existing ground-floor storefront and people; ends/side walls use textured cedar siding. Gion high near/far replacement includes these plates too. Some components remain baked photo texture, not 3D-scanned geometry or exact documentary Kyoto streets.
- Trees: the existing curved 3D branch/bough geometry uses four generated transparent actual-leaf-look atlas regions (green, red maple, ginkgo and sakura), original wind motion, AO and branches remain. Original pilot photographic tree substitutions remain where appropriate.
- Sky: extracted cloud matte from newly generated photograph-style sky, sampled in the sky dome directly (no extra framebuffer on iPhone). Less overly saturated dusk/sunset, real direction sun and cooler fill, subdued water reflection colors. Existing four selectable atmospheres remain available. 
- Player standard/high exterior shell: a smooth rear window and rubber surround sampled against the existing GLB triangle surface, with curved 3D material and view-dependent environmental reflection. The original fitted body, wheels, brake lamps and camera remain. This is a geometry/finishing correction, not a newly scanned real vehicle. 
- Existing R7 startup diagnostics, R8 route-life/safe traffic, accepted hand gestures, menu and fixed chase camera retained. Assets load asynchronously after initial frame and fail open to original art. Standard/high share maps; eco disables new maps/plates/foliage/cloud and keeps original geometry; revised atmospheric palette is shared across modes. Existing Apple native rendering path is untouched.

## Asset provenance
Generated with the built-in image generation tool for this project, then cropped/resized/compressed into shared atlases. No fetched external photos or commercial asset dependencies. Albedo-style image textures and computed normal maps are not physically measured/scanned materials. 
- `assets/cinematic/machiya-upper-r9.webp`: 2x2 neutral straight-on photo-style upper machiya elevations: dark cedar, ochre stucco, amber shoji, terracotta timber.
- `assets/cinematic/surfaces-r9.webp`: 2x2 flat material atlas: asphalt, gray stone pavement, cedar planks, dark clay tile.
- `assets/cinematic/surface-normal-r9.webp`: downsampled and software-derived relief from albedo, not a scanned normal map.
- `assets/cinematic/foliage-r9.webp`: 2x2 true-alpha green broadleaf, red maple, golden ginkgo and cherry blossom clusters.
- `assets/cinematic/cloud-matte-r9.webp`: cloud luminance/coverage matte derived from a generated upward wispy cloud photograph-like panorama.
Total added art resources approximately 1.05 MB on disk, decoded textures/mips use more memory. Texture views share tile images and preserve existing geometry; new upper panels add few triangles and a limited number of draw calls; foliage coverage can change fragment workload. No promises about physical iPhone FPS before actual device tests.

## Browser render checks (not iPhone hardware acceptance)

Cold-start Chromium (mobile viewport 852×393, iPhone UA, desktop software WebGL) entered standard mode with boot ready, no boot issues; all four atlas groups ready and five existing traffic models loaded. A forced 404 for all five new optional images resulted in four grouped nonfatal errors, boot ready, gameplay rendered, error overlay hidden and WebGL context alive. The original procedural sky is the fallback. The sky's final longitude mapping spans one full mirrored-repeat cycle (two texture widths) to avoid angular seam discontinuity.

Natural demo captures at 17, 21.3, 52 and 88 seconds share the same simulated player position and camera as R8; screenshots capture the original canvas without post-processing. Integration run before the final longitude-only correction recorded standard Gion 1,577 draw calls / 661,983 triangles (R8: 1,499 / 657,218); high Gion 1,346 / 800,353 (R8: 1,260 / 798,921). High sunset east hill 509 / 174,241 (R8: 497 / 173,081). The subsequent longitude-only correction is checked separately. These are renderer geometry counts, not frame rate. Existing crowd and vehicle models remain approximations; genuine film-level geometry and iPhone frame pacing still require device acceptance. No changes to accepted control code, collision geometry, police rig or traffic behavior.
