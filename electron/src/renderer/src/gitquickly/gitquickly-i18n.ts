import { i18n } from '@renderer/lib/i18n'

const zhCN = {
  gitquickly: {
    nav: { downloads: '下载', github: 'GitHub 加速', settings: '设置' },
    github: {
      title: 'GitHub 加速',
      hint: '输入 GitHub 链接，对所有加速站并发测速，结果随完成实时更新',
      needUrl: '请输入链接',
      testing: '测速中…',
      testingProgress: '并发测速中 {{done}}/{{total}}',
      test: '测速',
      best: '最佳 {{name}} · {{ms}} ms',
      allFailed: '全部失败',
      failed: '测速失败',
      useMirror: '用此镜像下载',
      addRelay: '添加中转',
      relayName: '名称',
      relayUrl: '中转前缀',
      relayHint: '例如 https://ghproxy.net/ 。先保存到本机，再打开 GitHub Issue 提交到公开 Pages 目录。',
      relayAdded: '已添加中转 {{name}}',
      relayNeed: '请填写名称和 https 中转链接',
      relayPool: '参与测速 {{enabled}} / 共 {{total}} 个镜像（社区 {{community}}）',
      badgeEnabled: '已启用 {{count}}',
      badgeTotal: '共 {{count}}',
      badgeCommunity: '社区 {{count}}',
      refreshCatalog: '刷新社区目录',
      refreshing: '刷新中…',
      refreshCatalogOk: '已刷新社区目录',
      refreshCatalogFailed: '刷新失败，仍使用上次缓存',
      tabSpeed: '测速',
      tabMirrors: '镜像',
      cancelTest: '取消测速',
      testCanceled: '测速已取消',
      copyBest: '复制最佳链接',
      copyBestOk: '已复制加速链接',
      copyBestFailed: '复制失败',
      showFailed: '展开失败 ({{count}})',
      hideFailed: '收起失败',
      exportResults: '复制测速摘要',
      exportOk: '已复制测速结果',
      mirrorSearch: '搜索名称或域名',
      mirrorHideDisabled: '隐藏已禁用',
      mirrorOnlyEnabled: '仅已启用',
      mirrorFilterAll: '全部来源',
      mirrorFilterBuiltin: '内置',
      mirrorFilterCommunity: '社区',
      mirrorFilterLocal: '自定义',
      mirrorEmpty: '没有匹配的镜像',
      mirrorSource: { builtin: '内置', community: '社区', local: '自定义' },
      mirrorFooterCount: '已启用 {{enabled}} / 共 {{total}}',
      shareRelay: '分享',
      removeRelay: '删除',
      enableGhProxyFamily: '启用 GH-Proxy 系',
    },
    downloads: {
      mirror: '加速镜像',
    },
    add: {
      urls: '链接',
      saveDir: '保存目录',
      fileName: '文件名',
      resolvedUrl: '加速后的链接',
      connections: '连接数',
      browse: '浏览',
      testing: '测速中…',
      test: '测速并选择镜像',
      needUrl: '请输入链接',
      testingMirrors: '正在测速各加速站…',
      testingProgress: '并发测速中 {{done}}/{{total}}',
      best: '最佳：{{name}} · {{ms}} ms',
      allFailed: '所有加速站均不可用',
      failed: '测速失败',
      needTest: '请先完成测速',
    },
    about: {
      iconAlt: 'GitQuickly 图标',
      version: '版本 {{version}}',
      tagline: '测出更快的 GitHub 镜像，再用分段下载把文件拉下来。',
      author: '作者',
      license: '许可证',
      attribution:
        '本应用包含开源项目 Motrix 的界面代码（Copyright 2018-present Dr_rOot，MIT License）。GitQuickly 使用其窗口、侧栏与列表组件，下载、测速与中转目录由本应用自行实现。GitQuickly 并非 Motrix 官方产品或插件。完整声明见仓库 NOTICE.md 与 motrix/LICENSE。',
    },
    menu: {
      app: 'GitQuickly',
      about: '关于 GitQuickly',
      download: '下载',
      newDownload: '新建下载…',
      allDownloads: '全部下载',
    },
    settings: {
      mirrorTestConcurrency: '镜像测速并发',
      mirrorTestConcurrencyHint: '同时对多少个中转站发起 HEAD 测速（1–128）。站数更少时会全部一起测。',
      mirrorTestTimeout: '测速超时（秒）',
      mirrorTestTimeoutHint: '单个镜像测速的最长等待时间（3–120 秒）。HEAD 不可用时会自动尝试 GET。',
    },
  },
  settings: {
    cards: {
      appearance: { title: '外观', desc: '主题、语言与侧栏颜色' },
      downloads: { title: '下载', desc: '默认保存目录、连接数与测速并发' },
      about: { title: '关于 GitQuickly', desc: '版本、作者，以及界面来源于 Motrix' },
    },
  },
}

