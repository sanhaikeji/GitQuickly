# 界面像 Motrix，但不是 Motrix 插件：GitQuickly 到底是什么？

> **摘要**：不少人第一眼会把 GitQuickly 当成「又一个 Motrix 皮肤」或「Motrix 的 GitHub 插件」。实际上它是 **独立的 Electron 应用**：复用 Motrix 开源 UI 结构与视觉习惯，**下载引擎、镜像测速、GitHub Release 能力与浏览器桥接均为自研**。本文说清楚边界、架构和 1.2.0-rc 插件值不值得装。

---

## 先回答搜索框里那句：和 Motrix 什么关系？

根据项目 [README](https://github.com/sanhaikeji/GitQuickly#readme) 与 [NOTICE.md](https://github.com/sanhaikeji/GitQuickly/blob/main/NOTICE.md)：

- **GitQuickly 不是 Motrix 官方产品、也不是 Motrix 插件。**
- `motrix/` 与 `electron` 内引用的 Motrix **渲染层组件** 遵循 **MIT**，用作 UI/布局参考与复用，版权归属原作者。
- **运行时下载与测速** 不依赖「跑满 aria2 全套 Motrix 后端」那条路；业务通过 GitQuickly 自己的 main 进程服务（镜像池、测速、下载管理、GitHub Release 列表、更新等）完成。

一句话：**长得像 Motrix，脑子是 GitQuickly。**

Motrix 用户会觉得侧栏、任务列表、inset 窗口很熟悉——这是刻意的，降低学习成本；但如果你期待「装个插件就进 Motrix」，那是误会。

---

## 产品边界：GitQuickly 专注什么？

**核心问题**：在中国大陆等资源网络环境下，**GitHub Release 资产与大文件** 经常需要绕一层公开中转；而中转站之间 **没有 universally 最快的答案**。

GitQuickly 的三层能力：

1. **镜像池管理** — 内置 + 自定义 + 可选社区 Pages 目录；可批量启用/禁用（含 GH-Proxy 系开关）。
2. **并发测速 + 多线程下载** — 下载前探测，任务可管理、可看见「哪条镜像赢了」。
3. **GitHub 工作流贴合** — 应用内扫 Release 目录（1.1.6）；浏览器 Release 页一点进队列（1.2.0-rc 插件）。

此外有 **应用内更新**（1.1.7，`electron-updater` + `latest.yml`），减少「又去网页找安装包」的循环。

**不主打**：通用 BT、长期资源库、网盘式同步——它更接近 **「GitHub 发版日的下载器」**。

---

## 架构一眼图（帮助写评测的读者）

```text
浏览器 (GitHub Release 页)
        │
        │  MV3 扩展 extension/
        ▼
127.0.0.1:39231  bridgeServer  ──►  bridgeImport（逐 URL 测速）
        │                                    │
        │ gitquickly:// 深度链接              ▼
        ▼                            downloadManager 任务队列
Electron 主进程 ── mirror / speedTest ──► 渲染层（Motrix 式 UI）
```

扩展 **不替你做全网代理**；它只做 **授权范围内** 的事：把「用户点的 GitHub 资产 URL」交给本机已运行的 GitQuickly，并避免浏览器盲目走慢直连。

桌面端未启动时，桥接会失败——弹窗里能看到连接状态，这也是「必须装客户端」的理性代价。

---

## 1.2.0-rc.1 值得试吗？

**适合现在试** 如果你：

- 经常在 **浏览器** 里逛 Release，不想复制链接到下载器。
- 需要 **下载全部附件**，且希望每个文件 **先测速** 再排队。
- 已经接受 **开发者模式加载 `extension/`**（RC 未上 Chrome 商店）。

**可以等等** 如果你：

- 只用应用内「GitHub 加速 → Release」扫仓库，已经够用。
- 绝不让桌面端驻留内存，只愿用纯 Web 方案。

RC 反馈会直接影响正式 1.2.0：稳定性、批量测速是否并行、图标与商店上架节奏等，都在 Issues / Discussions 里收。

---

## 同类选择时怎么比？

没有「唯一正确」工具，只能按槽位选：

| 需求 | 更贴的选择 |
|------|------------|
| 偶尔下一个小 zip，直连够快 | 浏览器足够 |
| 固定相信某一个反代域名 | 轻量 URL 替换插件 / _hosts |
| 要经常挑线、批量 Release、要任务列表 | **GitQuickly 这类桌面端** |
| 全能 BT + HTTP + 订阅 | Motrix 本体等通用下载器 |

GitQuickly 的差异化是 **GitHub 镜像池 + 并发测速 + Release 工作流（含插件桥）** 捆在一起，而不是单点功能最强。

---

## 如何开始（作者给读者的最短路径）

1. **Windows**：[Releases](https://github.com/sanhaikeji/GitQuickly/releases/latest) 下载 Setup 或 Portable，安装并运行。
2. **扩展**：仓库 `extension/` → Edge/Chrome 开发者模式加载。
3. **设置**：看一眼「浏览器插件」说明卡片；按需调测速并发与超时。
4. **试一次**：打开任意 Release → 点一个附件 → 确认任务进列表且镜像名合理。

Star、Issue、发测评文章都欢迎；澄清「并非 Motrix 官方」也会帮到后来可能被名字/UI 误导的人。

---

## 链接汇总

- 仓库：<https://github.com/sanhaikeji/GitQuickly>
- 最新 Release：<https://github.com/sanhaikeji/GitQuickly/releases/latest>
- 插件说明：<https://github.com/sanhaikeji/GitQuickly/tree/main/extension>
- 1.2.0 设计：<https://github.com/sanhaikeji/GitQuickly/blob/main/docs/design/1.2.0-feature-design.md>

---

*标签建议：Motrix，Electron，开源，GitHub，下载工具*