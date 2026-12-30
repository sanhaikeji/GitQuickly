# GitQuickly 开发说明

面向贡献者。普通用户请看仓库根目录 [README.md](../README.md)。

GitQuickly 的主产品是 Electron 版（`electron/`）。界面大量复用开源项目 **[Motrix](https://motrix.app)**（MIT，Copyright 2018-present Dr_rOot）的窗口、侧栏与列表代码；下载与测速由 GitQuickly 自己实现。**不是 Motrix 官方产品或插件**，也不运行 aria2 全套引擎。

法律声明见 [NOTICE.md](../NOTICE.md)、[LICENSE](../LICENSE) 与 vendored 的 [`motrix/LICENSE`](../motrix/LICENSE)。`motrix/` 里部分图标/素材 **不属于 MIT**，见 [`motrix/THIRD_PARTY_NOTICES.md`](../motrix/THIRD_PARTY_NOTICES.md)。

| 版本 | 目录 | 说明 |
|------|------|------|
| **Electron（主推荐）** | `electron/` | Motrix 式界面壳；逻辑仍是 GitQuickly |
| **WinUI 3** | `GitQuickly/` | Windows 原生界面（本仓库另线维护） |
| **Motrix 源码** | `motrix/` | **仅 UI/布局参考**（MIT），勿当作本产品运行时 |

## Electron

直接引用 `motrix/src/renderer` 的组件；业务仍为 GitQuickly IPC。详见 [PIXEL-MOTRIX-PLAN.md](PIXEL-MOTRIX-PLAN.md)。

```powershell
cd electron
npm install
npm run dev
```

测试（本地 mock HTTP 服务，不访问外网镜像）：

```powershell
cd electron
npm test
```

## 中转目录（GitHub Pages）

公开目录：https://sanhaikeji.github.io/GitQuickly/

GitHub Pages 是静态站，用户提交中转会打开带好内容的 Issue；`relay` 标签的 Issue 由 Action 写入 `docs/relays.json` 并重新部署。

## 浏览器配套插件

Chrome / Edge 扩展见 [`extension/`](../extension/README.md)：在 GitHub 页将链接发往桌面端测速或新建下载。桌面端监听 `127.0.0.1:39231`，并注册 `gitquickly://` 协议。设计说明：[`design/1.2.0-feature-design.md`](design/1.2.0-feature-design.md)。

Electron 客户端对列表内中转**并发**探测（默认最多 **128** 路，设置项 `mirrorTestConcurrency`），再对排名靠前的候选做短时下载抽样。列表来源：`electron/src/shared/builtin-mirrors.json`（`node scripts/gen-builtin-mirrors.mjs` 可扩充）+ 本机自定义 + Pages `relays.json`。

下载实现要点：

- `HEAD` 失败不会单独中止任务，会改用 `GET` 探测。
- 分段下载若发现镜像忽略 `Range`（返回整文件 `200`），会改走单连接，避免把完整响应写进分段偏移造成坏文件。
- 完成后核对文件大小；若原始链接是 GitHub Release 附件，会向 **api.github.com**（不是镜像）读取官方 SHA-256，不一致则失败。
- 当前镜像失败时，会按测速结果自动尝试后续镜像。
- 主进程 HTTP 使用运行时自带 `fetch`（不要在 Electron 33 里加载需要 Node 22 的 `undici` 8）。

## 发布 Electron 版（CLI）

版本号以 `electron/package.json` 的 `version` 为准；`CHANGELOG.md` 需有对应 `## [x.y.z]` 小节；`README.md` 下载链接需同名版本与 `v` tag。

```bash
# 查看子命令
node scripts/gitquickly-release.mjs help

# 发版前自检（任意系统）
node scripts/gitquickly-release.mjs check
cd electron && npm test

# 本地 Windows 完整流水线：校验 → 测试 → verify:pack → 打包
node scripts/gitquickly-release.mjs run

# 推荐：打 tag 并推送，由 GitHub Actions 构建并上传安装包
node scripts/gitquickly-release.mjs run --skip-build --tag --push-tag

# 或在 Windows 本机打包并直传 GitHub（需 GH_TOKEN）
node scripts/gitquickly-release.mjs run --tag --push-tag --publish
```

推送 `v*` tag 后会运行 [`.github/workflows/release-electron.yml`](../.github/workflows/release-electron.yml)（Windows Setup/Portable + `latest.yml` + Linux AppImage/deb）。RC 版本（含 `-rc.`）会标记为 GitHub Pre-release。

OneDrive 可能锁住 `electron/release`；仍可用 `scripts/release-electron-win.ps1` 把产物写到 `%TEMP%` 再拷回。

在 `electron/` 目录也可：`npm run release -- check`

## WinUI

```powershell
dotnet build GitQuickly\GitQuickly.csproj -c Release -p:Platform=x64
.\scripts\publish.ps1
```

## 导入已下载的 Motrix ZIP

若需对照 Motrix 组件与样式：

```powershell
.\scripts\import-motrix-zip.ps1 -ZipPath "路径\Motrix-main.zip"
```
