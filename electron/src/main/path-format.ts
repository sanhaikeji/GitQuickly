import path from 'node:path'

/** 在 Windows 上统一为反斜杠路径，避免安装目录/资源路径在 UI 与「加载已解压」里显示或复制成 `C:Users...` 样式 */
export function formatPathForDisplay(filePath: string): string {
  if (!filePath) return filePath
  const normalized = path.normalize(filePath)
  if (process.platform === 'win32') {
    return normalized.replace(/\//g, '\\')
  }
  return normalized
}