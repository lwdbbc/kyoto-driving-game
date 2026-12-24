# Sight-count synchronization audit (2026-12-24)

Reported tester observation: the previously deployed cfc67c3 test page displayed “实景 0/9 / 祇园入口”; after redeployment of c291c3a it displays “实景 0/8”.

## Verified repository facts
- Git cfc67c336d48519068fc44a12b4f90eb65a61638 and c291c3aede9d260987467c2825fea0fe0fb0683a both initialize the HUD as “实景 0/8” in index.html.
- places.js, controls.js, getout.js, album.js, navigation.js, prices.js, journal.js, journey.js and the entire photos directory have identical content between these commits. The latest main reference is 9a3679e7f2e61ed98d27c43b33d5def1c098451d, also containing 8.
- places.js defines 9 places (8 sightseeing stops and the fuel station). sights excludes gas. The actual HUD denominator comes from sights.length, not the HTML placeholder.
- Neither available repository branch history contains “祇园入口” or the literal “实景 0/9” in JS/HTML. No ninth sightseeing asset or stop is present in the repository history examined.
- The live test deployment was checked 2026-12-24 around 08:15 China time: all 30 R6 critical files matched the local c291c3a bytes. The live index was exactly 17,899 bytes and matched its committed SHA256.

## Action / limitation
This was not an intentional R6 reduction. The reported 9-stop deployed build and the canonical Git history differ. Do not claim 9 by changing only the label or by counting the fuel station as an ordinary sightseeing stop. Obtain Muse's archived 9-stop deployment or exact diff and any photos/config/route/parking logic for the additional stop before restoring it to chatgpt-dev and verifying the full 9-stop experience. No changes to main or the public production deployment.
