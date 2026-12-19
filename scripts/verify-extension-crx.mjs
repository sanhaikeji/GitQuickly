/**
 * CI / local check: pack extension/ to CRX3 via crx3 (same as desktop「绑定」fallback).
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'electron', 'package.json'))
const crx3 = require('crx3')

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const extDir = path.join(repoRoot, 'extension')
const manifest = path.join(extDir, 'manifest.json')
const outDir = path.join(repoRoot, 'electron', '.verify-crx')
const keyPath = path.join(outDir, 'signing.pem')
const crxPath = path.join(outDir, 'GitQuickly-verify.crx')

if (!fs.existsSync(manifest)) {
  console.error('missing', manifest)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })

await crx3([manifest], { crxPath, keyPath })
const size = fs.statSync(crxPath).size
if (size < 500) {
  console.error('CRX too small', size)
  process.exit(1)
}

console.log('verify-extension-crx: ok', { crxPath, size, keyPath })