# 京都兜风 R86｜误判专项验收与部署交接

## 1. 真机原反馈与复现边界

> R85 真机：A 路口直行到 B，在二年坂正常行驶，触发警车拦截，游戏结束。正常行驶没有违章，不应触发拦截，更不应结束游戏。

旧版 R85（903ab2465d0847797240df7176781fd99262cc80）在同一个浏览器、同一初始位置、实际驾驶物理下复现。手机原事件未提供逐条明细或存档，不能将任一已复现漏洞断言为该次唯一根因。

### 已复现根因

1. 旧版刚跨 40→20 边界就累计超速暴露，刹车已经按下仍约 0.9 暴露值触发扣款；8 个入口/引导开关组合均产生 fast 记录。
2. 旧版 wanted/trapped 等遗留布尔值触发无证据追捕；无依据旧 case 和 pending 也可启动警情，旧 pending 甚至在 18.8 km/h 真正合法行驶时生成 refusal。旧检查指令的参考位置未及时在警车离开后重置。
3. 检查已放行、旧事故阶段、超速暴露、逆行累计和停留警告的生命周期没有完整绑定到一次有效事件。R86 增加道路/方向、实际违章行、事故阶段和检查警告的作用域，并拒绝无证据结束。

## 2. 处理措施

- 40→20：进入边界时若上一段实际速度合法且正在减速/不继续明显加速，给有限减速窗口；达到新限速、加速或窗口到期立即恢复实测速判定。不强制手动限速，也不免除持续超速。
- 20→40：切换暴露值和一次事件的记录指针，旧记录不累计至新路段。逆向判定按实际道路、方向和持续距离，正常超车/短暂回正保留。
- 普通违章必须关联实际证据行，先显示简短安全停车提醒，至少 2.5 游戏秒后才启动检查；实际碰撞仍按已确定剧本立即响应，普通事故仅一车，严重逃逸另走独立剧情。警车真正不在附近时不沿用旧停车指令；新指令至少有 3 秒反应期。
- 旧追捕布尔值、无证据旧案件、无证据待派遣事件不能自行生成新追捕；实际有证据的临时脱离/再发现仍继续原游戏剧情。
- 已确认实体围停或主动投降、交警到车旁且举手动画完成后才能结算追捕；开放通路或无真实记录情况下拒绝强制结束。合法短停仍执行原 5 秒、三次提醒、前三次罚款可继续、第四次结束；合法等灯、让人、停车、离场等不继承旧提醒。
- 保留原余额/燃油、主动结束旅程等独立结局；本轮限制的是无依据执法结束。
- 右上角不增加内部计数；日志存于每次旅程内部，最多保留最近240条关键事件。记录时间、坐标、物理路段/方向/车道、速度、限速、引导状态、证据行和阶段。

## 3. 对照测试（Chromium 852×393，真实浏览器游戏物理，不是 iPhone）

| 场景 | R85 | R86 |
|---|---|---|
| ninen1in | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| ninen1in-guide | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| ninen1out | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| ninen-1in | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| ninen-1in-guide | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| ninen-1out | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| ninen-toggle-1-106.4726810373878 | 未测 | 违章0 / 警情False / 结束False |
| ninen-toggle-1-214.47268103738782 | 未测 | 违章0 / 警情False / 结束False |
| ninen-toggle--1-106.4726810373878 | 未测 | 违章0 / 警情False / 结束False |
| ninen-toggle--1-214.47268103738782 | 未测 | 违章0 / 警情False / 结束False |
| sannen1in | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| sannen1in-guide | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| sannen1out | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| sannen-1in | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| sannen-1in-guide | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| sannen-1out | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| sannen-toggle-1-583.6553878428094 | 未测 | 违章0 / 警情False / 结束False |
| sannen-toggle-1-691.6553878428135 | 未测 | 违章0 / 警情False / 结束False |
| sannen-toggle--1-583.6553878428094 | 未测 | 违章0 / 警情False / 结束False |
| sannen-toggle--1-691.6553878428135 | 未测 | 违章0 / 警情False / 结束False |
| legacy | 违章0 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| case | 违章0 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| pending | 违章1 / 警情True / 结束False | 违章0 / 警情False / 结束False |
| crash | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| parking | 违章0 / 警情False / 结束False | 违章0 / 警情False / 结束False |
| finalizer | 未测 | 违章0 / 警情False / 结束False |

