import { openInDesktop, pingDesktop } from './bridge.js'

const statusEl = document.getElementById('status')

async function refreshStatus() {
  const info = await pingDesktop()
  if (info?.ok) {
    statusEl.textContent = `已连接 v${info.version}`
    statusEl.className = 'status ok'
  } else {
    statusEl.textContent = '未检测到桌面端（请先打开 GitQuickly）'
    statusEl.className = 'status off'
  }
}

document.getElementById('speed').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = tab?.url?.startsWith('https://github.com/') ? tab.url : 'https://github.com/'
  await openInDesktop(url, 'github-speed')
  window.close()
})

document.getElementById('add').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = tab?.url?.startsWith('https://github.com/') ? tab.url : 'https://github.com/'
  await openInDesktop(url, 'add')
  window.close()
})

void refreshStatus()