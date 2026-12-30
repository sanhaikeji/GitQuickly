# GitQuickly 浏览器扩展（1.2.0）

Chrome / Edge（Chromium）Manifest V3 配套插件，与桌面端 `127.0.0.1:39231` 桥接通信。

## 安装

### 推荐：桌面端「绑定」+ CRX（Chrome）

1. 启动 **GitQuickly**，打开 **设置 → 浏览器插件**。
2. 点击 **绑定并生成 CRX**：应用会打包 `.crx`、打开扩展管理页并定位到文件。
3. 在 `chrome://extensions` 开启 **开发者模式**，将 CRX **拖入** 页面完成安装。

### 备选：加载已解压目录

1. 启动桌面应用后打开 `chrome://extensions` 或 `edge://extensions`。
2. **开发者模式** → **加载已解压的扩展程序** → 选择本目录 `extension/`（安装包内置路径可通过设置页「打开扩展目录」查看）。

## 能力

- 右键 GitHub / 资源链接 → 下载或测速
- **Release 页**：点击 **Assets 列表中的附件** 会拦截浏览器下载，拉起 GitQuickly 并 **测速后入队**
- **下载全部 (N)**：对每个附件 **先测速再下载**（与桌面端镜像池一致）
- 其他资源页浮动 **测速本页** 按钮
- 弹窗显示桌面端连接状态

## 图标

扩展图标位于 `icons/`（16 / 32 / 48 / 128），由应用图标 `electron/src/renderer/public/gitquickly-logo.jpg` 导出，已写入 `manifest.json`。