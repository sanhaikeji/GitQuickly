import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { appendFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import type { Plugin } from 'vite'

const require = createRequire(import.meta.url)
const rendererResolveAnchor = resolve(__dirname, 'src/renderer/src/gitquickly/bootstrap.tsx')
const debugLogPath = resolve(__dirname, '../.cursor/debug-c1afc8.log')

// #region agent log
function agentDebugLog(payload: Record<string, unknown>): void {
  try {
    appendFileSync(
      debugLogPath,
      `${JSON.stringify({ sessionId: 'c1afc8', timestamp: Date.now(), ...payload })}\n`,
    )
  } catch {
    /* ignore */
  }
}
// #endregion

function isMotrixImporter(importer?: string): boolean {
  const from = importer?.replace(/\\/g, '/')
  const motrixMarker = `${resolve(__dirname, '../motrix').replace(/\\/g, '/')}/src/renderer/`
  return Boolean(from?.includes(motrixMarker) || from?.includes('/motrix/src/shared/'))
}

function isReactPackage(source: string): boolean {
  return (
    source === 'react' ||
    source === 'react-dom' ||
    source.startsWith('react/') ||
    source.startsWith('react-dom/')
  )
}

function shouldResolveViaRendererAnchor(source: string): boolean {
  if (isReactPackage(source)) return true
  if (source.startsWith('@types/')) return false
  return mustUseViteEsmResolve(source)
}

/** Motrix 源码走 @fs 时 Vite 会直连 CJS `main`；此处改为 ESM 产物或从 renderer 入口解析以走 dep prebundle */
function motrixEsmId(source: string): string | null {
  if (source === '@tanstack/react-virtual') {
    return resolve(__dirname, 'node_modules/@tanstack/react-virtual/dist/esm/index.js')
  }
  // 只允许单份 ESM 实例：目录别名/require 条件会落到 CJS，导致 react-i18next 的
  // 默认实例在 motrix 与 GitQuickly 组件之间分裂（useTranslation 拿不到 i18n → 显示原始 key）
  if (source === 'react-i18next') {
    return resolve(__dirname, 'node_modules/react-i18next/dist/es/index.js')
  }
  if (source === 'i18next') {
    return resolve(__dirname, 'node_modules/i18next/dist/esm/i18next.js')
  }
  return null
}

/** require.resolve 会落到 package.json `main` 的 CJS 文件，Vite 以 @fs ESM 加载时会丢命名导出 */
function mustUseViteEsmResolve(source: string): boolean {
  if (source === 'react' || source === 'react-dom') return true
  if (source.startsWith('react/') || source.startsWith('react-dom/')) return true
  if (source.startsWith('@types/')) return true
  if (source.startsWith('@base-ui/') || source.startsWith('@hookform/') || source.startsWith('@tanstack/')) {
    return true
  }
  const viteEsmPackages = new Set([
    'clsx',
    'tailwind-merge',
    'class-variance-authority',
    'react-i18next',
    'i18next',
    'zustand',
    'next-themes',
    'lucide-react',
    'zod',
    'uuid',
    'react-hook-form',
  ])
  return viteEsmPackages.has(source)
}

function resolveFromElectronRoot(): Plugin {
  return {
    name: 'resolve-from-electron-root',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!isMotrixImporter(importer)) return null
      if (source.startsWith('.') || source.startsWith('@renderer') || source.startsWith('@shared')) {
        return null
      }

      if (shouldResolveViaRendererAnchor(source)) {
        const esmId = motrixEsmId(source)
        if (esmId) return esmId

        const redirected = await this.resolve(source, rendererResolveAnchor, {
          ...options,
          skipSelf: true,
        })
        // #region agent log
        agentDebugLog({
          location: 'electron.vite.config.ts:resolveId',
          message: 'motrix dep redirect via renderer anchor',
          hypothesisId: 'H1',
          runId: 'post-fix',
          data: {
            source,
            importerTail: importer?.replace(/\\/g, '/').slice(-96),
            resolvedId: redirected?.id,
          },
        })
        // #endregion
        return redirected
      }
      try {
        const id = require.resolve(source, { paths: [__dirname] })
        // #region agent log
        agentDebugLog({
          location: 'electron.vite.config.ts:resolveId',
          message: 'motrix require.resolve',
          hypothesisId: 'H2',
          runId: 'post-fix',
          data: { source, id },
        })
        // #endregion
        return { id }
      } catch {
        return null
      }
    },
  }
}

const motrixRenderer = resolve(__dirname, '../motrix/src/renderer')
const motrixShared = resolve(__dirname, '../motrix/src/shared')
const shim = (name: string) => resolve(__dirname, `src/renderer/src/shims/${name}`)

