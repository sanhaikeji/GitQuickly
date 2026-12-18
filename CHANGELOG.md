# Changelog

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