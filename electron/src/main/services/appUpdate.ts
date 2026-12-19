import { app, type BrowserWindow } from 'electron'
import type { UpdateInfo } from 'electron-updater'
import { loadElectronUpdater } from '../load-cjs'

const { autoUpdater } = loadElectronUpdater()
import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fetch } from 'undici'
import type { AppUpdateSnapshot } from '../../shared/types'
import { listGithubReleases, parseGithubRepoInput } from './githubReleases'

const REPO_SLUG = 'sanhaikeji/GitQuickly'
const USER_AGENT = 'GitQuickly-Electron'

let mainWindow: (() => BrowserWindow | null) | null = null
let snapshot: AppUpdateSnapshot = { phase: 'idle', currentVersion: app.getVersion(), canInstall: false, portable: false }
let pendingInfo: UpdateInfo | null = null
let fallbackInstallerPath: string | null = null
let downloadAbort: AbortController | null = null

function isPortableBuild(): boolean {
  return process.platform === 'win32' && Boolean(process.env.PORTABLE_EXECUTABLE_FILE)
}

export function isAppUpdateSupported(): boolean {
  if (!app.isPackaged) return false
  if (isPortableBuild()) return false
  if (process.platform === 'linux' && process.env.APPIMAGE) {
    return true
  }
  return process.platform === 'win32' || process.platform === 'darwin'
}

function publishSnapshot(): void {
  const wc = mainWindow?.()
  if (wc && !wc.isDestroyed()) wc.send('update:state', snapshot)
}

function setSnapshot(patch: Partial<AppUpdateSnapshot>): void {
  snapshot = { ...snapshot, ...patch }
  publishSnapshot()
}

function parseSemver(raw: string): { major: number; minor: number; patch: number; pre: string } {
  const s = String(raw || '')
    .trim()
    .replace(/^[vV]/, '')
  const dash = s.indexOf('-')
  const base = dash >= 0 ? s.slice(0, dash) : s
  const pre = dash >= 0 ? s.slice(dash + 1).toLowerCase() : ''
  const parts = base.split('.')
  return {
    major: Number(parts[0]) || 0,
    minor: Number(parts[1]) || 0,
    patch: Number(String(parts[2] || '0').replace(/\D.*/, '')) || 0,
    pre,
  }
}

function cmpPrerelease(a: string, b: string): number {
  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1
  return a.localeCompare(b)
}

export function versionGreater(latest: string, current: string): boolean {
  const a = parseSemver(latest)
  const b = parseSemver(current)
  if (a.major !== b.major) return a.major > b.major
  if (a.minor !== b.minor) return a.minor > b.minor
  if (a.patch !== b.patch) return a.patch > b.patch
  return cmpPrerelease(a.pre, b.pre) > 0
}

function pickWindowsSetupAsset(assets: { name: string; downloadUrl: string }[]): { name: string; downloadUrl: string } | null {
  const setup = assets.find((a) => {
    const n = a.name.toLowerCase()
    return n.includes('setup') && n.endsWith('.exe')
  })
  if (setup) return setup
  const exe = assets.find((a) => a.name.toLowerCase().endsWith('.exe'))
  return exe ?? null
}

async function checkViaGithubApi(): Promise<{ version: string; notes: string; url: string; downloadUrl: string } | null> {
  const { owner, repo } = parseGithubRepoInput(REPO_SLUG)
  const catalog = await listGithubReleases(`${owner}/${repo}`, 20)
  const current = app.getVersion()
  for (const rel of catalog.releases) {
    if (!versionGreater(rel.version, current)) continue
    const asset = pickWindowsSetupAsset(rel.assets)
    if (!asset && process.platform === 'win32') continue
    const downloadUrl =
      process.platform === 'win32'
        ? asset?.downloadUrl
        : rel.assets.find((a) => a.name.toLowerCase().endsWith('.appimage'))?.downloadUrl ??
          rel.assets.find((a) => a.name.toLowerCase().endsWith('.deb'))?.downloadUrl
    if (!downloadUrl) continue
    return {
      version: rel.version,
      notes: rel.bodyPreview,
      url: rel.releaseUrl,
      downloadUrl,
    }
  }
  return null
}

async function downloadUrlToFile(
  url: string,
  dest: string,
  onProgress: (percent: number, transferred: number, total: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal })
  if (!res.ok) throw new Error(`下载失败 (HTTP ${res.status})`)
  const total = Number(res.headers.get('content-length') || 0)
  let transferred = 0
  await mkdir(dirname(dest), { recursive: true })
  const file = createWriteStream(dest)
  const body = res.body
  if (!body) throw new Error('下载响应为空')
  for await (const chunk of body) {
    const buf = Buffer.from(chunk)
    transferred += buf.length
    file.write(buf)
    const percent = total > 0 ? Math.min(100, (transferred / total) * 100) : 0
    onProgress(percent, transferred, total)
  }
  await new Promise<void>((resolve, reject) => {
    file.end(() => resolve())
    file.on('error', reject)
  })
}

function wireAutoUpdater(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false
  autoUpdater.disableWebInstaller = true

  autoUpdater.on('checking-for-update', () => {
    setSnapshot({ phase: 'checking', error: undefined })
  })
  autoUpdater.on('update-not-available', () => {
    setSnapshot({ phase: 'not-available', latestVersion: undefined, releaseNotes: undefined, canInstall: false })
  })
  autoUpdater.on('update-available', (info) => {
    pendingInfo = info
    setSnapshot({
      phase: 'available',
      latestVersion: info.version,
      releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined,
      releaseUrl: `https://github.com/${REPO_SLUG}/releases`,
      canInstall: false,
      error: undefined,
    })
  })
  autoUpdater.on('download-progress', (progress) => {
    setSnapshot({
      phase: 'downloading',
      progress: {
        percent: progress.percent,
        transferred: progress.transferred,
        total: progress.total,
      },
    })
  })
  autoUpdater.on('update-downloaded', (info) => {
    pendingInfo = info
    setSnapshot({ phase: 'downloaded', canInstall: true, latestVersion: info.version })
  })
  autoUpdater.on('error', (error) => {
    const message = error instanceof Error ? error.message : String(error)
    if (snapshot.phase === 'checking' || snapshot.phase === 'idle') return
    setSnapshot({ phase: 'error', error: message })
  })
}

