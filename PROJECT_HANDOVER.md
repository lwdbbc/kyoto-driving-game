# 《京都兜风（kyoto-drive）》项目交接说明（PROJECT_HANDOVER.md）

> **最新 R103 交接 [R103-HANDOVER.md](R103-HANDOVER.md)**。R102 已实体 iPhone 验收通过并正式上线。R103 单独检查、修复全线 A/B 信号灯树冠遮挡和 B 的延迟显示问题，不改任何已定稿功能；仅 chatgpt-dev，Muse 部署测试，正式 R102/main/R93 初级档案不动。以下历史。

> **最新 R102 交接 [R102-HANDOVER.md](R102-HANDOVER.md)**。用户真机确认 R101 56.97/21ms、50.22/29ms、51.73/26ms 且全程1.50×。R102 增加六景局部游客、修正出租车误登记、优化事故出警远端声音和物理入场；正式R97、main、R93档案不动。发布指纹 r102-936033ed11e7ed2b，测试由Muse部署；真实iPhone待验收。旧轮次仅为历史。

> **最新R101交接 [R101-HANDOVER.md](R101-HANDOVER.md)**。物理iPhone R100报告四项未达标：FPS入口/保存、行人加载少、商业街门窗像关门、外部后视镜间歇消失。R101逐项修复并软件回归，发布指纹 r101-f9323756d08a55ac，仅chatgpt-dev；测试由Muse部署，正式R97及main、R93初级不动。iPhone真机两条路线10秒报告和肉眼观感仍待验收，不能以软件测试代替。下方旧版本状态和报告仅作为历史。

> **最新 R100 交接和证据：[R100-HANDOVER.md](R100-HANDOVER.md)**。R99 已被用户 iPhone 真机退回：画质下降、追尾漏出警、警车车身隐形。R100 修复根因、按R97 approved视觉质量及精美1.50基准恢复；测试发布指纹 r100-72af412fbf1a9918。仅更新 chatgpt-dev，Muse 部署测试，正式版 R97（113f1ec）与 main、R93 初级存档保持不变。物理 iPhone 新一轮验收仍待用户实际试玩与10秒数据。以下全部旧版本内容为历史，不能用历史软件验收替代当前真机结果。

> **R98 最新交接见 [R98-HANDOVER.md](R98-HANDOVER.md)**：正式版由用户更新为 R97（113f1ec）；R97 实体 iPhone 精美 1.50× 全程、43.59fps、p90 29ms、实测 GPU 8×，用户认可为优化基准。R98 人物、车辆与整体画面专项；仅推 chatgpt-dev，由 Muse 部署测试，不合并 main、不动 R97 正式版与初级追逐存档。历史 R97 原因和代码见 [R97-HANDOVER.md](R97-HANDOVER.md)，R96 的实际精美曾跌至 0.60×（399×241、26.44 FPS、p90 46ms），不得回退。R96 全局画面与 R95 联合交接见 [R96 交接](R96-HANDOVER.md)，当时两轮由 Claude 一次部署测试版；R96 后已改为 Muse，线上正式保留 R93。R95 远景检查点见 [R95 交接](R95-HANDOVER.md)，不单独部署；接续 R96。R94 路人质量和初级追逐存档见 [R94 交接](R94-HANDOVER.md)。R93 经用户 iPhone 验收，独立存档 `archive/r93-pursuit-beginner` 不覆盖。R93 追逐力度与协同专项见 [R93 交接](R93-HANDOVER.md)。R92 执法三级规则、及时出警、逃逸证据及回归见 [R92 交接](R92-HANDOVER.md)。R91 巡航提速、危险驾驶分级、真实输入及回归、发布指纹见 [R91 交接](R91-HANDOVER.md)。R90 根因及历史连续输入记录见 [R90 交接](R90-HANDOVER.md)。早期 R89 真机未通过，当时部署由 Claude 承担（历史安排）。近期测试分支的停车、相册、追捕及发布记录见 [R89 交接](R89-HANDOVER.md)、[R88 交接](R88-HANDOVER.md)、[R87 交接](R87-HANDOVER.md)、[R86 交接](R86-HANDOVER.md) 与 [R85 交接](R85-HANDOVER.md)。下文保留早期架构和部署背景。

