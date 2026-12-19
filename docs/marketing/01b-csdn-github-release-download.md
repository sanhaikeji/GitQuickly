# 【开源工具】GitHub Release 下载太慢？桌面端自动测速 + 浏览器插件一键入队

**【摘要】** 平时下源码 zip 还行，一发版就头大：Release 里安装包、校验文件、多架构包排成一串，直连 `release-assets` 经常只有几十 KB/s。手动套 ghproxy 前缀既费时间又不好批量管理。本文介绍开源桌面工具 **GitQuickly**：内置镜像池并发测速（默认最多 128 路），多线程下载；配合 **1.2.0-rc** 浏览器插件，在 Release 页点附件或「下载全部」会先测速再进桌面队列。文末附 Windows 安装与插件加载步骤。

**关键词：** GitHub 下载加速、Release 批量下载、镜像测速、Electron、Chrome 扩展

---

## 前言

在 CSDN 混久了，大家都会遇到同一类事：跟着教程去 GitHub 拉项目，**Releases** 里一个 `Setup.exe` 要小半小时；想连 `latest.yml`、便携版、checksum 一起下，要么开一堆浏览器标签，要么复制链接去各种加速站「试运气」。

核心矛盾其实只有两个：

1. **哪条中转线在当前网络下最快** —— 没有固定答案，只能测。
2. **批量任务能不能像下载器一样管** —— 暂停、重试、看清用的哪条镜像。

下面按「痛点 → 思路 → 实操 → 适合人群」写，和纯 URL 替换类方案做个区分，方便你判断是否值得装。

---

## 一、典型踩坑场景（看看有没有中招）

**场景 A：单文件就卡住**

打开某开源工具的 Release，点 Windows 安装包，浏览器走 `github.com` / `release-assets` 直连，进度条长期个位数 KB/s。

**场景 B：手动换加速前缀**

搜索 ghproxy、mirror 等，把链接前面换一圈，哪个先动就用哪个。问题是：**每个文件都要重来一遍**，发版日尤其折磨。

**场景 C：「下载全部」更乱**

GitHub Release 的 **Download all assets** 会让浏览器同时起 N 个任务，往往全挤在同一条慢线路上，下载栏里还不能统一策略。

如果你主要在下 **Electron 应用、游戏客户端、压缩包 toolchain**，而不是偶尔 `git clone` 一下，上面几条命中率很高。

---

## 二、GitQuickly 在解决什么？