/** 相对路径 `./fnos` 会绕过 `@renderer/platform/fnos` 别名，在此统一指向 stub */
function stubMotrixPlatformModules(): Plugin {
  const fnos = shim('fnos-stub.ts')
  const webServices = shim('web-services-stub.ts')
  const fnosEntry = shim('fnos-entry-stub.tsx')

  const isPlatformImporter = (importer?: string) =>
    importer?.replace(/\\/g, '/').includes('/motrix/src/renderer/platform/')

  return {
    name: 'gitquickly-stub-motrix-platform',
    enforce: 'pre',
    resolveId(source, importer) {
      const id = source.replace(/\\/g, '/')
      if (
        id === '@renderer/platform/fnos' ||
        id.endsWith('/renderer/platform/fnos') ||
        id.endsWith('/renderer/platform/fnos.ts') ||
        (isPlatformImporter(importer) && (source === './fnos' || source === './fnos.ts'))
      ) {
        return fnos
      }
      if (
        id === '@renderer/platform/web-services' ||
        id.endsWith('/renderer/platform/web-services') ||
        id.endsWith('/renderer/platform/web-services.ts') ||
        (isPlatformImporter(importer) &&
          (source === './web-services' || source === './web-services.ts'))
      ) {
        return webServices
      }
      if (
        id === '@renderer/platform/fnos-entry' ||
        id.endsWith('/renderer/platform/fnos-entry') ||
        id.endsWith('/renderer/platform/fnos-entry.tsx')
      ) {
        return fnosEntry
      }
      return null
    },
  }
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/main/index.ts'),
        },
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts'),
        },
      },
    },
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    base: './',
    server: {
      fs: { allow: [resolve(__dirname, '..')] },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
    resolve: {
      dedupe: ['react', 'react-dom', 'i18next', 'react-i18next', 'zod', 'zustand', 'tailwind-merge', 'clsx'],
      alias: [
        { find: '@base-ui/react', replacement: resolve(__dirname, 'node_modules/@base-ui/react') },
        { find: /^@base-ui\/(.*)$/, replacement: `${resolve(__dirname, 'node_modules/@base-ui')}/$1` },
        { find: 'lucide-react', replacement: resolve(__dirname, 'node_modules/lucide-react') },
        { find: /^i18next$/, replacement: resolve(__dirname, 'node_modules/i18next/dist/esm/i18next.js') },
        { find: /^react-i18next$/, replacement: resolve(__dirname, 'node_modules/react-i18next/dist/es/index.js') },
        { find: 'zod', replacement: resolve(__dirname, 'node_modules/zod') },
        { find: 'clsx', replacement: resolve(__dirname, 'node_modules/clsx/dist/clsx.mjs') },
        {
          find: 'class-variance-authority',
          replacement: resolve(__dirname, 'node_modules/class-variance-authority/dist/index.mjs'),
        },
        {
          find: 'tailwind-merge',
          replacement: resolve(__dirname, 'node_modules/tailwind-merge/dist/bundle-mjs.mjs'),
        },
        { find: 'uuid', replacement: resolve(__dirname, 'node_modules/uuid/dist/index.js') },
        { find: '@renderer/lib/transport', replacement: shim('transport.ts') },
        { find: '@renderer/lib/open-add-task-dialog', replacement: shim('open-add-task-dialog.ts') },
        { find: '@renderer/lib/settings-save', replacement: shim('settings-save.ts') },
        { find: '@renderer/lib/operator-auth', replacement: shim('operator-auth.ts') },
        { find: '@renderer/hooks/use-task-list', replacement: shim('use-task-list.ts') },
        { find: '@renderer/platform/nas', replacement: shim('nas-stub.ts') },
        { find: '@renderer/platform/electron-services', replacement: shim('electron-services.ts') },
        { find: '@renderer/hooks/use-sidebar-color', replacement: shim('use-sidebar-color.ts') },
        { find: '@renderer/lib/renderer-health', replacement: shim('renderer-health.ts') },
        { find: '@renderer/platform/fnos', replacement: shim('fnos-stub.ts') },
        { find: '@renderer/platform/fnos-entry', replacement: shim('fnos-entry-stub.tsx') },
        { find: '@renderer/platform/web-services', replacement: shim('web-services-stub.ts') },
        { find: '@trimjs/web-app', replacement: shim('trimjs-web-app-stub.ts') },
        {
          find: '@motrix/torrent/magnet',
          replacement: resolve(__dirname, 'node_modules/@motrix/torrent/dist/magnet.js'),
        },
        {
          find: '@tanstack/react-virtual',
          replacement: resolve(__dirname, 'node_modules/@tanstack/react-virtual/dist/esm/index.js'),
        },
        { find: '@renderer', replacement: motrixRenderer },
        { find: '@shared', replacement: motrixShared },
      ],
    },
    define: {
      __MOTRIX_TARGET__: JSON.stringify('electron'),
      __MOTRIX_FNOS__: JSON.stringify(false),
      __MOTRIX_PREVIEW_MAC_MENU__: JSON.stringify(false),
      __MOTRIX_APP_METADATA__: JSON.stringify({
        name: 'GitQuickly',
        version: '1.0.0',
        author: { name: 'sanhaikeji' },
        license: 'MIT',
      }),
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/renderer/index.html'),
        },
      },
    },
    plugins: [stubMotrixPlatformModules(), resolveFromElectronRoot(), tailwindcss(), react()],
  },
})