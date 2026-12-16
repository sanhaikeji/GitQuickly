# GitQuickly

GitHub 镜像测速 + 多线程 HTTP 下载。**主产品**是用 **Motrix 的界面结构** 重做的 Electron 版（`electron/`），不是 Motrix 插件，也不会去跑 aria2 全套引擎。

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

GitHub Pages 是静态站，用户提交中转会打开带好内容的 Issue；`relay` 标签的 Issue 由 Action 写入 `docs/relays.json` 并重新部署。客户端测速合并：内置站 + 本机已保存 + Pages 上的 `relays.json`。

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