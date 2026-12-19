const BRIDGE = 'http://127.0.0.1:39231'

function buildDeepLink(url, target) {
  const deep = new URL('gitquickly://open')
  deep.searchParams.set('target', target)
  deep.searchParams.set('url', url)
  return deep.toString()
}

export async function pingDesktop() {
  try {
    const res = await fetch(`${BRIDGE}/api/v1/ping`, { cache: 'no-store' })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function openInDesktop(url, target = 'add') {
  try {
    const res = await fetch(`${BRIDGE}/api/v1/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, target }),
    })
    if (res.ok) return { ok: true, via: 'bridge' }
  } catch {
    /* fallback */
  }
  const deep = buildDeepLink(url, target)
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    await chrome.tabs.create({ url: deep, active: false })
    return { ok: true, via: 'deeplink' }
  }
  if (typeof window !== 'undefined') {
    window.location.href = deep
  }
  return { ok: true, via: 'deeplink' }
}

export async function openBatchInDesktop(urls, releasePage) {
  const list = Array.isArray(urls) ? urls.filter(Boolean) : []
  if (!list.length) return { ok: false, error: 'empty' }
  try {
    const res = await fetch(`${BRIDGE}/api/v1/open-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: list, releasePage }),
    })
    if (res.ok) return { ok: true, via: 'bridge', count: list.length }
  } catch {
    /* fallback: open first asset + deeplink app */
  }
  if (list.length === 1) return openInDesktop(list[0], 'add')
  const deep = buildDeepLink(releasePage || list[0], 'add')
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    await chrome.tabs.create({ url: deep, active: false })
  }
  return { ok: false, via: 'deeplink_only', count: list.length }
}