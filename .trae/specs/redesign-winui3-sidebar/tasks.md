# Tasks

- [x] Task 1: 搭建 NavigationView 侧边栏与页面框架
  - [x] SubTask 1.1: 在 `MainWindow.xaml` 中用 `NavigationView` 替换现有标题栏与滚动布局
  - [x] SubTask 1.2: 创建 4 个 `Page` 文件：`DownloadPage.xaml`、`TasksPage.xaml`、`MirrorsPage.xaml`、`SettingsPage.xaml`
  - [x] SubTask 1.3: 在 `NavigationView` 中配置 `MenuItems`（下载、任务、加速站、设置）并绑定 `SelectionChanged` 事件
  - [x] SubTask 1.4: 在 `MainWindow.xaml.cs` 中实现页面切换逻辑

- [x] Task 2: 迁移并重构下载页面
  - [x] SubTask 2.1: 将 URL 输入、线程数、测速按钮、添加任务按钮移到 `DownloadPage.xaml`
  - [x] SubTask 2.2: 将测速结果列表、最佳下载地址、保存位置、文件名整合到 `DownloadPage.xaml`
  - [x] SubTask 2.3: 将 `MainWindow.xaml.cs` 中的测速与添加任务事件处理迁移到 `DownloadPage.xaml.cs`
  - [x] SubTask 2.4: 使用 `InfoBar` 替代原有状态条显示状态/进度

- [x] Task 3: 迁移并重构任务页面
  - [x] SubTask 3.1: 将任务列表与空状态移到 `TasksPage.xaml`
  - [x] SubTask 3.2: 将 `TaskItemTemplate` 从 `MainWindow.xaml` 移到 `TasksPage.xaml` 的页面资源
  - [x] SubTask 3.3: 将任务按钮点击处理逻辑（`TaskButton_Click`、`GetTaskFromContainer`）迁移到 `TasksPage.xaml.cs`
  - [x] SubTask 3.4: 使用 `CommandBar` 添加"清空已完成"等批量操作（可选）

- [x] Task 4: 创建加速站页面
  - [x] SubTask 4.1: 在 `MirrorsPage.xaml` 中实现镜像站列表
  - [x] SubTask 4.2: 添加"重新测速"按钮并调用 `SpeedTestService`
  - [x] SubTask 4.3: 将 `MirrorResultTemplate` 从 `Styles.xaml` 移到 `MirrorsPage.xaml` 或保留在全局资源

- [x] Task 5: 创建设置页面
  - [x] SubTask 5.1: 在 `SettingsPage.xaml` 中添加默认下载路径选择、默认线程数设置
  - [x] SubTask 5.2: 添加关于信息（应用名称、版本、作者）
  - [x] SubTask 5.3: 使用 `SettingsService`（JSON 文件）持久化设置

- [x] Task 6: 更新样式与主题资源
  - [x] SubTask 6.1: 在 `App.xaml` 中配置 `Mica` 或 `Acrylic` 背景
  - [x] SubTask 6.2: 清理 `Styles/Styles.xaml` 中不再使用的样式，补充页面通用卡片/按钮样式
  - [x] SubTask 6.3: 确保所有页面使用原生 WinUI 3 控件和一致间距

- [x] Task 7: 编译与验证
  - [x] SubTask 7.1: 使用 MSBuild 编译 Release 版本
  - [x] SubTask 7.2: 验证应用可正常启动，无崩溃日志

# Task Dependencies

- Task 2 依赖 Task 1（页面框架）
- Task 3 依赖 Task 1（页面框架）
- Task 4 依赖 Task 1（页面框架）
- Task 5 依赖 Task 1（页面框架）
- Task 6 可与 Task 2-5 并行，但需在 Task 7 前完成
- Task 7 依赖 Task 1-6
