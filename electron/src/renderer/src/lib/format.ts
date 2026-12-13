export function formatBytes(bytes: number): string {
  if (bytes < 0) bytes = 0
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let u = 0
  while (value >= 1024 && u < units.length - 1) {
    value /= 1024
    u++
  }
  return u === 0 ? `${bytes} ${units[u]}` : `${value.toFixed(2)} ${units[u]}`
}