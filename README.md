# GitQuickly

GitHub 镜像测速 + 多线程 HTTP 下载。**主产品**是 Electron 版（`electron/`）：界面大量复用开源项目 **[Motrix](https://motrix.app)**（MIT，Copyright 2018-present Dr_rOot）的窗口/侧栏/列表代码；下载与测速由 GitQuickly 自己实现。**不是 Motrix 官方产品或插件**，也不跑 aria2 全套引擎。

法律声明见 [NOTICE.md](NOTICE.md)、[LICENSE](LICENSE) 与 vendored 的 [`motrix/LICENSE`](motrix/LICENSE)。`motrix/` 里部分图标/素材 **不属于 MIT**，见 [`motrix/THIRD_PARTY_NOTICES.md`](motrix/THIRD_PARTY_NOTICES.md)。

| 版本 | 目录 | 说明 |
|------|------|------|
| **Electron（主推荐）** | `electron/` | Motrix 式 inset 侧栏、面板、路由；逻辑仍是 GitQuickly |
| **WinUI 3** | `GitQuickly/` | Windows 原生经典界面（可选实验主题） |
| **Motrix 源码** | `motrix/` | **仅 UI/布局参考**（MIT），勿当作本产品运行时 |

## Electron 开发（Motrix 像素级壳）

直接引用 `motrix/src/renderer` 的 shadcn/Tailwind 组件；业务仍为 GitQuickly IPC。详见 [docs/PIXEL-MOTRIX-PLAN.md](docs/PIXEL-MOTRIX-PLAN.md)。

```powershell
cd electron
npm install
npm run dev
```

## 中转目录（GitHub Pages）

公开目录：https://sanhaikeji.github.io/GitQuickly/

GitHub Pages 是静态站，用户提交中转会打开带好内容的 Issue；`relay` 标签的 Issue 由 Action 写入 `docs/relays.json` 并重新部署。

## 浏览器配套插件（1.2.0）

Chrome / Edge 扩展见 [`extension/`](extension/README.md)：在 GitHub 页将链接发往桌面端测速或新建下载。桌面端监听 `127.0.0.1:39231`，并注册 `gitquickly://` 协议。设计说明：[`docs/design/1.2.0-feature-design.md`](docs/design/1.2.0-feature-design.md)。

Electron 客户端对列表内中转**并发** `HEAD` 测速（默认同时打满最多 **128** 路，设置项 `mirrorTestConcurrency`；站数更少时全部一起发），完成一条刷新一条。列表来源：`electron/src/shared/builtin-mirrors.json`（`node scripts/gen-builtin-mirrors.mjs` 可扩充）+ 本机自定义 + Pages `relays.json`。

对外介绍文稿（掘金/知乎可直接粘贴）：[`docs/marketing/`](docs/marketing/README.md)。仓库 **Discussions → Announcements** 有 RC 说明与文稿索引。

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