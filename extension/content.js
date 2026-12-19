const DOCK_ID = 'gitquickly-float-dock'

function isGithubReleasePage() {
  return /\/releases(\/|$)/.test(window.location.pathname)
}

function isOtherGithubAssetPage() {
  const p = window.location.pathname
  return /\/blob\//.test(p) || /\/raw\//.test(p) || /\/archive\//.test(p)
}

function collectReleaseDownloadUrls() {
  const urls = new Set()
  for (const a of document.querySelectorAll('a[href*="/releases/download/"]')) {
    const href = a.href
    if (href && href.startsWith('https://')) urls.add(href.split('?')[0])
  }
  return [...urls]
}

function injectDock() {
  const releasePage = isGithubReleasePage()
  const other = isOtherGithubAssetPage()
  if (!releasePage && !other) return
  if (document.getElementById(DOCK_ID)) return

  const dock = document.createElement('div')
  dock.id = DOCK_ID
  Object.assign(dock.style, {
    position: 'fixed',
    right: '20px',
    bottom: '88px',
    zIndex: '9999',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    alignItems: 'stretch',
    font: '600 12px system-ui,sans-serif',
  })

  const baseBtn = {
    padding: '10px 14px',
    borderRadius: '999px',
    border: '1px solid rgba(59,130,246,0.45)',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
  }

  if (releasePage) {
    const allBtn = document.createElement('button')
    allBtn.type = 'button'
    const urls = collectReleaseDownloadUrls()
    allBtn.textContent =
      urls.length > 0 ? `GitQuickly · 下载全部 (${urls.length})` : 'GitQuickly · 下载全部'
    allBtn.title = '将全部 Release 附件加入 GitQuickly 下载队列并打开应用'
    Object.assign(allBtn.style, {
      ...baseBtn,
      background: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
      color: '#fff',
      border: 'none',
    })
    allBtn.addEventListener('click', () => {
      const fresh = collectReleaseDownloadUrls()
      if (!fresh.length) {
        allBtn.textContent = '未找到附件'
        return
      }
      chrome.runtime.sendMessage({
        type: 'OPEN_BATCH',
        urls: fresh,
        releasePage: window.location.href,
      })
    })
    dock.appendChild(allBtn)
  }

  const speedBtn = document.createElement('button')
  speedBtn.type = 'button'
  speedBtn.textContent = releasePage ? '测速本页' : 'GitQuickly'
  speedBtn.title = '发送到 GitQuickly 测速'
  Object.assign(speedBtn.style, {
    ...baseBtn,
    background: 'rgba(15,23,42,0.92)',
    color: '#e2e8f0',
  })
  speedBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: 'PAGE_ACTION',
      url: window.location.href,
      target: 'github-speed',
    })
  })
  dock.appendChild(speedBtn)

  document.documentElement.appendChild(dock)
}

function refreshReleaseBatchLabel() {
  if (!isGithubReleasePage()) return
  const dock = document.getElementById(DOCK_ID)
  if (!dock) return
  const allBtn = dock.querySelector('button')
  if (!allBtn) return
  const n = collectReleaseDownloadUrls().length
  allBtn.textContent = n > 0 ? `GitQuickly · 下载全部 (${n})` : 'GitQuickly · 下载全部'
}

function isReleaseAssetLink(href) {
  return typeof href === 'string' && href.includes('/releases/download/')
}

function interceptReleaseAssetClicks() {
  if (interceptReleaseAssetClicks._bound) return
  interceptReleaseAssetClicks._bound = true
  document.addEventListener(
    'click',
    (event) => {
      if (!isGithubReleasePage()) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href*="/releases/download/"]') : null
      if (!anchor || !(anchor instanceof HTMLAnchorElement)) return
      const url = anchor.href.split('?')[0]
      if (!isReleaseAssetLink(url)) return
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      chrome.runtime.sendMessage({
        type: 'OPEN_BATCH',
        urls: [url],
        releasePage: window.location.href,
      })
    },
    true,
  )
}

injectDock()
interceptReleaseAssetClicks()
const observer = new MutationObserver(() => {
  injectDock()
  refreshReleaseBatchLabel()
})
observer.observe(document.documentElement, { childList: true, subtree: true })