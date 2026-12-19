import { app, shell } from 'electron'
import { spawn } from 'node:child_process'
import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { existsSync } from 'node:fs'
import type { ExtensionBindResult, ExtensionInstallInfo } from '../../shared/types'
import { formatPathForDisplay } from '../path-format'

const require = createRequire(import.meta.url)

function findChromeExe(): string | null {
  const candidates = [
    path.join(process.env.PROGRAMFILES ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ]
  return candidates.find((p) => p && existsSync(p)) ?? null
}

function findEdgeExe(): string | null {
  const candidates = [
    path.join(process.env.PROGRAMFILES ?? '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] ?? '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ]
  return candidates.find((p) => p && existsSync(p)) ?? null
}

/** 开发：仓库根 extension/；安装包：resources/extension */
export function getBundledExtensionDir(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'extension')
  }
  const candidates = [
    path.resolve(app.getAppPath(), '..', 'extension'),
    path.resolve(app.getAppPath(), '..', '..', 'extension'),
  ]
  for (const dir of candidates) {
    if (existsSync(path.join(dir, 'manifest.json'))) return dir
  }
  return candidates[0]
}

async function signingKeyPath(): Promise<string> {
  const userKey = path.join(app.getPath('userData'), 'extension', 'signing.pem')
  if (existsSync(userKey)) return userKey

  const bundledKey = path.join(process.resourcesPath, 'extension', 'signing.pem')
  const devKey = path.join(getBundledExtensionDir(), 'build', 'signing.pem')

  await mkdir(path.dirname(userKey), { recursive: true })
  if (existsSync(bundledKey)) {
    await copyFile(bundledKey, userKey)
    return userKey
  }
  if (existsSync(devKey)) {
    await copyFile(devKey, userKey)
    return userKey
  }
  return userKey
}

async function packWithChromeCli(extDir: string, outCrx: string): Promise<boolean> {
  const chrome = findChromeExe()
  if (!chrome) return false

  const stageRoot = path.join(app.getPath('temp'), 'gitquickly-ext-pack')
  await rm(stageRoot, { recursive: true, force: true })
  const stageDir = path.join(stageRoot, 'extension')
  await mkdir(stageDir, { recursive: true })

  const entries = await readdir(extDir, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.name === 'build') continue
    const src = path.join(extDir, entry.name)
    const dest = path.join(stageDir, entry.name)
    if (entry.isDirectory()) {
      await copyDir(src, dest)
    } else {
      await copyFile(src, dest)
    }
  }

  await new Promise<void>((resolve, reject) => {
    const proc = spawn(chrome, [`--pack-extension=${stageDir}`], {
      windowsHide: true,
      stdio: 'ignore',
    })
    proc.on('error', () => resolve())
    proc.on('exit', () => resolve())
  })

  const produced = path.join(stageRoot, 'extension.crx')
  if (!existsSync(produced)) return false
  await mkdir(path.dirname(outCrx), { recursive: true })
  await copyFile(produced, outCrx)
  const producedPem = path.join(stageRoot, 'extension.pem')
  const keyPath = await signingKeyPath()
  if (existsSync(producedPem) && !existsSync(keyPath)) {
    await copyFile(producedPem, keyPath)
  }
  return true
}

async function copyDir(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true })
  const entries = await readdir(src, { withFileTypes: true })
  for (const entry of entries) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) await copyDir(s, d)
    else await copyFile(s, d)
  }
}

async function packWithCrx3(extDir: string, outCrx: string): Promise<void> {
  const manifest = path.join(extDir, 'manifest.json')
  if (!existsSync(manifest)) throw new Error('extension manifest missing')

  const keyPath = await signingKeyPath()
  await mkdir(path.dirname(keyPath), { recursive: true })

  const crx3 = require('crx3') as (
    files: string[],
    opts: { crxPath: string; keyPath: string },
  ) => Promise<void>

  await mkdir(path.dirname(outCrx), { recursive: true })
  await crx3([manifest], { crxPath: outCrx, keyPath })
}

function openExtensionsPage(): ExtensionBindResult['extensionsPage'] {
  const chrome = findChromeExe()
  const edge = findEdgeExe()
  const launch = (exe: string, url: string) => {
    spawn(exe, [url], { detached: true, stdio: 'ignore' }).unref()
  }
  if (chrome) {
    launch(chrome, 'chrome://extensions')
    return 'chrome'
  }
  if (edge) {
    launch(edge, 'edge://extensions')
    return 'edge'
  }
  return 'none'
}

export async function bindBrowserExtension(): Promise<ExtensionBindResult> {
  const folderPath = getBundledExtensionDir()
  if (!existsSync(path.join(folderPath, 'manifest.json'))) {
    return {
      ok: false,
      folderPath: formatPathForDisplay(folderPath),
      error: 'EXTENSION_NOT_FOUND',
    }
  }

  const version = app.getVersion()
  const outDir = path.join(app.getPath('userData'), 'extension')
  const crxPath = path.join(outDir, `GitQuickly-${version}.crx`)

  try {
    const chromeOk = await packWithChromeCli(folderPath, crxPath)
    if (!chromeOk) {
      await packWithCrx3(folderPath, crxPath)
    }
    if (!existsSync(crxPath)) {
      return { ok: false, folderPath: formatPathForDisplay(folderPath), error: 'CRX_PACK_FAILED' }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, folderPath: formatPathForDisplay(folderPath), error: msg }
  }

  shell.showItemInFolder(crxPath)
  const extensionsPage = openExtensionsPage()

  return {
    ok: true,
    folderPath: formatPathForDisplay(folderPath),
    crxPath: formatPathForDisplay(crxPath),
    extensionsPage,
  }
}

export async function getExtensionInstallInfo(): Promise<ExtensionInstallInfo> {
  const folderPath = getBundledExtensionDir()
  const crxPath = path.join(app.getPath('userData'), 'extension', `GitQuickly-${app.getVersion()}.crx`)
  const hasSource = existsSync(path.join(folderPath, 'manifest.json'))
  return {
    folderPath: formatPathForDisplay(folderPath),
    crxPath: formatPathForDisplay(crxPath),
    hasSource,
  }
}