import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const snap = JSON.parse(
  readFileSync(join(root, 'electron/src/main/data/mirrorhub-snapshot.json'), 'utf8'),
)

const existing = [
  ['GH-Proxy', 'https://gh-proxy.com/', '{prefix}{url}'],
  ['GH-Proxy Org', 'https://gh-proxy.org/', '{prefix}{url}'],
  ['Edgeone GH-Proxy', 'https://edgeone.gh-proxy.org/', '{prefix}{url}'],
  ['Axisnow GH-Proxy', 'https://axisnow.gh-proxy.org/', '{prefix}{url}'],
  ['V6 GH-Proxy', 'https://v6.gh-proxy.org/', '{prefix}{url}'],
  ['CDN GH-Proxy', 'https://cdn.gh-proxy.org/', '{prefix}{url}'],
  ['V4 GH-Proxy', 'https://v4.gh-proxy.org/', '{prefix}{url}'],
  ['Edgeone GH-Proxy (com)', 'https://edgeone.gh-proxy.com/', '{prefix}{url}'],
  ['CDN GH-Proxy (com)', 'https://cdn.gh-proxy.com/', '{prefix}{url}'],
  ['HK GH-Proxy', 'https://hk.gh-proxy.com/', '{prefix}{url}'],
  ['V6 GH-Proxy (com)', 'https://v6.gh-proxy.com/', '{prefix}{url}'],
  ['GHProxy imciel', 'https://ghproxy.imciel.com/', '{prefix}{url}'],
  ['FastGit', 'https://fastgit.cc/', '{prefix}{url}'],
  ['GHProxy Link', 'https://ghproxy.link/', '{prefix}{url}'],
  ['GitHub Ednovas', 'https://github.ednovas.xyz/', '{prefix}{url}'],
  ['TVV Mirror', 'https://tvv.tw/', '{prefix}{url}'],
  ['GH Monlor', 'https://gh.monlor.com/', '{prefix}{url}'],
  ['GHProxy xzhouqd', 'https://ghproxy.xzhouqd.com/', '{prefix}{url}'],
  ['Proxy Baguoyuyan', 'https://proxy.baguoyuyan.com/', '{prefix}{url}'],
  ['Sina Dev', 'https://sina.dev/', '{prefix}{url}'],
  ['kdns GH', 'https://xsadwsd.kdns.fr/', '{prefix}{url}'],
  ['Git 820828', 'https://git.820828.xyz/', '{prefix}{url}'],
  ['Hub Ddayh', 'https://hub.ddayh.com/', '{prefix}{url}'],
  ['GHProxy (net)', 'https://ghproxy.net/', '{prefix}{url}'],
  ['GitProxy API', 'https://api.gitproxy.dev/', '{prefix}{path}'],
  ['GitHub Akams', 'https://github.akams.cn/', '{prefix}{url}'],
  ['HomeBoyC GHProxy', 'https://ghproxy.homeboyc.cn/', '{prefix}{url}'],
  ['Moeyy GH-Proxy', 'https://ghproxy.moeyy.cn/', '{prefix}{url}'],
]

const seen = new Set()
const relays = []

function add(name, prefix, format) {
  const k = prefix.replace(/\/+$/, '').toLowerCase()
  if (seen.has(k)) return
  seen.add(k)
  relays.push({
    name,
    urlPrefix: prefix.endsWith('/') ? prefix : `${prefix}/`,
    format,
    enabled: true,
  })
}

for (const [name, prefix, format] of existing) add(name, prefix, format)
for (const n of snap.nodes) {
  const base = n.url || `https://${n.domain}`
  const domain = n.domain || new URL(base).host
  const label = (n.name ? `${n.name} (${domain})` : domain).slice(0, 40)
  add(label, base, '{prefix}{url}')
}

const out = { updatedAt: new Date().toISOString(), relays }
writeFileSync(join(root, 'electron/src/shared/builtin-mirrors.json'), `${JSON.stringify(out, null, 2)}\n`)
console.log('wrote', relays.length, 'relays')