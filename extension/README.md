# GitQuickly 浏览器扩展（1.2.0）

Chrome / Edge（Chromium）Manifest V3 配套插件，与桌面端 `127.0.0.1:39231` 桥接通信。

## 安装（开发者模式）

1. 启动 **GitQuickly 桌面应用**（Electron 安装版或 `npm run dev`）。
2. 打开 `chrome://extensions` 或 `edge://extensions`。
3. 开启 **开发者模式** → **加载已解压的扩展程序** → 选择本目录 `extension/`。
4. 在 GitHub 页面使用浮动按钮、右键链接菜单，或扩展弹窗。

## 能力

- 右键 GitHub / 资源链接 → 下载或测速
- **Release 页**：点击 **Assets 列表中的附件** 会拦截浏览器下载，拉起 GitQuickly 并 **测速后入队**
- **下载全部 (N)**：对每个附件 **先测速再下载**（与桌面端镜像池一致）
- 其他资源页浮动 **测速本页** 按钮
- 弹窗显示桌面端连接状态

## 图标

`icons/icon128.png` 可从 `electron/public/gitquickly-logo.jpg` 导出 128×128；未放置时商店加载可能提示缺图标，不影响本地调试。