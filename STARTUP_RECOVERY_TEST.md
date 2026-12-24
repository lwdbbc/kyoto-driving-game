# 首次启动失败调查和恢复测试（R7）
Base: c291c3aede9d260987467c2825fea0fe0fb0683a, chatgpt-dev. No gameplay, route, touch controls, quality presets, assets, or production changes.

## What was found
The previous index.html's unqualified window.error listener showed the same “游戏未能加载” panel after ANY uncaught exception, without stage or original source information. Required scripts missing/invalid, WebGL startup exceptions, or a later runtime fault can therefore look identical. The existing police pre-warm Promise had an 8-second timeout but a synchronous exception from calling preparePolice() itself occurred before .catch was attached. Optional photo config arrays already fall back to empty in album.js's localSet(). No historical iPhone stack, network log, or WebKit process-crash evidence exists; the original incident's exact cause remains unconfirmed.

## Changes
- index.html: boot diagnostics retain the first local required script/error filename/line/stage; optional photos/*/config.js, rejected optional artwork promises, and external analytics failures do not prevent a working launch. On first failure provide retry and compat=1; the cache-busted page query requests a fresh entry URL, not a guaranteed cache purge of every resource. When in compatibility mode the normal retry button explicitly returns to the normal mode. Slow initialization over 45s is described as slow rather than definitive failure and can recover. Successful initial frame is confirmed by drive marker and final local-script check. Context loss/restoration and post-ready runtime errors are separately identified.
- core.js: isolate WebGL2 and WebGL getContext exceptions, follow the original order with existing CPU fallback, mark useful boot stages. No changed quality setting or rendering geometry.
- drive.js: preserve first-frame setup and existing 8s police prewarm cap; wrap the optional loader invocation in Promise.resolve().then and catch/finally. Existing driving, scene art, standard/high/eco and touch routes unchanged.
- core/drive URLs bumped. Existing analytics URL untouched.

## Actual tests
Local real index.html; fresh Chromium 158 context with iPhone user agent, touch, 852×393 landscape and software GPU. This is **not actual iPhone Safari**. Normal cold start uses ordinary URL (no #capture); injected fault cases use same entrypoint with #capture to avoid recurring rendering during deterministic startup testing.

| Case | Result |
| --- | --- |
| Cold normal startup | ready/coreReady=true, failed=false, Standard, WebGL=true and context not lost; loading/error hidden; pageErrors=[]; cold software rendering 30.43s, post-ready cover0.13s. No claim about phone timing. |
| Runtime classification | Post-ready rejected Promise logged without opening overlay; post-ready synchronous exception produced dismissible “运行提示”, not “首次启动未完成”. |
| Required route.js injected 404 | ready=false, failed=true; first visible detail explicitly route.js missing/parse, despite dependent ReferenceErrors; loading hidden and recovery buttons visible. Intentionally induced fault, not the historical iPhone cause. |
| Optional police GLB injected 404 | ready=true, failed=false, error/cover hidden; Standard WebGL stable; no uncaught page errors. |
| Optional river/config.js injected 404 | ready=true, optional-photo recorded, error/cover hidden; standard WebGL stable; pageErrors=[]. |
| Injected synchronous throw in preparePolice() | ready=true, failed=false, error/cover hidden; Standard WebGL stable; pageErrors=[]. |
| Injected preparePolice() Promise never resolves | ready=true, cover hidden after 7.36s measured post-ready (8-second timer began slightly before ready), no error overlay, standard WebGL stable, pageErrors=[]. |
| Injected WebGL2 getContext exception | WebGL fallback still obtained a live context, standard ready=true, failed=false, cover and panel hidden; pageErrors=[] (post-ready cover0.06s). |

Limitations: both WebGL acquisition methods failing simultaneously and CPU-only recovery were not independently tested in this run. The existing CPU fallback was preserved, not claimed verified. No actual iPhone cold Safari verification, no historical failure log, no guarantee of surviving browser-process termination from system memory pressure, and no production deployment change. First-open test on physical iPhone should close the old Safari tab, open the current test URL cold, verify no stuck cover or generic error, then verify standard/high and touch still perform. If it fails, capture the first diagnostic detail and screenshot before retrying.
