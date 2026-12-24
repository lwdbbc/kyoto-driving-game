# R15 — Living Kyoto streets (environment only)

Base: accepted R13/R14 `1b0199a`. No changes to driving input, steering, cameras, menus, crowd/heads, traffic/vehicle behavior, route graph, albums, audio, or production deployment. Only `chatgpt-dev` is to be advanced.

## What changed
- The Gion storefront's **actual existing fabric** has a separate baked vertex animation material (four-by-four cloth tessellation, pinned top, soft curling hem, shared clock, weather-responsive wind). The same low-cost technique adds Japanese noren on selected R13 traditional storefronts.
- Existing lanterns now have locally registered, distance-faded halos; window/eave light strips, illuminated open-for-business plaques on food premises, and pools of light on the pavement distinguish illuminated shops from unlit ones. Kamogawa existing riverside restaurant lanterns have the same distance-gated glow. No shops built on bridge or new road obstructions.
- Food storefronts have three translucent rising, curling steam wisps per active near shop, using a small texture and deterministic time. Retail windows have transparent environment-map reflection panes, not screen-space/ray-traced reflections of individual passing vehicles. Rain light spills stretch along near pavements; the existing wet-asphalt and rain/wiper system remains.
- Added a compact drinks vending machine and a parked bicycle to selected Gion premises, extra fixtures on suitable city stores, and insulators, transformer/junction details and safety bands to ten existing power poles; no extra poles on sidewalks.
- Existing four atmosphere presets stay in the existing menu. A manual preset change smoothly interpolates sky, sun, ambient, fog, water colors and exposure over 6 seconds of game time. Shop lights fade with distinct per-shop delays (up to 2.6 s). Rain/wipers and environment-map selection stay immediate; starting/restarting still picks the original random preset. No automatic weather cycle imposed on a selected preset.

## Mobile budget
- No extra fetch, render target, postprocess or shadow-casting lamps. Shared local canvas textures and one cloth shader. Existing static groups remain baked. High: at most nine nearby active shop/venue groups, standard: five, eco: none; closest groups build at most two per frame. Steam only in High and near the camera. All the R12, R13 and R14 assets remain present.
- Real local browser capture is Chromium with software WebGL at landscape 852×393, not an iPhone performance test. Fixed position, orientation, quality and weather used for comparisons; actual chase camera for main views and separate fixed world camera for close storefront detail. No AI-generated screenshot overlays. Real-device fluidity, first launch and single-finger steering/menu are the user's acceptance gates.

## iPhone verification
1. Choose 秋夕, then 暮蓝 on the existing atmosphere control, observe the ~6–9 second sky/shop light transition during driving.
2. In High near Gion (approximately 170–200 m), slow down by the 麺屋 八坂: observe the cloth hem, white steam wisps and warm paper lanterns/eave lamps. Check that distant objects are not excessively hazy.
3. Try 烟雨, look at warm light on wet pavement and shop glass, then 四条河原町 and 东山. Confirm quality toggle and original camera positions. Confirm previously approved people, head motion and bus/car appearance, one-hand steering and zero menu misfires.
4. No merges or changes to production until separately approved.

## Captured regression comparison
Seven before/after viewpoints had identical camera coordinates, FOV and game time. Local render counters (old → new):
- Kamo bridge dusk: 349,755 → 353,331 triangles; 623 → 623 calls.
- Gion dusk: 659,511 → 666,775 triangles (+1.10%); 1,267 → 1,321 calls (+4.26%).
- Ramen fixed close-up: 357,320 → 362,126 triangles; 445 → 469 calls.
- Gion rain: 703,497 → 710,761 triangles; 1,344 → 1,398 calls.
- Shijo dusk: 390,509 → 395,137 triangles; 745 → 776 calls.
- Higashiyama sunset: 218,045 → 222,565 triangles; 548 → 585 calls.

The final Gion checkpoint activated nine shop groups, 11 lantern halos, nine steam wisps and six window panes. Standard activated five groups and no steam; eco activated none. Actual sky light interpolation progress at 0/3/6/9 seconds was 0/.5/1/1. Local entry, three quality modes and context remained alive; no page, console or HTTP errors on either run. Route head samples at each captured checkpoint registered no over-45-degree turn. These are local render checks, not mobile FPS or touch acceptance. Physical iPhone testing remains required.
