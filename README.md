# GitQuickly

**免费的 GitHub 下载加速工具：先给镜像测速，再分段把文件拉下来。**

[![下载 Windows 版](https://img.shields.io/badge/下载-v1.2.0--rc.4-2563eb?style=for-the-badge)](https://github.com/sanhaikeji/GitQuickly/releases/tag/v1.2.0-rc.4)

请从 **[v1.2.0-rc.4 发布页](https://github.com/sanhaikeji/GitQuickly/releases/tag/v1.2.0-rc.4)** 下载，不要用 GitHub 的 “Latest”。  
`/releases/latest` 目前仍指向 **v1.1.7**，那一版没有浏览器插件。带插件、Release 页拦截下载的是 **1.2.0-rc.4**（预发布）。

| 文件 | 说明 |
|------|------|
| [GitQuickly-Setup-1.2.0-rc.4-x64.exe](https://github.com/sanhaikeji/GitQuickly/releases/download/v1.2.0-rc.4/GitQuickly-Setup-1.2.0-rc.4-x64.exe) | Windows 安装版 |
| [GitQuickly-Portable-1.2.0-rc.4-x64.exe](https://github.com/sanhaikeji/GitQuickly/releases/download/v1.2.0-rc.4/GitQuickly-Portable-1.2.0-rc.4-x64.exe) | Windows 便携版 |

全部版本见 [Releases](https://github.com/sanhaikeji/GitQuickly/releases)。当前安装包是 Windows x64。

![GitQuickly 界面](screenshot.png)

## 怎么用

1. 安装并打开 GitQuickly。
2. 粘贴 GitHub 下载链接（Release 附件、源码包等），先测速，再选镜像开始下载。
3. 需要的话打开 **设置 → 浏览器插件**，按说明把配套扩展装到 Chrome / Edge。之后在 GitHub Release 页点击附件，可以交给桌面端测速并下载。

测速用来比较各个镜像；下载使用多连接分段。

## 使用前请知道

GitQuickly **通过第三方镜像/中转站**访问 GitHub 上的公开文件，用来改善部分网络环境下的下载速度。这些站点不是 GitHub 官方服务，可用性和速度会变化，也不保证一直能用。请只下载你信任的来源。

本软件免费使用。它与 Motrix 无隶属关系。

## 当前公开安装包有什么

v1.2.0-rc.4 安装包包含：

- GitHub 链接的镜像测速与加速下载
- 多连接分段下载
- Release 目录浏览
- 浏览器扩展：把 GitHub 链接发到桌面端（需自行在 Chrome/Edge 开发者模式下安装，尚未上架扩展商店）

仓库主分支里还有这些改进，**要等维护者发布新版本后才会进入安装包**：`HEAD` 失败仍继续下载、镜像忽略 Range 时避免坏文件、核对文件大小、在 GitHub 提供官方 SHA-256 时向 GitHub（不是镜像）校验、镜像失败后自动换下一个、按短时抽样速度给镜像排序，以及扩展图标。

## 许可与 Motrix 说明

GitQuickly 自身以 [MIT](LICENSE) 发布。

界面复用了开源项目 **[Motrix](https://motrix.app)** 的部分代码（Copyright 2018-present Dr_rOot，MIT）。必须保留 Motrix 的版权与许可声明，见 [NOTICE.md](NOTICE.md) 与 [`motrix/LICENSE`](motrix/LICENSE)。`motrix/` 中部分图标和素材 **不是 MIT**，见 [`motrix/THIRD_PARTY_NOTICES.md`](motrix/THIRD_PARTY_NOTICES.md)。

GitQuickly **不是** Motrix，也不是 Motrix 官方插件；下载、测速和中转目录由本项目自己实现。

## 开发者

构建、测试、目录结构和 WinUI 说明见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。  
对外介绍文稿见 [`docs/marketing/`](docs/marketing/README.md)。
