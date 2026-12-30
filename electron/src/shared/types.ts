export type DownloadStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'canceled'

export interface MirrorStation {
  name: string
  urlPrefix: string
  format: string
  enabled: boolean
  source?: 'builtin' | 'local' | 'community'
  id?: string
}

export interface SpeedTestResult {
  station: MirrorStation
  resolvedUrl: string
  latencyMs: number
  success: boolean
  error: string
  /** 短时抽样得到的下载速度（字节/秒）；未抽样时省略 */
  throughputBps?: number
}

export interface MirrorFallback {
  resolvedUrl: string
  name: string
}

export interface DownloadSegment {
  index: number
  start: number
  end: number
  downloaded: number
  status: string
  isCompleted: boolean
}

export interface DownloadTask {
  id: string
  originalUrl: string
  resolvedUrl: string
  fileName: string
  saveFolder: string
  savePath: string
  totalBytes: number
  downloadedBytes: number
  progress: number
  status: DownloadStatus
  statusMessage: string
  createdAt: string
  completedAt?: string
  threadCount: number
  supportsRange: boolean
  segments: DownloadSegment[]
  /** 瞬时下载速度（字节/秒），用于 Motrix 列表「下行」列 */
  downloadSpeedBps?: number
  /** 所选 GitHub 镜像站名称（测速结果） */
  mirrorName?: string
  /** 当前镜像失败后可自动切换的候选（按测速排序） */
  fallbackMirrors?: MirrorFallback[]
  /** 本任务已经尝试过的镜像 URL */
  triedMirrorUrls?: string[]
  /** GitHub Release 附件的官方 SHA-256（小写 hex），仅来自 GitHub API */
  expectedSha256?: string
}

export type ReleaseChannel = 'stable' | 'rc' | 'beta' | 'alpha'

export interface GithubReleaseAsset {
  id: number
  name: string
  size: number
  contentType: string
  downloadUrl: string
}

export interface GithubReleaseItem {
  id: number
  tagName: string
  version: string
  name: string
  publishedAt: string | null
  isPrerelease: boolean
  channel: ReleaseChannel
  releaseUrl: string
  bodyPreview: string
  assets: GithubReleaseAsset[]
}

export interface GithubReleaseCatalog {
  owner: string
  repo: string
  fullName: string
  releases: GithubReleaseItem[]
}

export type AppUpdatePhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'
  | 'unsupported'

export interface AppUpdateProgress {
  percent: number
  transferred: number
  total: number
}

export interface AppUpdateSnapshot {
  phase: AppUpdatePhase
  currentVersion: string
  latestVersion?: string
  releaseNotes?: string
  releaseUrl?: string
  downloadUrl?: string
  progress?: AppUpdateProgress
  error?: string
  canInstall: boolean
  portable: boolean
  unsupportedReason?: 'dev' | 'portable' | 'platform'
}

export type ExtensionBindResult = {
  ok: boolean
  folderPath: string
  crxPath?: string
  extensionsPage?: 'chrome' | 'edge' | 'none'
  error?: string
}

export type ExtensionInstallInfo = {
  folderPath: string
  crxPath: string
  hasSource: boolean
}

export type AppPage = 'tasks' | 'add' | 'mirrors' | 'settings'

export interface AppSettings {
  defaultDownloadFolder: string
  defaultThreadCount: number
  sidebarColor: 'blue' | 'violet' | 'pink' | 'orange' | 'gold' | 'green' | 'cyan' | 'gray'
  uiShell: 'classic-winui' | 'electron-motrix'
  language: string
  theme: 'light' | 'dark' | 'system'
  /** GitHub Pages 中转目录，默认 https://sanhaikeji.github.io/GitQuickly */
  relayCatalogUrl: string
  /** 镜像测速最大并发（全部站点同时测，完成一条推送一条） */
  mirrorTestConcurrency: number
  /** 单站测速超时（毫秒） */
  mirrorTestTimeoutMs: number
  /** 规范化 urlPrefix，软禁用内置/社区镜像 */
  disabledPrefixes: string[]
  customRelays: MirrorStation[]
}