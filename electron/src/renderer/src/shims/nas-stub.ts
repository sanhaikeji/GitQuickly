/** GitQuickly 桌面版无 NAS 文件动作 */
export const isSynology = () => false
export const hasHostFileActions = () => false
export const hasNasTorrentPicker = () => false
export const hostOpenFileLabelKey = () => 'panel.downloads.action.openFile' as const
export const hostRevealFolderLabelKey = () => 'panel.downloads.action.openFolder' as const

export async function nasRequest(): Promise<never> {
  throw new Error('NAS not available in GitQuickly')
}

export async function synologyFileAction(): Promise<never> {
  throw new Error('NAS not available in GitQuickly')
}