实际完整新路线 A→两段商业街→B→清水寺方向：终点采样 x=-785.98, s=240.51，219.04 游戏秒，220 个采样；全程零违章、零警车检查、零结束。此路线自动引导、有正常交通；反向行驶按实际地图先经过高台寺再经过二年坂。

### 关键触发日志 (游戏秒)

#### ninen1in
```json
[
  {
    "event": "limit-transition",
    "t": 0.12,
    "x": -643.8,
    "s": 318,
    "speed": 38.8,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "from": 40,
    "to": 20,
    "entry": 38.860520878399115,
    "until": 5.15002582871776
  }
]
```

#### ninen1in-guide
```json
[
  {
    "event": "limit-transition",
    "t": 0.12,
    "x": -643.8,
    "s": 318,
    "speed": 38.8,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "from": 40,
    "to": 20,
    "entry": 38.860520878399115,
    "until": 5.15002582871776
  }
]
```

#### legacy
```json
[
  {
    "event": "legacy-flags-cleared",
    "t": 0,
    "x": -566,
    "s": 313.9,
    "speed": 19,
    "limit": 20,
    "road": "loop",
    "dir": -1,
    "lane": 2.050000000000023,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null
  }
]
```

#### case
```json
[
  {
    "event": "stale-case-rejected",
    "t": 0,
    "x": -566,
    "s": 313.9,
    "speed": 19,
    "limit": 20,
    "road": "loop",
    "dir": -1,
    "lane": 2.050000000000023,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": "tail",
    "reason": null
  }
]
```

#### pending
```json
[
  {
    "event": "stale-pending-rejected",
    "t": 0,
    "x": -566,
    "s": 313.9,
    "speed": 19,
    "limit": 20,
    "road": "loop",
    "dir": -1,
    "lane": 2.050000000000023,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "reason": "stale"
  }
]
```

#### finalizer
```json
[
  {
    "event": "end-rejected",
    "t": 0,
    "x": -566,
    "s": 313.9,
    "speed": 19,
    "limit": 20,
    "road": "loop",
    "dir": -1,
    "lane": 2.050000000000023,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "reason": "missing-confirmed-capture"
  }
]
```

#### actualOverspeed
```json
[
  {
    "event": "limit-transition",
    "t": 0.12,
    "x": -643.8,
    "s": 318,
    "speed": 38.8,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "from": 40,
    "to": 20,
    "entry": 38.860520878399115,
    "until": 5.15002582871776
  },
  {
    "event": "violation",
    "t": 5.76,
    "x": -583.3,
    "s": 318,
    "speed": 38.5,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": null,
    "index": 0,
    "code": "fast",
    "where": "二年坂·三年坂 · 陶艺坡道",
    "severity": "minor",
    "exposure": 0.8976000000000005,
    "distance": null,
    "signal": null,
    "actualImpact": false,
    "amount": 1000
  },
  {
    "event": "inspection-dispatched",
    "t": 8.28,
    "x": -556.27,
    "s": 318,
    "speed": 38.6,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": "tail",
    "reason": "超速",
    "rows": [
      0
    ],
    "accident": false,
    "parking": null
  },
  {
    "event": "stop-order",
    "t": 8.28,
    "x": -556.27,
    "s": 318,
    "speed": 38.6,
    "limit": 20,
    "road": "loop",
    "dir": 1,
    "lane": -2.05,
    "wrong": false,
    "guide": false,
    "auto": false,
    "stage": "tail",
    "rows": [
      0
    ],
    "unit": "primary"
  }
]
```

实际持续超速对照：限速20、保持约38.5km/h，5.76秒记录 fast，8.28秒进入检查，给出2.52秒间隔；实际证据行 [0]，未直接结束。不应将该用例视为误判。

## 4. 手动双向道路分段（独立清空交通，隔离道路误判）

| 路段/方向 | 是否走完 | 实际移动米 | 记录 |
|---|---|---:|---|
| bridge-32.0-211.0 | 是 | 177.2 | 0 |
| bridge-211.0-32.0 | 是 | 177.2 | 0 |
| city-22.0-124.0 | 是 | 100.0 | 0 |
| city-124.0-22.0 | 是 | 100.0 | 0 |
| hill-150.0-674.0 | 是 | 582.5 | 0 |
| hill-674.0-150.0 | 是 | 582.7 | 0 |
| hill-729.0-885.0 | 是 | 175.2 | 0 |
| hill-885.0-729.0 | 是 | 175.2 | 0 |
| loop-40.0-755.4 | 是 | 713.2 | 0 |
| loop-755.4-40.0 | 是 | 704.7 | 0 |

