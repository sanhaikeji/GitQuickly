import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AppSettings } from '../../shared/types'

const DIR = join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'GitQuickly')
const PATH = join(DIR, 'settings-electron.json')

const DEFAULTS: AppSettings = {
  defaultDownloadFolder: join(homedir(), 'Downloads'),
  defaultThreadCount: 4,
  sidebarColor: 'gray',
  uiShell: 'electron-motrix',
  language: 'zh-CN',
  theme: 'light',
  relayCatalogUrl: 'https://sanhaikeji.github.io/GitQuickly',
  mirrorTestConcurrency: 128,
  mirrorTestTimeoutMs: 12_000,
  disabledPrefixes: [],
  customRelays: [],
}

function ensureDir(): void {
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })
}

export function loadSettings(): AppSettings {
  ensureDir()
  try {
    if (existsSync(PATH)) {
      const parsed = JSON.parse(readFileSync(PATH, 'utf8')) as Partial<AppSettings>
      return { ...DEFAULTS, ...parsed }
    }
  } catch {
    /* use defaults */
  }
  return { ...DEFAULTS }
}

export function saveSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...loadSettings(), ...patch }
  ensureDir()
  writeFileSync(PATH, JSON.stringify(next, null, 2), 'utf8')
  return next
}

export function getDataDir(): string {
  ensureDir()
  return DIR
}