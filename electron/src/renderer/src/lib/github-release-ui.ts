import type { ReleaseChannel } from '../../../../shared/types'

export function formatReleaseDate(iso: string | null, locale: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i += 1
  }
  const digits = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${units[i]}`
}

export const releaseChannelBadgeClass: Record<ReleaseChannel, string> = {
  stable: 'border-green-600/80 text-green-700 bg-green-600/10 dark:text-green-400',
  rc: 'border-amber-600/80 text-amber-700 bg-amber-600/10 dark:text-amber-400',
  beta: 'border-violet-600/80 text-violet-700 bg-violet-600/10 dark:text-violet-400',
  alpha: 'border-red-600/80 text-red-700 bg-red-600/10 dark:text-red-400',
}