const enUS = {
  gitquickly: {
    nav: { downloads: 'Downloads', github: 'GitHub accelerate', settings: 'Settings' },
    github: {
      title: 'GitHub accelerate',
      hint: 'Paste a GitHub URL; all relays are tested in parallel with live results',
      needUrl: 'Enter a URL',
      testing: 'Testing…',
      testingProgress: 'Parallel test {{done}}/{{total}}',
      test: 'Test',
      best: 'Best {{name}} · {{ms}} ms',
      allFailed: 'All mirrors failed',
      failed: 'Speed test failed',
      useMirror: 'Download with this mirror',
      addRelay: 'Add relay',
      relayName: 'Name',
      relayUrl: 'Relay prefix',
      relayHint:
        'Example: https://ghproxy.net/. Saved locally, then a GitHub Issue opens so it can land on the public Pages catalog.',
      relayAdded: 'Added relay {{name}}',
      relayNeed: 'Enter a name and an https relay URL',
      relayPool: '{{enabled}} enabled / {{total}} relays ({{community}} community)',
      badgeEnabled: '{{count}} enabled',
      badgeTotal: '{{count}} total',
      badgeCommunity: '{{count}} community',
      refreshCatalog: 'Refresh community catalog',
      refreshing: 'Refreshing…',
      refreshCatalogOk: 'Community catalog refreshed',
      refreshCatalogFailed: 'Refresh failed; using last cached catalog',
      tabSpeed: 'Speed test',
      tabMirrors: 'Mirrors',
      cancelTest: 'Cancel test',
      testCanceled: 'Speed test canceled',
      copyBest: 'Copy best URL',
      copyBestOk: 'Resolved URL copied',
      copyBestFailed: 'Copy failed',
      showFailed: 'Show failed ({{count}})',
      hideFailed: 'Hide failed',
      exportResults: 'Copy test summary',
      exportOk: 'Results copied',
      mirrorSearch: 'Search name or domain',
      mirrorHideDisabled: 'Hide disabled',
      mirrorOnlyEnabled: 'Enabled only',
      mirrorFilterAll: 'All sources',
      mirrorFilterBuiltin: 'Built-in',
      mirrorFilterCommunity: 'Community',
      mirrorFilterLocal: 'Custom',
      mirrorEmpty: 'No matching relays',
      mirrorSource: { builtin: 'Built-in', community: 'Community', local: 'Custom' },
      mirrorFooterCount: '{{enabled}} enabled / {{total}} total',
      shareRelay: 'Share',
      removeRelay: 'Remove',
      enableGhProxyFamily: 'Enable GH-Proxy family',
    },
    downloads: {
      mirror: 'Mirror',
    },
    add: {
      urls: 'URL',
      saveDir: 'Save folder',
      fileName: 'File name',
      resolvedUrl: 'Resolved URL',
      connections: 'Connections',
      browse: 'Browse',
      testing: 'Testing…',
      test: 'Test mirrors',
      needUrl: 'Enter a URL',
      testingMirrors: 'Testing mirrors…',
      testingProgress: 'Parallel test {{done}}/{{total}}',
      best: 'Best: {{name}} · {{ms}} ms',
      allFailed: 'No mirror is available',
      failed: 'Speed test failed',
      needTest: 'Run a speed test first',
    },
    settings: {
      mirrorTestConcurrency: 'Mirror test concurrency',
      mirrorTestConcurrencyHint:
        'How many relays to HEAD-test in parallel (1–128). Fewer relays means all are tested at once.',
      mirrorTestTimeout: 'Speed test timeout (s)',
      mirrorTestTimeoutHint: 'Per-relay timeout (3–120 s). Falls back to GET when HEAD is not supported.',
    },
    about: {
      iconAlt: 'GitQuickly icon',
      version: 'Version {{version}}',
      tagline: 'Find a faster GitHub mirror, then download the file in segments.',
      author: 'Author',
      license: 'License',
      attribution:
        'This app includes UI code from the open-source project Motrix (Copyright 2018-present Dr_rOot, MIT License): window chrome, sidebar, and list components. Downloads, speed tests, and the relay catalog are implemented by GitQuickly. GitQuickly is not an official Motrix product or plugin. See NOTICE.md and motrix/LICENSE.',
    },
    menu: {
      app: 'GitQuickly',
      about: 'About GitQuickly',
      download: 'Download',
      newDownload: 'New download…',
      allDownloads: 'All downloads',
    },
  },
  settings: {
    cards: {
      appearance: { title: 'Appearance', desc: 'Theme, language, and sidebar color' },
      downloads: { title: 'Downloads', desc: 'Default folder, connections, and mirror test concurrency' },
      about: { title: 'About GitQuickly', desc: 'Version, author, and the Motrix interface credit' },
    },
  },
}

function packFor(lng: string) {
  const code = lng.toLowerCase()
  if (code.startsWith('zh-tw') || code.startsWith('zh-hant')) return zhCN
  if (code.startsWith('zh')) return zhCN
  if (code.startsWith('en')) return enUS
  return zhCN
}

export function applyGitQuicklyI18n(lng = i18n.language || 'zh-CN'): void {
  const pack = packFor(lng)
  i18n.addResourceBundle(lng, 'translation', pack, true, true)
  if (lng !== 'zh-CN') i18n.addResourceBundle('zh-CN', 'translation', zhCN, true, true)
  if (lng !== 'en-US') i18n.addResourceBundle('en-US', 'translation', enUS, true, true)
}

applyGitQuicklyI18n()
i18n.on('languageChanged', (lng) => applyGitQuicklyI18n(lng))
i18n.on('loaded', () => applyGitQuicklyI18n())
