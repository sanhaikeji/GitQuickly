# GitHub Release 资源目录（1.1.6 草案）

## 目标

在 **GitHub 加速** 页增加 Tab **Release**：用户输入 `owner/repo` 或仓库 URL，应用通过 GitHub API 列出 Release，选择版本与附件后走现有「测速 → 分段下载」链路。

## 参考（yijian-mail）

[`sanhaikeji/yijian-mail`](https://github.com/sanhaikeji/yijian-mail) 设置内 **「版本与更新」** 目录：

| 元素 | 行为 |
|------|------|
| `update-catalog-panel` | 固定宽度面板，标题 + 状态行 |
| `update-catalog-list` | 可滚动版本卡片列表，加载时 `is-loading` 降透明度 |
| `update-release-card` | 左选版本：`is-selected` 描边高亮；展示版本号、`release-capsule` 渠道色（正式/RC/Beta/Alpha）、日期与标签 |
| 下方区域 | 所选版本的说明摘要 + 操作（下载 / 浏览器打开） |

GitQuickly 采用 **同一信息架构**，用 Motrix/shadcn 的 `Tabs`、`Badge`、双边栏布局实现，而非整页遮罩（与加速页其它 Tab 一致）。

## 交互

1. 输入仓库 → **扫描 Release**（Enter 或按钮）。
2. 左侧卡片列表默认选中最新一条；右侧展示 notes 预览与 **附件列表**（文件名 + 体积）。
3. **加速下载所选附件** → `/add`，URL 为 `browser_download_url`（与测速 Tab 相同镜像解析）。
4. **复制直链** / **在浏览器打开发布页**。

## 技术

- 主进程 `listGithubReleases`（`undici` + `api.github.com`，`User-Agent: GitQuickly-Electron`）。
- 输入解析支持 `owner/repo`、`https://github.com/o/r`、带 `/releases/...` 的路径。

## 后续（可选）

- 记住最近扫描的仓库列表。
- 按平台高亮推荐附件（对齐 yijian-mail 的 exe/deb 选择逻辑）。
- API 限流时走中转镜像请求（与下载共用镜像池）。