> **交接日期**：2026-12-18  
> **当前最新线上可用版本**：`v20261217n`  
> **线上参考地址**：`https://laodayedeyizhan.top/games/kyoto-drive/`  
> **工程性质**：纯前端原生 ES5/ES6+ / Three.js 3D 驾驶与警匪追逐网页游戏（零构建工具、零后端依赖、纯静态文件即可运行）

---

## 1. 当前版本与技术架构

- **当前版本**：`v20261217n`（对应 `index.html` 中各模块的 `?v=20261217*` 缓存版本号，所有模块已完整联调并通过线上实测）。
- **技术栈**：
  - **渲染引擎**：Three.js（已内置于 `lib/three.min.js`，WebGL2 / WebGL1，附带 `software.js` 作为 CPU 兼容模式兜底 `?compat=1`）。
  - **材质与光影管线**：`ACESFilmicToneMapping` + 512 级 `PMREMGenerator` 预过滤物理环境贴图（Split-Sum IBL）+ `MeshStandardMaterial` / `MeshPhysicalMaterial` 清漆车漆 + 实时 Sobel 切线空间法线贴图（`normalMapFromCanvas`）+ 聚焦型软阴影（`PCFSoftShadowMap`）。
  - **音频系统**：Web Audio API 合成（引擎混动声、汽车喇叭、日本京都府警双音警示警笛 `playPoliceSiren` 且支持随距离衰减） + HTML5 `<audio>` 流式播放本地 7 首完整原曲 MP3（`music/01.mp3` ~ `07.mp3`）。
  - **持久化与本地存储**：浏览器 `IndexedDB` / `localStorage`（存档、交通成绩单、景点收藏、曲目偏好，见 `software.js` 与 `journal.js`）。
  - **移动端适配**：虚拟触控方向盘/踏板（`controls.js`） + 一键强制横屏旋转容器与防误退/防侧滑退出守卫（`force-landscape.js`） + 自适应贴顶超薄提示胶囊（`travel.css`）。

---

## 2. 完整项目目录结构与依赖清单

### 2.1 运行时依赖清单
- **无 `package.json` / `node_modules`**：本项目为原生静态网页工程，不需要 Webpack、Vite、Node.js 或任何构建打包步骤。
- **唯一第三方前端库**：`lib/three.min.js`（Three.js，随附 `lib/THREE-LICENSE.txt`），直接通过 `<script src="./lib/three.min.js"></script>` 加载。

### 2.2 目录结构（共 95 个文件，总计约 53.5 MB）
```text
kyoto-drive/
├── index.html                 # 主页面入口、HUD 结构、弹窗容器与脚本加载顺序（含 ?v= 版本号）
├── style.css                  # 基础界面、开始封面（使用 start.jpg）、菜单与响应式布局
├── travel.css                 # 旅行日志、违章横幅、拘留处置面板、曲单弹窗与手机横屏适配样式
├── start.jpg                  # 游戏开始封面背景图（1280×850 实景渲染图）
├── PROJECT_HANDOVER.md        # 本项目交接文档（开发工程包内含，Nginx 发布包可排除）
├── 改动清单.txt                # 历史 33 轮迭代详细更新日志（开发工程包内含）
├── GAMES_DEPLOY_GUIDE.md      # 原站点 WordPress 静态目录部署备忘（开发工程包内含）
├── lib/
│   ├── three.min.js           # Three.js 引擎（已内置，离线可用）
│   └── THREE-LICENSE.txt      # Three.js 开源许可
├── music/
│   └── 01.mp3 ~ 07.mp3        # 7 首完整原曲背景音乐（约 35.3 MB，随机不重复洗牌播放）
└── photos/
    ├── river/ (01~05.jpg + config.js)   # 景点 1：鸭川河畔实景图
    ├── mall/  (01~05.jpg + config.js)   # 景点 2：四条河原町 B1
    ├── gion/  (01~05.jpg + config.js)   # 景点 3：八坂神社 · 祇园
    ├── coin/  (01~05.jpg + config.js)   # 景点 4：格子町
    ├── gas/   (01~06.jpg + config.js)   # 东山给油所（6 张加油等待期欣赏照片）
    ├── garden/(01~05.jpg + config.js)   # 景点 5：青枫庭院
    ├── street/(01~05.jpg + config.js)   # 景点 6：竹影小径
    ├── temple/(01~05.jpg + config.js)   # 景点 7：清水寺 · 东山
    └── peak/  (01~05.jpg + config.js)   # 景点 8：东山眺望台
```

