import { refreshRendererSettings } from '@renderer/lib/settings-refresh'
import { transport } from '@renderer/lib/transport'
import { Commands } from '@shared/protocol/commands'
import {
  type SettingsUpdateResult,
  settingsUpdateResultSchema,
} from '@shared/schemas/settings-update'

const listeners = new Set<(result: SettingsUpdateResult) => void>()

export function onSettingsSaved(listener: (result: SettingsUpdateResult) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export async function synchronizeSavedSettings(): Promise<void> {}

export async function saveSettings(patch: unknown): Promise<SettingsUpdateResult> {
  const response = await transport.invoke(Commands.UpdateSettings, patch)
  const parsed = settingsUpdateResultSchema.safeParse(response)
  const result: SettingsUpdateResult = parsed.success
    ? parsed.data
    : { saved: true }
  await refreshRendererSettings().catch(() => {})
  for (const listener of listeners) listener(result)
  return result
}

export async function notifySettingsSaved(result: SettingsUpdateResult): Promise<void> {
  for (const listener of listeners) listener(result)
}