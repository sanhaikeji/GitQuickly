# Motrix 源码 = UI 参考

本目录**不是** GitQuickly 的运行时依赖。GitQuickly 在 `electron/` 里用 Motrix 的布局模式重做界面：

- `src/renderer/layouts/app-layout.tsx` — inset 壳层
- `src/renderer/components/desktop-kit/sidebar/app-sidebar.tsx` — 侧栏导航
- `src/renderer/styles/sidebar-color.css` — 侧栏色调
- `src/renderer/routes/downloads/` — 下载列表视觉

产品逻辑（镜像、测速、HTTP 分段下载）保持在 `electron/src/main/services/`。