# Route-wide human art, revision 5

The new high-quality portrait tier uses four independently authored, textured, true-geometry head/neck assets (not face billboards, not scans of real persons). It covers the non-demo original pedestrians, including bikes, bridge visitors and forecourt visitors, the 16 existing patrol officers on the entire route and the dispatched enforcement officer. No route, collision, penalty, player steering, camera or animation logic is changed. Existing character joints continue to drive head turns, walking and citation-pad enforcement. Up to six close heads and three close patrol body skins; when the existing slow-frame protection lowers shadow resolution to 512, caps fall to four heads and two body skins. The old models remain outside the distance threshold or if an asset fails, and standard/eco returns to the original art. Close existing detailed demonstration-street skinned actors also have a bone-mounted fitted head upgrade, where available. Original animations and distant LODs are retained.

The high-detail patrol body starts with a roughly 20k-triangle textured light-blue uniform model. It was fitted to the existing height, separated at neck/cap, assigned a twelve-joint skin with blended hip/knee/foot/shoulder/elbow vertex weights and driven by the existing character's movement. A fitted separate textured peaked cap matches the new head; back lettering identifies the fictional Kyoto officer. The new body uses short sleeves; original long-sleeve white-glove body remains for active citation-pad enforcement to retain the precise original pointing and writing action. The new portrait and cap remain active throughout. No photographic or motion capture claim is made.

## Source asset license

All five source GLBs are Mint's generated assets explicitly released under CC0 1.0 Universal, downloaded from the publisher on 2026-12-23, with embedded maps. Asset names and creator pages:

- `assets/people/east-asian-man-head.glb`: https://mint.gg/free-3d-models/east-asian-man-head
- `assets/people/southeast-asian-man-head.glb`: https://mint.gg/free-3d-models/southeast-asian-man-head
- `assets/people/east-asian-woman-head.glb`: https://mint.gg/free-3d-models/east-asian-woman-head
- `assets/people/southeast-asian-woman-head.glb`: https://mint.gg/free-3d-models/southeast-asian-woman-head
- `assets/people/policeman-in-light-blue-uniform.glb`: https://mint.gg/free-3d-models/policeman-in-light-blue-uniform

Assets are served as local, relative URLs; no runtime external requests. Do not describe the generated head sculpts as actual photogrammetry, and do not claim that the camera can resolve individual facial features from arbitrarily far away.

## Combined iPhone acceptance

The user chose to skip independent R4 acceptance: test revisions 4 and 5 together on the physical iPhone after Muse deploys the complete dev branch. Check the bridge, demonstration street and further uphill precincts: near pedestrians and police should have distinguishable brows, eyes, nose, mouth, hair and cap, without anatomical stretching during walking or head turning; policing and citation actions remain functional. Compare same camera and lighting in standard/high. Close examination screenshots are from an actual desktop renderer using an inspection camera, not screenshots of normal driving or physical iPhone acceptance.

Verify traffic vehicles, shop/crowd complexity, no black screen or obvious slowdowns, prior single-finger steering and zero menu misfires, original follow camera, vehicle lights/wheels, phone menus, and unchanged production. Do not merge main or deploy the public version yet.