export function initAppUpdater(getWindow: () => BrowserWindow | null): void {
  mainWindow = getWindow
  snapshot = {
    phase: isAppUpdateSupported() ? 'idle' : 'unsupported',
    currentVersion: app.getVersion(),
    portable: isPortableBuild(),
    canInstall: false,
    unsupportedReason: !app.isPackaged
      ? 'dev'
      : isPortableBuild()
        ? 'portable'
        : !isAppUpdateSupported()
          ? 'platform'
          : undefined,
  }

  if (!isAppUpdateSupported()) return
  wireAutoUpdater()
}

export function getAppUpdateSnapshot(): AppUpdateSnapshot {
  return { ...snapshot, progress: snapshot.progress ? { ...snapshot.progress } : undefined }
}

export async function checkForAppUpdate(): Promise<AppUpdateSnapshot> {
  if (!app.isPackaged) {
    setSnapshot({ phase: 'error', error: '开发模式下请使用已安装的发行版检查更新' })
    return getAppUpdateSnapshot()
  }
  if (isPortableBuild()) {
    setSnapshot({ phase: 'unsupported', portable: true, unsupportedReason: 'portable' })
    return getAppUpdateSnapshot()
  }

  pendingInfo = null
  fallbackInstallerPath = null
  setSnapshot({ phase: 'checking', error: undefined })

  try {
    const result = await autoUpdater.checkForUpdates()
    const info = result?.updateInfo
    if (info && versionGreater(info.version, app.getVersion())) {
      pendingInfo = info
      const notes =
        typeof info.releaseNotes === 'string'
          ? info.releaseNotes
          : Array.isArray(info.releaseNotes)
            ? info.releaseNotes.map((n) => n.note).filter(Boolean).join('\n\n')
            : undefined
      setSnapshot({
        phase: 'available',
        latestVersion: info.version,
        releaseNotes: notes,
        releaseUrl: `https://github.com/${REPO_SLUG}/releases`,
        canInstall: false,
        error: undefined,
      })
      return getAppUpdateSnapshot()
    }
  } catch {
    /* fall through to GitHub API */
  }

  try {
    const hit = await checkViaGithubApi()
    if (!hit) {
      setSnapshot({ phase: 'not-available', canInstall: false })
      return getAppUpdateSnapshot()
    }
    pendingInfo = null
    fallbackInstallerPath = null
    setSnapshot({
      phase: 'available',
      latestVersion: hit.version,
      releaseNotes: hit.notes,
      releaseUrl: hit.url,
      downloadUrl: hit.downloadUrl,
      canInstall: false,
    })
  } catch (error) {
    setSnapshot({
      phase: 'error',
      error: error instanceof Error ? error.message : '检查更新失败',
    })
  }
  return getAppUpdateSnapshot()
}

export async function downloadAppUpdate(): Promise<AppUpdateSnapshot> {
  if (!isAppUpdateSupported()) return getAppUpdateSnapshot()
  if (snapshot.phase !== 'available' && snapshot.phase !== 'error') return getAppUpdateSnapshot()

  if (pendingInfo && autoUpdater) {
    setSnapshot({ phase: 'downloading', progress: { percent: 0, transferred: 0, total: 0 } })
    try {
      await autoUpdater.downloadUpdate()
      return getAppUpdateSnapshot()
    } catch {
      /* fallback below */
    }
  }

  const url = snapshot.downloadUrl
  if (!url) {
    setSnapshot({ phase: 'error', error: '没有可下载的安装包' })
    return getAppUpdateSnapshot()
  }

  downloadAbort?.abort()
  downloadAbort = new AbortController()
  const dest = join(
    app.getPath('temp'),
    `GitQuickly-Setup-${snapshot.latestVersion ?? 'update'}-${process.arch}.exe`,
  )
  try {
    try {
      await unlink(dest)
    } catch {
      /* ignore */
    }
    setSnapshot({ phase: 'downloading', progress: { percent: 0, transferred: 0, total: 0 } })
    await downloadUrlToFile(
      url,
      dest,
      (percent, transferred, total) => {
        setSnapshot({ progress: { percent, transferred, total } })
      },
      downloadAbort.signal,
    )
    fallbackInstallerPath = dest
    setSnapshot({ phase: 'downloaded', canInstall: true })
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      setSnapshot({ phase: 'available', canInstall: false })
    } else {
      setSnapshot({
        phase: 'error',
        error: error instanceof Error ? error.message : '下载失败',
      })
    }
  } finally {
    downloadAbort = null
  }
  return getAppUpdateSnapshot()
}

export function installAppUpdate(): void {
  if (!snapshot.canInstall) return

  if (pendingInfo && !fallbackInstallerPath) {
    autoUpdater.quitAndInstall(false, true)
    return
  }

  if (fallbackInstallerPath && process.platform === 'win32') {
    spawn(fallbackInstallerPath, ['/S'], { detached: true, stdio: 'ignore' }).unref()
    app.quit()
    return
  }

  if (snapshot.releaseUrl) {
    void import('electron').then(({ shell }) => shell.openExternal(snapshot.releaseUrl!))
  }
}

export function cancelAppUpdateDownload(): void {
  downloadAbort?.abort()
}