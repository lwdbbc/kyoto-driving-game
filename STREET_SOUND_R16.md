# R16 — localized Kyoto street ambience

Parent: R15 `f9674c1` (R15 standalone acceptance skipped at owner's request). Keep both rounds combined for deployment and physical iPhone test. No modification to main/production, controls, head animation, pedestrians, vehicles, cameras, road/rules, still image capture, scene geometry or rendering settings.

## Material
Six bundled local MP3 samples (24 kHz mono; about 0.83 MB transfer in total). Five are licensed actual field recordings, not synthetic approximations. Bird tape is from Nara; others are general location recordings used to evoke street ambience, not all recorded in Kyoto. Source credits/licences and edit statements are in [assets/audio/CREDITS.html](assets/audio/CREDITS.html), also linked from the existing music-picker information line.
- **River:** Fg2 / flowing water (public-domain recording).
- **Bird:** Fg2 / Japanese bush warbler field recording in Nara (public domain).
- **Crowd:** ezwa / adjacent group conversation (public domain; distant filtered murmur, not scripted Japanese dialogue).
- **Car pass:** mastermesh / actual passing car (public domain).
- **Traffic:** Panjamo / Berlin asphalt traffic recording (CC BY-SA 4.0; separately licensed derived asset).
- **Shop:** the user's existing `music/04.mp3` original recording, edited to a 28-second loop solely for situational store music. All seven full music files and playback selection remain unchanged.

The looped files edit real recordings with short overlap crossfades and level normalization. The bird and passing car retain real recorded transients and fade edges.

## Behavior and budget
- Use the existing context and master gain after a real gesture; no audio file request on first load, no additional audio context. Sequential decode, six small buffers, fire-and-forget failure fallback. The original BGM selection and sound effects remain. Existing bird sound is a fallback only if its recorded replacement does not load.
- Continuous stereo pan based on source world position relative to actual driver orientation, smooth distance falloff and gain ramps. Inside attenuation ×0.61 plus a lower cutoff recreates cabin obstruction. River comes from the actual Kamo river interval, no flowing water in East Mountain. Crowd follows nearby active pedestrians; store cue follows existing restaurant/cafe positions. Echo of the same radio track suppressed when appropriate. Music pause does not silence environmental audio. Weather/time affects bird presence.
- Passing audio uses existing actual lead, opposite, bus, taxi, truck states, relative velocity and predicted minimum separation; at most two concurrent transient recordings, one event per nearby vehicle as it passes. Traffic bed follows actual nearby moving cars. No extra imaginary vehicles.
- Stop all active environmental sources when paused, user mutes, leaves/backgrounds page, tours, or finishes. After resume the same gesture-gated context can restore sound, even if radio remains paused. No sound starts in the background.
- Updates at most about 10 Hz, no new GPU work. Optional read-only debug panel reports loaded sound sources, active sources, and car events.

## Validation (Chromium software WebGL + real Web Audio, simulated landscape iPhone viewport)
Two local full-game builds captured at the same position, camera FOV and quality. With radio paused and car stationary, R15 was actually silent at Kamo (RMS 0) and Gion (RMS 0). R16 actual mastered signal RMS was 0.04489 / 0.02939. Gion cabin signal was 0.01770. For a controlled actual oncoming-car state approach, the pass channel target increased 0.016 (33.3m) to 0.728 (7.3m), then 0 when it passed beyond the active event; directional pan and volume followed pose. This is a controlled positional audio check, not a claim of a full continuous real-device run. East Mountain river target 0; bird audible. Pausing menu produced RMS 0; resuming restored output. Master mute suspends context, stops sources and clears target gains; an analyser attached to a suspended context can retain its last sample, which is not actual emitted audio.

Six audio downloads all HTTP 200, no pre-gesture request, no page/console/HTTP errors, graphics context live. Max observed normalized mix peak 0.296, below digital clipping. Both versions had identical rendering counters at Kamo (619 calls / 353,323 triangles) and Gion (1,159 calls / 639,433 triangles) at the fixed checkpoints. Actual audio capture is a local proof, not a physical iPhone microphone recording or device-performance guarantee.

**iPhone test:** open existing music list, pause BGM; drive through Kamo → Gion → Shijo → Higashiyama. Listen for river fading away, soft people/store audio increasing near the shops, passing-car direction and distance, hill birds, and less/more muffled sound when switching cabin/exterior. Verify master mute/resume and menu no false-open, then radio restored if desired. Check R15 steam, lights, rain and curtains in High, and all previously accepted driving/visual details. Physical-device feel and iOS audio interruption recovery are user acceptance gates.
