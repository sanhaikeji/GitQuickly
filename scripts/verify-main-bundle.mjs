import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const mainJs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'electron', 'out', 'main', 'index.js')
if (!fs.existsSync(mainJs)) {
  console.error('verify-main-bundle: missing', mainJs, '(run npm run build in electron/)')
  process.exit(1)
}

const src = fs.readFileSync(mainJs, 'utf8')
const badNamedUpdater = /import\s*\{[^}]*\bautoUpdater\b[^}]*\}\s*from\s*["']electron-updater["']/
if (badNamedUpdater.test(src)) {
  console.error('verify-main-bundle: main still uses ESM named import from electron-updater (breaks packaged app)')
  process.exit(1)
}

if (!src.includes('createRequire') && !src.includes('loadElectronUpdater')) {
  console.warn('verify-main-bundle: warn — expected createRequire path for electron-updater')
}

console.log('verify-main-bundle: ok')