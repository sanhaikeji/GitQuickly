#!/usr/bin/env node
/**
 * GitQuickly Electron release CLI (cross-platform Node).
 *
 * Examples:
 *   node scripts/gitquickly-release.mjs check
 *   node scripts/gitquickly-release.mjs run
 *   node scripts/gitquickly-release.mjs run --tag --push-tag
 *   node scripts/gitquickly-release.mjs build --platform win
 *   node scripts/gitquickly-release.mjs publish --dry-run
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')
const ELECTRON_DIR = path.join(REPO_ROOT, 'electron')
const PKG_PATH = path.join(ELECTRON_DIR, 'package.json')
const CHANGELOG_PATH = path.join(REPO_ROOT, 'CHANGELOG.md')
const README_PATH = path.join(REPO_ROOT, 'README.md')
const RELEASE_DIR = path.join(ELECTRON_DIR, 'release')

const HELP = `GitQuickly release CLI

Usage:
  node scripts/gitquickly-release.mjs <command> [options]

Commands:
  check          Verify version alignment (package.json, CHANGELOG, README)
  test           Run electron unit tests (mock HTTP server)
  verify         npm run verify:pack in electron/
  build          electron-builder (win and/or linux)
  artifacts      List expected release files under electron/release/
  tag            Create git tag v<version> (annotated)
  push-tag       Push origin tag v<version>
  publish        electron-builder --publish always (needs GH_TOKEN)
  run            check → test → verify → build (platform-dependent)
  help           Show this help

Options (run / build / tag / publish):
  --platform <win|linux|all>   Default: win on Windows, linux on Linux, else win
  --out <dir>                  Override electron-builder output directory
  --tag                        With run: create tag after checks (before build if --build-after-tag)
  --push-tag                   Push v<version> to origin
  --publish                    With run: upload via electron-builder after build
  --skip-test                  Skip tests in run
  --skip-verify                Skip verify:pack in run
  --skip-build                 Skip build in run
  --allow-dirty                Allow non-clean git tree for tag
  --dry-run                    Print actions without git tag / publish
  --prerelease                 Hint for release notes (rc/beta in version)

Environment:
  GH_TOKEN or GITHUB_TOKEN     Required for publish (GitHub Releases upload)

Typical release (local Windows):
  node scripts/gitquickly-release.mjs run --tag --push-tag
  (CI builds installers when the tag lands; or add --publish on Windows.)

Typical release (manual upload):
  node scripts/gitquickly-release.mjs run
  Then upload electron/release/* on GitHub Releases for v<version>.
`

function parseArgs(argv) {
  const out = {
    command: 'help',
    platform: undefined,
    outDir: undefined,
    tag: false,
    pushTag: false,
    publish: false,
    skipTest: false,
    skipVerify: false,
    skipBuild: false,
    allowDirty: false,
    dryRun: false,
    prerelease: false,
  }
  const rest = [...argv]
  if (rest.length > 0 && !rest[0].startsWith('-')) {
    out.command = rest.shift()
  }
  while (rest.length > 0) {
    const a = rest.shift()
    switch (a) {
      case '--platform':
        out.platform = rest.shift()
        break
      case '--out':
        out.outDir = rest.shift()
        break
      case '--tag':
        out.tag = true
        break
      case '--push-tag':
        out.pushTag = true
        break
      case '--publish':
        out.publish = true
        break
      case '--skip-test':
        out.skipTest = true
        break
      case '--skip-verify':
        out.skipVerify = true
        break
      case '--skip-build':
        out.skipBuild = true
        break
      case '--allow-dirty':
        out.allowDirty = true
        break
      case '--dry-run':
        out.dryRun = true
        break
      case '--prerelease':
        out.prerelease = true
        break
      case '-h':
      case '--help':
        out.command = 'help'
        break
      default:
        fail(`Unknown option: ${a}`)
    }
  }
  return out
}

function fail(msg, code = 1) {
  console.error(`gitquickly-release: ${msg}`)
  process.exit(code)
}

function log(msg) {
  console.log(msg)
}

function readPkg() {
  const raw = readFileSync(PKG_PATH, 'utf8')
  return JSON.parse(raw)
}

function versionInfo() {
  const version = readPkg().version
  const tag = `v${version}`
  const isPrerelease = /-/.test(version)
  return { version, tag, isPrerelease }
}

function run(cmd, args, opts = {}) {
  const cwd = opts.cwd ?? REPO_ROOT
  const env = { ...process.env, ...opts.env }
  log(`→ ${cmd} ${args.join(' ')}`)
  if (opts.dryRun) return { status: 0 }
  const r = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (r.error) fail(r.error.message)
  if (r.status !== 0) fail(`Command failed (${r.status}): ${cmd}`, r.status ?? 1)
  return r
}

function npm(args, opts = {}) {
  return run('npm', args, { cwd: ELECTRON_DIR, ...opts })
}

function git(args, opts = {}) {
  return run('git', args, { cwd: REPO_ROOT, ...opts })
}

function defaultPlatform(requested) {
  if (requested) return requested
  if (process.platform === 'win32') return 'win'
  if (process.platform === 'linux') return 'linux'
  return 'win'
}

function gitClean(allowDirty) {
  const r = spawnSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, encoding: 'utf8' })
  const dirty = (r.stdout || '').trim()
  if (dirty && !allowDirty) {
    fail('Working tree is not clean. Commit first or pass --allow-dirty.')
  }
}

function cmdCheck() {
  const { version, tag } = versionInfo()
  const changelog = readFileSync(CHANGELOG_PATH, 'utf8')
  const readme = readFileSync(README_PATH, 'utf8')
  const errors = []
  const inCi = Boolean(process.env.CI || process.env.GITHUB_ACTIONS)

  const section = `## [${version}]`
  if (!changelog.includes(section)) {
    errors.push(`CHANGELOG.md missing section ${section}`)
  }
  if (!inCi && changelog.includes('## [Unreleased]')) {
    const after = changelog.split('## [Unreleased]')[1]?.split('## [')[0] ?? ''
    const hasBullets = /^\s*[-*]/m.test(after)
    if (hasBullets) {
      errors.push('CHANGELOG.md [Unreleased] still has bullet items — move them into the version section')
    }
  }

  if (!readme.includes(version)) {
    errors.push(`README.md does not mention version ${version}`)
  }
  if (!readme.includes(tag)) {
    errors.push(`README.md does not mention tag ${tag}`)
  }

  if (!inCi) {
    const tagExists = spawnSync('git', ['rev-parse', tag], { cwd: REPO_ROOT, stdio: 'ignore' })
    if (tagExists.status === 0) {
      errors.push(`Git tag ${tag} already exists (use a new version or delete the tag first)`)
    }
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`check: ${e}`)
    fail('Version check failed')
  }
  log(`check: OK (${version}, ${tag})`)
}

function cmdTest(opts) {
  npm(['test'], opts)
}

function cmdVerify(opts) {
  npm(['run', 'verify:pack'], opts)
}

function builderArgs(platform, outDir) {
  const args = []
  if (outDir) {
    args.push('--config.directories.output', outDir)
  }
  if (platform === 'win') {
    args.unshift('--win')
  } else if (platform === 'linux') {
    args.unshift('--linux')
  } else if (platform === 'all') {
    args.unshift('--win', '--linux')
  } else {
    fail(`Unknown platform: ${platform}`)
  }
  return args
}

function cmdBuild(opts) {
  const platform = defaultPlatform(opts.platform)
  if (platform === 'win' && process.platform !== 'win32') {
    log(
      'build: Windows installers require a Windows host or GitHub Actions (push tag v*). Skipping local win build.',
    )
    return
  }
  if (platform === 'all' && process.platform !== 'win32') {
    npm(['run', 'build'], opts)
    npm(['exec', 'electron-builder', '--linux', 'AppImage', 'deb', ...(opts.outDir ? ['--config.directories.output', opts.outDir] : [])], opts)
    return
  }

  const outFlags = opts.outDir ? ['--config.directories.output', opts.outDir] : []
  if (platform === 'win') {
    npm(['run', 'dist:win', '--', ...outFlags], opts)
    return
  }
  if (platform === 'linux') {
    npm(['run', 'dist:linux', '--', ...outFlags], opts)
    return
  }
  fail(`Unsupported platform ${platform}`)
}

function releaseDir(opts) {
  if (!opts.outDir) return RELEASE_DIR
  return path.isAbsolute(opts.outDir) ? opts.outDir : path.resolve(REPO_ROOT, opts.outDir)
}

function cmdArtifacts(opts) {
  const { version } = versionInfo()
  const dir = releaseDir(opts)
  const expected = [
    `GitQuickly-Setup-${version}-x64.exe`,
    `GitQuickly-Portable-${version}-x64.exe`,
    'latest.yml',
    `GitQuickly-Setup-${version}-x64.exe.blockmap`,
    `GitQuickly-${version}-x64.AppImage`,
    `GitQuickly-${version}-x64.deb`,
  ]
  log(`Artifacts directory: ${dir}`)
  if (!existsSync(dir)) {
    log('(directory does not exist yet — run build)')
    return
  }
  const files = readdirSync(dir)
  for (const name of expected) {
    const ok = files.includes(name)
    log(`${ok ? '✓' : '·'} ${name}`)
  }
  log('\nAll files present:')
  for (const f of files.sort()) {
    log(`  ${f}`)
  }
}

function cmdTag(opts) {
  const { version, tag } = versionInfo()
  gitClean(opts.allowDirty)
  const exists = spawnSync('git', ['rev-parse', tag], { cwd: REPO_ROOT, stdio: 'ignore' })
  if (exists.status === 0) {
    fail(`Tag ${tag} already exists`)
  }
  if (opts.dryRun) {
    log(`dry-run: git tag -a ${tag} -m "${tag}"`)
    return
  }
  git(['tag', '-a', tag, '-m', tag], opts)
  log(`Created tag ${tag}`)
}

function cmdPushTag(opts) {
  const { tag } = versionInfo()
  if (opts.dryRun) {
    log(`dry-run: git push origin ${tag}`)
    return
  }
  git(['push', 'origin', tag], opts)
  log(`Pushed ${tag}`)
}

function cmdPublish(opts) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN
  if (!token && !opts.dryRun) {
    fail('Set GH_TOKEN or GITHUB_TOKEN for publish')
  }
  if (process.platform !== 'win32') {
    fail('publish: run on Windows or rely on release-electron.yml after pushing a tag')
  }
  const platform = defaultPlatform(opts.platform)
  if (platform !== 'win') {
    fail('publish currently supports --platform win only')
  }
  const args = ['exec', 'electron-builder', '--win', '--publish', 'always']
  if (opts.outDir) {
    args.push('--config.directories.output', opts.outDir)
  }
  if (opts.dryRun) {
    log(`dry-run: npm ${args.join(' ')} (in electron/)`)
    return
  }
  npm(args, { env: { GH_TOKEN: token, GITHUB_TOKEN: token } })
}

function cmdRun(opts) {
  const { version, tag, isPrerelease } = versionInfo()
  if (opts.prerelease || isPrerelease) {
    log(`Releasing prerelease ${version} (${tag})`)
  } else {
    log(`Releasing ${version} (${tag}) — will update GitHub Latest when published as stable`)
  }

  cmdCheck()

  if (!opts.skipTest) cmdTest(opts)
  if (!opts.skipVerify) cmdVerify(opts)

  if (opts.tag) cmdTag(opts)
  if (opts.pushTag) cmdPushTag(opts)

  if (!opts.skipBuild) {
    cmdBuild(opts)
    cmdArtifacts(opts)
  }

  if (opts.publish) {
    cmdPublish(opts)
  } else if (!opts.pushTag) {
    log(`
Next steps:
  1. Push tag (triggers CI):  node scripts/gitquickly-release.mjs tag --push-tag
     Or combined next time:   node scripts/gitquickly-release.mjs run --tag --push-tag --skip-test --skip-verify
  2. Or upload manually:       GitHub → Releases → ${tag} → attach files from electron/release/
  Required for in-app updates: GitQuickly-Setup-*.exe, latest.yml, optional *.blockmap
`)
  } else {
    log(`
Tag ${tag} pushed. Watch GitHub Actions "Release Electron" for Windows/Linux artifacts.
After CI finishes, open the Release and confirm "Pre-release" is ${isPrerelease ? 'checked' : 'unchecked'}.
`)
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.command === 'help' || opts.command === '--help') {
    console.log(HELP)
    return
  }
  const map = {
    check: () => cmdCheck(),
    test: () => cmdTest(opts),
    verify: () => cmdVerify(opts),
    build: () => cmdBuild(opts),
    artifacts: () => cmdArtifacts(opts),
    tag: () => cmdTag(opts),
    'push-tag': () => cmdPushTag(opts),
    publish: () => cmdPublish(opts),
    run: () => cmdRun(opts),
  }
  const fn = map[opts.command]
  if (!fn) fail(`Unknown command: ${opts.command}. Run with help.`)
  fn()
}

main()