# GitQuickly × Motrix 像素级 UI 规划

## 原则

- **产品**：GitQuickly（GitHub 镜像测速 + HTTP 分段下载）
- **视觉与交互**：直接引用 `motrix/src/renderer` 的 Motrix 壳（MIT），不启动 aria2 / 插件 / SQLite 引擎

## 架构

```
electron/
  src/renderer/src/gitquickly/   # 路由与业务页
  src/renderer/src/shims/        # transport、侧栏色、新建任务等适配
  src/renderer/src/styles/       # globals.css + sidebar-color.css（来自 Motrix）
motrix/                          # UI 源码引用（@renderer / @shared 别名）
```

## 已完成

### Phase 1

- Tailwind 4 + Motrix `globals.css` / tokens
- 真实组件：`SidebarProvider`、`WindowChrome`、`PanelShell`、`Button`、`Input`
- Motrix 窗口控件 IPC 桥（最小 `motrix:invoke`）

### Phase 2（下载列表）

- `mapGqToMotrixTask` + Motrix `makeDownloadTask`
- 官方 `TaskRow`、`TaskColumnHeader`、`VirtualList`、`StatusPill`、`TaskProgress`
- 列：名称 / 大小 / 进度 / 状态 / 下行（`downloadSpeedBps` 由主进程估算）

### Phase 3（进行中）

- **下载页**：`StatusTitleMenu`、筛选 Tab、`FilterSearchCommand`、`ListViewMenu`、多选 + 批量暂停/恢复/删除、`EmptyTasks`（Cubic Glass）、底部速度条
- **新建任务**：Motrix `FooterActions` / `InputGroup` / `task-form-layout` 版式
- **设置**：Motrix `SettingsCard` 网格 + `AppearanceDialog` + 精简下载设置对话框
- **桥接**：`use-task-list` shim、`motrix:invoke` 任务命令与 `getStats`

## 后续（Phase 4）

1. **Inspector 抽屉**（需 `recharts` 等依赖或继续裁剪）
2. **完整 `TaskActionsMenu`** / 右键菜单与 Motrix 完全一致
3. **Github 加速页** Motrix Panel 对齐

## 本地运行

```powershell
cd electron
npm run dev
```