### 2.3 核心源码文件作用说明（按 `index.html` 加载顺序）
1. `software.js`：无 WebGL 时的 CPU 软光栅兜底渲染器（`ScenicCPU`）及本地存储封装。
2. `core.js`：Three.js 场景/相机/ToneMapping 初始化、基础几何/合批工具（`bake`）、512 级 PMREM 环境反射贴图（`buildEnvCube`）、实时法线贴图生成（`normalMapFromCanvas`）。
3. `landscape.js`：动态天空穹顶着色器（4 种氛围：`晴樱` / `秋夕` / `暮蓝` / `烟雨`）、东山三层连峰、鸭川水波与焦散光网着色器、3D 樱/枫/银杏/柳树与风吹摇曳、空气微粒与细雨特效。
4. `street.js`：1024 写实沥青路、法线花岗岩步道、四条大桥（木护栏与古铜拟宝珠）、京町家与先斗町临水茶屋、512 级本瓦屋檐、断头路障与掉头警示牌。
5. `sedan.js`：主车（右舵翡翠绿轿车 `京み 08·16`，含全景天窗、LED 尾灯、前大灯、刹车盘、内部方向盘与后视镜）及通用轿车建模（`sedan`）。
6. `traffic.js`：精细人物建模 `dressMan`（含京都府警白手套+制帽+反光带+罚单板、和服和伞游人、现代行人）、斑马线过街行人（过灯后沿人行道继续漫步）、自行车、京都市营 207 巴士、京都出租车、轻卡及聚焦型太阳阴影。
7. `audio.js`：7 首 MP3 随机洗牌播放器、曲目列表与切歌逻辑、Web Audio 混合动力行驶音（怠速 0 底噪）、汽车喇叭、京都府警双音警笛（支持随距离音量衰减 `playPoliceSiren(cycles, volumeScale)`）。
8. `route.js`：鸭川至东山眺望台路线几何样条、坡度与曲率计算（`lineS`、`gradeY`、`bearing`、`angleDiff`）。
9. `prices.js`：金额、油价、限速、4 档难度配置（`DIFFICULTIES`：`轻松观光`/`标准驾驶`/`挑战旅行`/`拟真大师`）及各项罚款/宽限参数（违停 `¥500`）。
10. `places.js`：8 处景点 + 东山给油所坐标、车位判定（`inBay`、`inLot`）、旅途状态对象（`newTrip`，含保证金累计字段 `depositDeducted`）。
11. `costs.js`：扣费记账（`charge`，余额扣完自动转扣保证金、不中断游戏）、油耗统计、加油与道路救援逻辑。
12. `rules.js`：交规判定、违章飘字、违停倒计时、车前 4.5s 现场执法动画衔接、单车 vs 警车追逃状态机（摆脱后停车再追、可反复逃逸）及截停后「罚款及行政拘留决定」图文面板渲染。
13. `return.js`：东山眺望台山顶倒车入位引导与返程下山逻辑。
14. `higashiyama.js`：东山山道沿途建筑、八坂之塔（五重塔）、石灯笼、鸟居、茶屋与清水寺山景细节。
15. `guide.js` & `navigation.js`：顶栏导航指引、转弯/红绿灯/断头路提示、沿途车位进出指引。
16. `forecourts.js`：9 处停车区建筑与内景、停车场避让行人（`lotWalkers`）、16 名街头巡警（`beatOfficers`）、黑白熊猫警车（`impoundCar`）与执法警官（`impoundOfficer`）的追逐、绕前截停、防穿墙约束（`clampCruiserPose`、`clampOfficerWalkable`）。
17. `album.js` & `getout.js`：下车实景相册全屏画廊（自动收缩顶栏与隐形驾驶按键）、个人收藏相册。
18. `journey.js` & `journal.js`：难度选择弹窗、东山给油所加油与艺术欣赏过渡、旅行日志与交通成绩单导出 PNG。
19. `force-landscape.js` & `controls.js`：手机端强制横屏、防误触二次确认退出、虚拟方向盘/踏板、HUD 仪表与路线图谱。
20. `drive.js`：主循环（`tick` / `step` / `render`）、物理运动与碰撞检测（`constraints` / `roadFits`）、前车白车过灯永久驶离逻辑、被截停锁车控制及 1 帧取证抓拍钩子（`_captureArrestSnap`）。

---

## 3. 已完成的核心功能

