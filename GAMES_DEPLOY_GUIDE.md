# 老大爷的驿站 · `games/` 静态游戏目录部署手册（实测核实版）

> 更新日期：2026-12-16（Asia/Shanghai）
> 站点：`https://laodayedeyizhan.top/`
> 现有三款游戏：`/games/cat-office/`、`/games/street-alert/`、`/games/kyoto-drive/`（末尾保留斜杠）

---

## 1. 已核实的线上环境事实
- **服务器**：东京 AWS Lightsail（`16.76.62.157`），对外 SSH 当前关闭。
- **`games/` 实测绝对路径**：`/var/www/html/games/`（已通过 2026-12-16 三次实测部署核实）。
- **首页游戏入口**：由 WordPress 插件 Code Snippets 的 **片段 ID 9（`cat office homepage entry`，Active）** 注入。新增游戏入口改该片段，**不要直接改首页 HTML**，更新已有游戏无需触碰 ID 9。

---

## 2. 现行标准部署流程（WordPress 后台 · 实测稳定）
1. **打包为 Linux 标准 POSIX `/` 路径的 `.zip`**（上限 80 MB）：
   - 在 Windows 上**禁止**直接用 PowerShell `Compress-Archive`（会写入反斜杠 `\` 导致 Linux PHP `ZipArchive` 解压出异常文件名）；
   - 统一使用 Python `zipfile` 打包，确保顶层目录为 `<游戏名>/`（如 `kyoto-drive/index.html`）且所有路径均为正斜杠 `/`。
2. **上传至媒体库**：
   - 使用管理员账号 `user` 登录 `https://laodayedeyizhan.top/wp-admin/`；
   - 打开 `media-new.php?browser-uploader` 上传 `.zip` 文件。
3. **通过临时 Code Snippet 原子备份并解压**：
   - 新建临时片段（作用域选 **Only run in administration area**），通过带查询参数的 `admin_notices` 钩子触发一次：
     - 先解压到临时目录并校验 `<游戏名>/index.html` 存在；
     - 将现有 `/var/www/html/games/<游戏名>` 重命名为 `<游戏名>-bak-YYYYMMDD-HHMMSS` 留存备份；
     - 原子替换新目录，失败自动回滚。
4. **立即彻底删除临时片段（硬要求）**：
   - 解压看到 `DEPLOY_OK` 后，立即停用、移入回收站并**永久删除**临时片段（严禁动 ID 9 及其他已有片段）。
5. **前台亲眼验收**：
   - 打开 `https://laodayedeyizhan.top/games/<游戏名>/` 确认 HTTP 200、0 报错、新功能可见可玩，并确认首页 `https://laodayedeyizhan.top/` 正常。

---

## 3. 若未来决定开通 SSH 直连（可选预留）
- 在 Lightsail 防火墙放行非 22 端口，建立仅对 `/var/www/html/games/` 有写权限的专用部署账号；
- 在本机用 `ssh-keygen -t ed25519 -f ~/.ssh/yizhan_deploy` 生成密钥，私钥仅留本机，公钥写入服务器 `authorized_keys`；
- 核实文件属主与权限（目录 `755`、文件 `644`）后再用 `rsync` 同步。