项目地址：**[https://github.com/sanhaikeji/GitQuickly](https://github.com/sanhaikeji/GitQuickly)**（MIT，Windows 安装包见 [Releases](https://github.com/sanhaikeji/GitQuickly/releases)）

它把两件事收到一个 **Electron 桌面端**里：

| 能力 | 说明 |
|------|------|
| 镜像池 | 内置前缀列表 + 自定义 + 可选拉取 GitHub Pages 社区目录 |
| 并发测速 | 默认最多 **128 路** HEAD；失败时轻量 GET（Range）兜底 |
| 多线程下载 | 测速结束再创建任务，列表里可看 **用的哪条镜像** |

和「浏览器里只改域名」相比：**测速 + 下载都在本机**，批量行为一致，而不是每个标签页各自为战。

> **说明：** 界面风格参考开源项目 Motrix 的 MIT UI 组件，但 **GitQuickly 不是 Motrix 官方产品或插件**；下载与测速逻辑为自研，见仓库 [NOTICE](https://github.com/sanhaikeji/GitQuickly/blob/main/NOTICE.md)。

---

## 三、1.2.0-rc：Release 页配合浏览器插件（重点）

桌面端启动后，可加载仓库内 **Chrome / Edge 扩展**（目录 `extension/`，Manifest V3）：

**工作机制（简化）：**

1. 扩展与本机 `127.0.0.1:39231` 桥接通信（仅本机）。
2. 在 **Release 页**点击 Assets 中某个附件 → **拦截浏览器默认下载** → 桌面端 **先测速再入队**。
3. 点击 **「下载全部 (N)」** → 对 **每个附件逐项测速**，再排队下载（避免浏览器盲开 N 条慢连接）。

另外支持 `gitquickly://` 深度链接；桌面端 **设置 → 浏览器插件** 有安装说明。

### 3.1 Windows 客户端安装

1. 打开 [最新 Release](https://github.com/sanhaikeji/GitQuickly/releases/latest)。
2. 下载 **GitQuickly-Setup** 或 **Portable**（x64）。
3. 安装/解压后 **先启动应用**（桥接和插件都依赖桌面端在运行）。

当前候选版本示例：**v1.2.0-rc.1**（含插件与 Release 批量测速；正式 1.2.0 将按反馈打磨）。

### 3.2 加载浏览器扩展（开发者模式）

1. 克隆或下载仓库，找到根目录 **`extension/`**。
2. Edge 打开 `edge://extensions`，Chrome 打开 `chrome://extensions`。
3. 打开 **开发人员模式** → **加载解压缩的扩展** → 选择 `extension` 文件夹。
4. 打开任意 GitHub **Releases** 页面，点一个附件，确认桌面端任务列表有新条目、并有测速/toast 反馈。

**配图建议（发 CSDN 时强烈建议带上）：**

- 图1：Release 页 Assets 列表  
- 图2：点击附件后桌面端任务列表  
- 图3（可选）：GitHub 加速页里的 Release 扫描（见下一节）

---

## 四、不用插件：应用内扫 Release 目录

自 **1.1.6** 起，客户端 **GitHub 加速 → Release** Tab 可 **输入仓库地址**，拉取版本列表，勾选附件再下载。适合：

- 链接已从别处复制好，不想开浏览器；
- 想在一个界面里对比多个版本再挑文件。

插件是「逛网页时顺手一点」；应用内目录是「下载器式选版本」。**底层都是同一套镜像池与测速**。

---

## 五、和其它方案怎么选？

| 方式 | 优点 | 局限 |
|------|------|------|
| 直连 / 单站代理 | 零安装 | 线路固定，批量差 |
| 仅改 URL 的插件 | 轻量 | 一般不测速、难管批量队列 |
| **GitQuickly** | 并发测速 + 任务管理 + Release 工作流 | 需装桌面端；插件 RC 阶段需解压加载 |

若你 **偶尔** 下个小 zip 且直连满速，专用工具意义不大；若已经在用各种 gh-proxy **且经常下 Release 大包**，GitQuickly 更像是把「试前缀」自动化并加上队列。

---

## 六、版本与更新

- **1.1.7**：设置内检查更新（`electron-updater` + `latest.yml`）。
- **1.2.0-rc.1**：浏览器插件 + Release 页拦截 / 批量测速入队。

问题与建议走 GitHub Issues：**[https://github.com/sanhaikeji/GitQuickly/issues](https://github.com/sanhaikeji/GitQuickly/issues)**

---

## 总结

GitHub Release 下载慢的症结，往往不是「找不到加速站」，而是 **不知道当前哪条线最快**，以及 **批量时没法统一管理**。GitQuickly 用桌面端并发测速 + 多线程下载，并用浏览器插件把 Release 页的「点附件 / 下载全部」接到这条链路上。

**一键跳转：**

- 项目：<https://github.com/sanhaikeji/GitQuickly>  
- 下载：<https://github.com/sanhaikeji/GitQuickly/releases/latest>  
- 介绍文稿索引：<https://github.com/sanhaikeji/GitQuickly/tree/main/docs/marketing>

觉得有用欢迎 **Star**；也欢迎在评论区说说你平时怎么下 Release（手工代理 / IDM / 其它工具），方便互相取经。

---

**【发布到 CSDN 时参考】**

| 项 | 建议 |
|----|------|
| 文章类型 | 原创 |
| 分类 | 开源 / 工具 / 效率 |
| 标签 | `GitHub` `开源` `下载工具` `Electron` `Chrome插件` `程序员` |
| 封面 | 仓库 Logo + 文案「Release 测速下载」 |
| 转载 | 文末注明出处与 GitHub 链接即可 |