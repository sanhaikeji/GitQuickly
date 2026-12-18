import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export function GitQuicklyAddRelayForm({ onAdded }: { onAdded?: () => void }) {
  const { t } = useTranslation()
  const [relayName, setRelayName] = useState('')
  const [relayUrl, setRelayUrl] = useState('')
  const [sharing, setSharing] = useState(false)
  const [message, setMessage] = useState('')

  const addRelay = async () => {
    const name = relayName.trim()
    const urlPrefix = relayUrl.trim()
    if (!name || !urlPrefix) {
      setMessage(t('gitquickly.github.relayNeed'))
      return
    }
    setSharing(true)
    setMessage('')
    try {
      await window.gitQuickly.addMirror({ name, urlPrefix, share: true })
      setMessage(t('gitquickly.github.relayAdded', { name }))
      setRelayName('')
      setRelayUrl('')
      onAdded?.()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('gitquickly.github.failed'))
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-shadow duration-200 focus-within:border-primary/30 focus-within:shadow-md motion-reduce:transition-none">
      <p className="text-sm font-medium">{t('gitquickly.github.addRelay')}</p>
      <p className="text-xs text-muted-foreground">{t('gitquickly.github.relayHint')}</p>
      <Input
        value={relayName}
        onChange={(event) => setRelayName(event.target.value)}
        placeholder={t('gitquickly.github.relayName')}
      />
      <Input
        value={relayUrl}
        onChange={(event) => setRelayUrl(event.target.value)}
        placeholder="https://example.com/"
        className="font-mono text-sm"
      />
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
      <Button variant="outline" size="sm" disabled={sharing} onClick={() => void addRelay()}>
        {t('gitquickly.github.addRelay')}
      </Button>
    </div>
  )
}