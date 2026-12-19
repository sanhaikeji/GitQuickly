import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/** CJS 依赖在 ESM 主进程（externalizeDeps）下用 require 加载，避免启动时 Named export 报错 */
export function loadElectronUpdater(): typeof import('electron-updater') {
  return require('electron-updater') as typeof import('electron-updater')
}