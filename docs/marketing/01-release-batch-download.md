# GitHub Release 有十几个附件？别一个个换代理了——用测速队列一次搞定

> **摘要**：发版日最烦的不是写 Changelog，而是 Release 里 `.exe`、`.dmg`、`.zip` 排成一排，浏览器要么慢到怀疑人生，要么你手动复制链接去各种加速前缀后面试。GitQuickly 把「选镜像」和「下载」收到一个桌面端里；配合 1.2.0-rc 浏览器插件，在 Release 页点单个资源或「下载全部」，会先测速再进下载队列。

---

## 你是不是也这样下过 Release？

典型场景：

1. 打开某个开源项目的 **Releases**，想下 Windows 安装包，顺手把 `checksums.txt`、便携版也带上。
2. 直连 GitHub `release-assets` 域名，进度条像在建楼——几十 KB/s 磨半天。
3. 只好去搜「ghproxy / mirror」，**一个个前缀试**，或者开七八个标签页「哪个先动起来用哪个」。
4. 更绝望的是点 **「下载全部」**：浏览器同时开 N 个下载，全走同一条慢线路，还没法统一暂停/重试。

问题不在于「有没有加速站」，而在于 **你不知道当前网络下哪条线最快**，以及 **批量任务没法统一管理**。

---

## GitQuickly 怎么处理这件事？

[GitQuickly](https://github.com/sanhaikeji/GitQuickly) 是面向 GitHub 大文件 / Release 资产的 **桌面下载工具**（Windows 安装包在 [Releases](https://github.com/sanhaikeji/GitQuickly/releases)）：

1. **维护一份镜像/中转前缀池**（内置列表 + 自定义 + 可选拉取社区 Pages 目录）。
2. 对目标 URL **并发测速**（默认最多 128 路 HEAD，失败会回退轻量 GET），选出当前最快的 resolved URL。
3. 用 **多线程 HTTP** 拉文件，任务在列表里可暂停、继续、看用的是哪条镜像。

这和「浏览器插件只帮你改 URL」或「单站代理」的差别是：**测速和下载都在本机完成**，批量任务行为一致。

---

## 1.2.0-rc：在 Release 页不用离开浏览器

桌面端跑起来后，装上仓库里的 **Chrome / Edge 扩展**（`extension/`，开发者模式加载已解压目录）：

- 在 **Release 页点击 Assets 里某一个附件**：拦截浏览器默认下载，请求发到本机桥接 `127.0.0.1:39231`，桌面端 **先测速再入队**。
- 点击 **「下载全部 (N)」**：对每个附件 **逐项** 走同一套测速逻辑，再排队下载（不是让浏览器盲开 N 条慢连接）。

你照常逛 GitHub，重活交给桌面端——界面是熟悉的 Motrix 式侧栏列表，但下载和测速是 GitQuickly 自己的实现（[下文会澄清和 Motrix 的关系](#和-motrix-什么关系)）。

### 建议自测步骤（也方便你写文章配图）

1. 安装 [最新 Release](https://github.com/sanhaikeji/GitQuickly/releases/latest) 并启动应用。
2. `chrome://extensions` → 开发者模式 → 加载 `extension/`。
3. 随便打开一个附件较多的 Release，点一个 `.zip`，再看桌面端是否弹出进度/toast、任务列表是否新增条目。
4. 再试「下载全部」，观察是否 **逐个测速** 而非浏览器直连风暴。

（发文时建议贴一段 15～30 秒录屏或 GIF，转化率会高很多。）

---

## 不用插件时：应用内「GitHub 加速 → Release」

从 1.1.6 起，应用里可以 **输入仓库地址扫描 Release 列表**，像逛「版本目录」一样勾选附件再下载——适合你已经把链接复制到剪贴板、或想从应用内批量挑文件的场景。插件则是 **你在网页上顺手一点** 的捷径；两条路径最终都走同一套镜像池和测速。

---

## 适合谁？

- 经常下 **Electron / 游戏 / 工具链** 等大安装包的发版资产。
- 网络环境下 GitHub 时快时慢，**不想每次手试代理前缀**。
- 希望 **批量下载可管理**（暂停、看清用的哪条镜像），而不是浏览器下载栏一团乱麻。

不适合谁？如果你只在 GitHub 下偶尔一个小源码 zip、且直连永远满速，任何加速工具都是奢侈；但若你已经在用各类 gh-proxy，GitQuickly 更像是把「试前缀」自动化了。

---

## 和 Motrix 什么关系？

GitQuickly **不是 Motrix 官方产品或插件**，也不完整复刻 aria2 引擎。它借用了 Motrix 开源 UI 的布局与组件观感（MIT），**下载、测速、镜像池是 GitQuickly 自己写的**。详见仓库 [README](https://github.com/sanhaikeji/GitQuickly#readme) 与 [NOTICE](https://github.com/sanhaikeji/GitQuickly/blob/main/NOTICE.md)。

---

## 下载与反馈

- **Windows**：<https://github.com/sanhaikeji/GitQuickly/releases/latest>（Setup / Portable）
- **插件**：克隆仓库后加载 `extension/`（RC 阶段；商店上架计划中）
- **问题反馈**：GitHub Issues：<https://github.com/sanhaikeji/GitQuickly/issues>

如果你觉得「Release 批量 + 自动测速」这类场景说到心坎上了，欢迎 Star 或留言你最常见的 Release 下载痛点——后续版本会围绕真实反馈迭代。

---

*标签建议：GitHub，开源，下载工具，Release，开发者工具*