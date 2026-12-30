# Changelog

## [Unreleased]

### Fixed
- 发布 CLI 的 `check` 在 GitHub Actions（tag 已存在）下不再误报失败；Release workflow 支持 `workflow_dispatch` 按 tag 重跑。

## [1.2.0-rc.5] - 2026-12-30

### Added
- 发布 CLI：`node scripts/gitquickly-release.mjs`（校验版本、测试、打包、打 tag）；推送 `v*` tag 时 **Release Electron** Actions 自动上传 Windows + Linux 安装包。
- 下载完成后核对文件大小；若链接是 GitHub Release 附件且官方 API 提供 SHA-256，则向 GitHub（非镜像）校验，失败时给出明确错误。
- 当前镜像失败时自动改用测速结果中的下一个镜像。
- 镜像排序在延迟探测之后，对领先候选做短时下载抽样，按实际速度排序。
- 浏览器扩展补齐 16/32/48/128 图标（由现有应用图标导出）。
- 面向用户的 README 中文说明；开发细节移至 `docs/DEVELOPMENT.md`。

### Fixed
- `HEAD` 探测失败不再单独中止下载。
- 镜像忽略 `Range`、对分段请求返回整文件时，改为单连接下载，避免写出损坏文件。
- 主进程改用运行时自带的 `fetch`，避免 Electron 自带 Node 无法加载 `undici` 8（需要 Node ≥ 22.19）导致启动失败。
- 镜像忽略 Range 时等待其余分段结束再改单连接；暂停不会被回退或校验完成覆盖；GitHub 摘要查询带超时且可取消。

## [1.2.0-rc.4] - 2026-12-19

### Fixed
- Windows **路径显示/复制**：扩展目录、CRX、下载目录等经 `formatPathForDisplay` 统一为反斜杠。
- 开发/预览下 **extension 目录定位**（不再错解析到仓库外）；Chrome 打包失败时回退 **crx3**。
- **重复启动**时不再在 `app.quit()` 后仍监听桥接端口导致崩溃；NSIS 启用 **unicode**。
- `dist:win` / CI 发布前强制 `verify:pack`，并上传 `latest.yml` + blockmap。

## [1.2.0-rc.3] - 2026-12-19

### Fixed
- **安装后无法启动**：主进程对 `electron-updater` 改用 `createRequire` 加载（修复 ESM 下 `Named export 'autoUpdater' not found`）。

### Added
- 发布前校验：`npm run verify:pack`（主进程 bundle 检查 + CRX 打包）；本地已对 `win-unpacked` 做过启动冒烟测试。

## [1.2.0-rc.2] - 2026-12-19

### Added
- **设置 → 浏览器插件**：「绑定并生成 CRX」一键打包内置扩展（Chrome CRX3 / `--pack-extension`），打开扩展管理页并定位安装文件；安装包 `extraResources` 自带 `extension/`。

## [1.2.0-rc.1] - 2026-12-19

### Added
- **浏览器配套插件**（`extension/`）：本地桥接 `127.0.0.1:39231`、`gitquickly://` 深度链接；**设置 → 浏览器插件**。
- GitHub **Release 页**：拦截 Assets 点击 / **下载全部** → 拉起应用，**逐项镜像测速** 后入下载队列。

## [1.1.7] - 2026-12-18

### Added
- **设置 → 版本与更新**：检查 GitHub Release、`electron-updater` 通道，应用内下载安装包并一键安装重启（便携版/开发模式除外）。
- 菜单与关于页入口；无 `latest.yml` 时回退 GitHub API 下载 Setup。

## [1.1.6] - 2026-12-18

### Added
- GitHub 加速页 **Release** Tab：输入仓库地址扫描 GitHub Release，版本卡片 + 附件选择（交互参考 yijian-mail 更新目录），支持加速下载、复制直链与打开发布页。
- 设计说明：`docs/design/github-releases-catalog.md`。

## [1.1.5] - 2026-12-18

### Added
- CI 标签发布：Windows（Setup + Portable）+ Linux（AppImage + deb），见 `release-electron.yml`。
- 镜像 Tab「启用 GH-Proxy 系」批量取消禁用。

### Changed
- 测速：HEAD 失败或不支持时自动 GET（Range `bytes=0-0`）重试。
- 下载任务记录并在检查器显示所用镜像名称。
- 设置可调测速超时（秒）。

## [1.1.1] - 2026-12-18

### Changed
- GitHub 加速页 UI：Motrix Tabs、统计 Badge、状态卡片与最佳镜像条；测速进度与失败列表过渡动画（尊重 `prefers-reduced-motion`）。
- 镜像 Tab：ToggleGroup 来源筛选、Switch 启用、斑马纹列表；「隐藏已禁用」默认关；双 Tab 均可刷新社区目录。

### Fixed
- `setMirrorPrefixEnabled` 返回值类型错误。

## [1.1.0] - 2026-12-18

### Added
- 镜像 Tab 底栏：启用计数、添加自定义中转；自定义行支持分享 Issue 与删除。

### Changed
- 测速 Tab 不再重复「添加中转」表单（与设计稿一致）。

## [1.1.0-rc.1] - 2026-12-18

### Added
- GitHub 加速页 **Tab「测速 | 镜像」**：镜像列表支持搜索/来源筛选、勾选启用（`disabledPrefixes` 持久化）。
- 测速可取消、进度条；复制最佳加速链接与测速摘要；失败结果默认折叠。
- 标题区显示 **启用 N / 共 M**；**刷新社区目录**（`relays.json` 会话缓存 + 手动刷新）。

### Changed
- 生产构建关闭 Agent 调试写盘（开发模式 / `GITQUICKLY_AGENT_DEBUG=1` 仍可用主进程日志）。

## [1.0.7] - 2026-12-18

### Added
- 下载设置中可配置镜像测速最大并发（1–128，默认 128）。

### Fixed
- 下载设置对话框默认状态补全 `mirrorTestConcurrency` 等字段，避免未加载 API 时保存异常。