测试是手动油门、刹车、转向实际物理，初始定位后不改车辆位置；路口及正常交通用另外的自然运行/信号用例验证。初次测试驾驶控制器以约37 km/h转弯时真实剐蹭路边两次，记录为维修、没有警车或终止；随后山路使用较低巡航速度重复测试。

## 5. 回归汇总

- r29-controls: 通过（退出0）
- r61-escape-route: 通过（退出0）
- r70-collision-release: 通过（退出0）
- r73-a-resume-pass: 通过（退出0）
- r73-a-resume-ring: 通过（退出0）
- r73-ledger: 通过（退出0）
- r74-vehicle-bodies: 通过（退出0）
- r74-verdict: 通过（退出0）
- r75-split-outcomes: 通过（退出0）
- r76-lane-stop: 通过（退出0）
- r77-all-parking-ui: 通过（退出0）
- r77-capture-gate: 通过（退出0）
- r78-continuous-tour: 通过（退出0）
- r78-manual-evidence: 通过（退出0）
- r78-terminal-capture: 通过（退出0）
- r79-boot-retry: 通过（退出0）
- r79-hud-layout: 通过（退出0）
- r79-streaming: 通过（退出0）
- r83-surrender: 通过（退出0）
- r84-police-presentation: 通过（最终候选真实执行，退出0）
- r85-owner-migration: 通过（退出0）
- r85-pedestrian-wedge: 通过（退出0）

23 组历史正式回归（含 A 路口 lead、ring、pass 三个独立变体）均退出 0；新增 R86 两个专项亦通过。R84 展示回归首次因测试注入锚点随导出函数增加而不匹配，修正测试锚点后在正式静态候选包实际执行并通过；未改其行为断言。真机由用户重新验收，浏览器测量不能作为手机帧率或真机通过结论。

## 6. 文件与回归说明
- drive.js：在驾驶物理和旧状态可能锁车前核验案件；不改油门、转向、追赶性能。
- rules.js：罚单证据、红灯入口、普通停车提醒、结束结算门；loop-r26.js：B 路口红灯相位证据。
- r35-enforcement.js：证据关联、超速边界、道路方向作用域、旧状态校验、派警前预警、检查放行与追捕最终门；journal.js：加载旧存档时审核未完结案件。
- 新测试：deploy/tests/r86-lawful-evidence.py、deploy/tests/r86-manual-corridors.py。历史 R85 测试保留不删。
- 十景自动连续环线（有正常交通）2.412152km、682.48 游戏秒（含停车打卡），去程原线，回程新线，到达起点，十次打卡和十笔停车费，零违章；与 R85 相同。用户新相册72张、景点ID和照片懒加载都保留。
- 完整手动验证是分段物理驾驶；自然整圈用自动引导；所有路口的守规等待、黄灯进入、红灯实闯，另有人工输入用例。不声称手机完整手动环线已验收。
- 持续追捕链路：普通追尾放行9.3游戏秒；真实肇事后实际离开进入逃逸；暂时脱离、警车重新发现、再次围停、交警到车旁、举手和最终结算；另测试主动投降、无封闭不结束。真实事故记录仍逐条标注地点、行为、处罚。保留六级搞笑判决。
- R86 静态发布包：r86-d68551ec38c87622，314 文件（313资源+入口），108,782,940 字节，入口 SHA256 719e69a514ed45019bd8d2e3da5c3e14dfc5aafd532b73079df59b55af108191。此数值为仓库打包脚本口径，线上 manifest 可能包括自己的字节和文件数，部署人员需重新核对实际资源。
- 线上当前测试 R85 / r85-53ef20dfcc21055d / 903ab24；正式 R74 / r74-b4aa067cb0d81904 / 71f975a38862b2480909854e70c4d250af607d98。R86 仅推 chatgpt-dev，部署归 Muse；不合并 main、不动正式版。
- 测试目录：https://laodayedeyizhan.top/games/kyoto-drive-test/；正式目录：https://laodayedeyizhan.top/games/kyoto-drive/。独立发布目录、no-cache 入口与 manifest、immutable 资源、MP3 Range、版本回滚保留。部署后用 cache bypass 查 manifest，再 iPhone 真机。