1. **完整 3D 京都兜风路线（右舵驾驶）**：鸭川河畔 → 四条大桥 → 东岸街口（红绿灯） → 四条商店街（含 B1 地下车库） → 东山山道 → 东山眺望台（倒车入位与返程）。
2. **4 档驾驶难度 & 4 种动态大气氛围**：支持随时切换难度与 `晴樱 / 秋夕 / 暮蓝 / 烟雨` 四种光影天气（雨天自动开启雨刮与湿润镜面水洼反光）。
3. **8 处景点下车赏景 + 东山加油站画廊**：停入车位挂 P 挡拉手刹可全屏浏览对应景点实景照片；东山给油所加油等待期提供提示并自动弹出 6 张加油站画廊。
4. **完整音频与曲单控制**：7 首完整原曲随机不重复洗牌播放、一键切歌、曲目挑选、暂停、静音与切后台自动停播。
5. **单车 vs 京都府警追逐战系统（近期重点玩法）**：
   - 违停 5 秒先罚 `¥500`，随后开启简洁无剧透的劝离倒计时；倒计时结束前把车开走，警察不再追赶。
   - 倒计时归零后先播放交警车前现场核查动画（约 4.5s）；若此时强行驶离 `> 10m`，触发低速警车后方追赶（警车最高速低于玩家），拉远至警笛声消失（`> 48m`）即静默摆脱。
   - 摆脱后一旦停车或低速爬行（或驶出景点停车场），警车会从后方再次鸣笛追来；在警车真正切到车头前，踩油门提速仍可反复逃逸；若停下或速度过慢，警车会沿宽敞侧道超车并斜横挡在车头正前方截停锁车。
   - 逃逸途中碰撞/违章继续扣款，余额归零后自动转为「扣保证金」且不中止游戏。
   - 最终被警车截停后，展示带有实时 3D 现场取证抓拍图、`REC` 标尺、`截停拘留` 印章、行政拘留天数（5–15 日）及四栏罚款/保证金明细的执法处置画面。

---

## 4. 最近修改的内容（`v20261217h` ~ `v20261217n`）

- **`v20261217h`**：重做高精细京都府警人物模型（大檐制帽、金色旭日章、黄色反光斜挂带、白手套与手持罚单板）；升级警车到位与车前开单动画后再弹结案牌；去除倒计时中“30秒”字样。
- **`v20261217i` ~ `v20261217j`**：违停罚款改为 `¥500`；实装倒计时前离开不追、倒计时后逃逸追赶与车前斜横截停；精简全部提示为无剧透短语，并隐藏躲进停车场期间的提示横幅。
- **`v20261217k`**：前车白车过红绿灯后直行驶离并永久消失；改为低速警车追赶与警笛声随距离淡出消失的逃逸机制；加入可反复逃逸、保证金扣除不断局，以及全新的「罚款及行政拘留决定」图文界面。
- **`v20261217l`**：修复街头巡警回程倒走、过街行人过完红绿灯原地停滞、警官下车/车辆/行人多处穿墙穿车问题；将手机端/横屏下的追逐与违章条收窄为贴顶超薄单行胶囊，避免遮挡前方驾驶视线。
- **`v20261217m`**：引入 512 级 PMREM 物理环境反射贴图、实时 Sobel 法线贴图、512 级黑釉本瓦屋檐、2.17 倍聚焦阴影密度、鸭川焦散水波与清漆车漆/高反光玻璃升级。
- **`v20261217n`**：修复逃逸过程中玩家停车或低速缓行时后方警车卡在车后不拦车的问题，增加动态绕超选道与横向避让。

---

## 5. 外部资源依赖与本地绝对路径检查结论

经全量脚本扫描本工程所有代码文件（`.html` / `.css` / `.js`）：
- **外部 HTTP/HTTPS 资源依赖**：**0 个**（运行时不请求任何 CDN、外部字体、外部 API 或远程图片/音频，全部字体回退系统衬线/无衬线字体，Three.js 与所有媒体均本地自带）。
- **代码中的本地绝对路径**：**0 个**（所有资源引用均为 `./` 相对路径，如 `./lib/three.min.js`、`./music/01.mp3`、`./photos/gas/01.jpg`）。
- **仅文档中的路径说明**：`GAMES_DEPLOY_GUIDE.md` 与 `改动清单.txt` 中记录了原演示站点 URL（`https://laodayedeyizhan.top/games/kyoto-drive/`）及原服务器部署目录（`/var/www/html/games/`），均不参与游戏运行；Nginx 发布包已排除这些文档。
- **密钥/凭证/缓存目录**：工程内**无任何**密钥、密码、`.env`、`node_modules` 或构建缓存文件。

