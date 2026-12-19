import { openBatchInDesktop, openInDesktop } from './bridge.js'

const MENU_ADD = 'gitquickly-add'
const MENU_SPEED = 'gitquickly-speed'

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ADD,
    title: '用 GitQuickly 下载此链接',
    contexts: ['link'],
    targetUrlPatterns: ['https://github.com/*', 'https://*.githubusercontent.com/*'],
  })
  chrome.contextMenus.create({
    id: MENU_SPEED,
    title: '用 GitQuickly 测速此 GitHub 链接',
    contexts: ['link'],
    targetUrlPatterns: ['https://github.com/*'],
  })
})

function isGithubDownloadUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return (
      host === 'github.com' ||
      host.endsWith('.github.com') ||
      host.endsWith('.githubusercontent.com')
    )
  } catch {
    return false
  }
}

chrome.contextMenus.onClicked.addListener(async (info) => {
  const url = info.linkUrl
  if (!url) return
  if (info.menuItemId === MENU_SPEED) {
    await openInDesktop(url, 'github-speed')
    return
  }
  if (isGithubDownloadUrl(url)) {
    await openBatchInDesktop([url.split('?')[0]])
    return
  }
  await openBatchInDesktop([url])
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'OPEN_URL') {
    const url = message.url
    const target = message.target || 'add'
    if (target === 'github-speed') {
      void openInDesktop(url, 'github-speed').then(sendResponse)
      return true
    }
    void openBatchInDesktop([String(url).split('?')[0]], message.releasePage).then(sendResponse)
    return true
  }
  if (message?.type === 'OPEN_BATCH') {
    const urls = message.urls
    if (!Array.isArray(urls) || !urls.length) {
      sendResponse({ ok: false })
      return
    }
    void openBatchInDesktop(urls, message.releasePage).then(sendResponse)
    return true
  }
  if (message?.type === 'PAGE_ACTION') {
    const url = message.url
    if (!url) {
      sendResponse({ ok: false })
      return
    }
    void openInDesktop(url, message.target || 'add').then(sendResponse)
    return true
  }
  return false
})