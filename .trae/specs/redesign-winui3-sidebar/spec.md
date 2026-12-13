# WinUI 3 原生界面重设计规格

## Why

当前主窗口将所有功能（输入区、测速结果、下载信息、任务列表）垂直堆叠在一个可滚动页面中，信息密度高、操作路径长。为了提供更符合 Windows 11 视觉风格的原生体验，需要将界面重设计为左侧边栏导航 + 多页面布局，使功能分区更清晰、操作更集中。

## What Changes

- 使用 `Microsoft.UI.Xaml.Controls.NavigationView` 作为左侧边栏导航，替代现有标题栏 + 滚动内容布局。
- 将主界面拆分为 4 个页面：
  - **下载**（Download）：包含 URL 输入、测速选择、保存位置、文件名、状态条。
  - **任务**（Tasks）：下载任务列表，占据完整页面宽度。
  - **加速站**（Mirrors）：测速结果列表，支持单独测速/刷新。
  - **设置**（Settings）：线程数、保存路径默认设置、关于信息。
- 采用 WinUI 3 原生视觉：Mica/Acrylic 背景、NavigationView 默认样式、ContentDialog、InfoBar、CommandBar。
- 保留现有业务逻辑（DownloadManager、DownloadService、MirrorProvider、SpeedTestService）不变，仅调整 UI 层。
- 保留现有按钮修复逻辑（TaskItemTemplate 中的 `Click="TaskButton_Click"`）。

## Impact

- Affected code: `MainWindow.xaml`, `MainWindow.xaml.cs`, `Styles/Styles.xaml`, `App.xaml`（主题资源）。
- Affected specs: 无现有相关 spec，本次为新增设计规格。

## ADDED Requirements

### Requirement: 左侧边栏导航

The system SHALL provide a left-side `NavigationView` that allows switching between primary pages.

#### Scenario: 页面切换
- **WHEN** the user clicks a navigation item in the sidebar
- **THEN** the main content area displays the corresponding page
- **AND** the selected item is visually highlighted

### Requirement: 下载页面

The system SHALL provide a dedicated Download page that consolidates URL input, mirror speed test, resolved URL, save folder, file name, and status feedback.

#### Scenario: 测速并选择
- **WHEN** the user enters a URL and clicks the speed-test button
- **THEN** the system tests mirror latencies and displays results in a list
- **AND** selecting a result updates the resolved URL and save folder

#### Scenario: 添加到任务
- **WHEN** the user clicks "添加到任务"
- **THEN** a new download task is created and the user is navigated to the Tasks page

### Requirement: 任务页面

The system SHALL provide a Tasks page that lists all download tasks and supports pause/resume/retry/open-folder/remove actions.

#### Scenario: 任务操作
- **WHEN** the user clicks a task action button
- **THEN** the corresponding action is executed via `DownloadManager`

### Requirement: 加速站页面

The system SHALL provide a Mirrors page that lists mirror stations and allows independent speed testing.

#### Scenario: 刷新测速
- **WHEN** the user clicks "重新测速"
- **THEN** the system re-tests all mirrors and updates the list order by latency

### Requirement: 设置页面

The system SHALL provide a Settings page for default download folder, default thread count, and about information.

#### Scenario: 保存默认设置
- **WHEN** the user changes default folder or thread count
- **THEN** the settings are persisted to local app settings

### Requirement: 原生视觉风格

The system SHALL use native WinUI 3 controls and styling: `NavigationView`, `InfoBar` for status, `ContentDialog` for confirmations, `CommandBar` for page actions, and Mica/Acrylic materials.

#### Scenario: 视觉一致性
- **WHEN** the app is running on Windows 11
- **THEN** the window uses Mica material and native typography/spacing

## MODIFIED Requirements

无现有 spec 需要修改。

## REMOVED Requirements

无需要移除的需求。