---

## 6. 启动、构建与 Nginx 部署说明

### 6.1 本地开发与试玩启动方法
由于浏览器安全策略禁止在 `file://` 协议下正常加载音频与局部模块，请在本地使用任意静态 HTTP 服务器启动（无需构建编译）：
```bash
# 方式 A：使用 Python（进入 kyoto-drive 的上一级目录，或直接在 kyoto-drive 内启动）
cd kyoto-drive
python -m http.server 8080
# 浏览器打开 http://localhost:8080/
```
> 修改任意 `.js` / `.css` 后，记得同步更新 `index.html` 中对应 `<script>` / `<link>` 的 `?v=YYYYMMDDx` 查询参数以防浏览器强缓存旧文件。

### 6.2 构建方法
- **无需构建（Zero-Build）**：所有代码均直接运行于浏览器。若需打包发布，使用标准 POSIX `/` 路径的 ZIP 压缩即可（Windows 下切勿用默认 `Compress-Archive` 写入 `\` 路径分隔符，建议使用 Python `zipfile` 或 `7z`）。

### 6.3 Nginx 部署方法
直接将「Nginx 网页发布 ZIP」解压到 Nginx 静态根目录即可，例如目标路径 `/var/www/html/games/kyoto-drive/`：
```nginx
location /games/kyoto-drive/ {
    alias /var/www/html/games/kyoto-drive/;
    index index.html;
    try_files $uri $uri/ /games/kyoto-drive/index.html;

    # 建议为带 ?v= 版本号的脚本与媒体开启缓存，index.html 禁用强缓存
    location ~* \.(mp3|jpg|jpeg|png|webp)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```
确保服务器具备标准 MIME 类型支持（`.js` -> `application/javascript`，`.mp3` -> `audio/mpeg`），目录权限 `755`、文件权限 `644`。

---

## 7. 已知问题与尚未完成的功能 / 后续开发建议

1. **电影级后处理管线（尚未开始）**：用户上一轮刚提出「把游戏的效果提升到电影效果，分步骤进行」，受限于本次仅做交接打包，该阶段**尚未动工**。经初步核对，当前内置的 `lib/three.min.js` **未包含** `EffectComposer`（需从 Three.js 官方 examples 引入或手写一个轻量的 `WebGLRenderTarget` + 全屏合成着色器来实现 Bloom 泛光、动态景深、太阳体积光/光束及电影胶片色彩分级）。
2. **建议后续开发方向**：
   - **第一步（电影级后处理）**：基于双屏 `WebGLRenderTarget` 增加低开销高光 Bloom（夜间灯笼、红蓝警灯、车尾灯与水面反光产生真实电影辉光）+ ACES 电影色调微调，注意为手机端保留画质降级开关（`high` / `eco`）。
   - **第二步（追逐玩法深化）**：可在东山山道或商店街加入更多警车路障点或动态分流点，丰富多阶段追逃的线路选择。
   - **第三步（性能与包体优化）**：`music/` 7 首完整 MP3 共约 35.3 MB，若后续部署到带宽较小的服务器，可考虑提供音质分级或按需流式预加载优化，同时保持原曲完整不截断。

---
## 2027-01-01 R99 最新接手说明（优先于历史轮次）
R98 不单独部署；正式与测试线上核实仍 R97（113f1ec / r97-7e7640465ec99b7e）。R99 合并 R98 全部画面，基于 R93 初级存档的原追逐逻辑，补主动停车、真实三车角色重分配、正常交通车避让恢复。保留 R92 三级规则与初级存档 `archive/r93-pursuit-beginner`，所有此前通过的停车、照片、巡航、六级结算及1.50倍率下限不动。最新完整实现、根因、测试状态、真实限制和验收流程见 [R99-HANDOVER.md](R99-HANDOVER.md)。R99 发布指纹 r99-77ecfb4a4c7f9291；只推 chatgpt-dev；Muse 再部署测试目录，正式版 R97 不动，不合并 main。真实 iPhone 帧率和肉眼画面是在测试部署后的用户验收事项，不用软件截图代替。移交文档更新；临时PHP部署与回滚规矩不变。
