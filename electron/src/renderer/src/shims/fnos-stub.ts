/** GitQuickly 桌面版不启用 FNOS / Trim 网关 */
export function isFnos(): boolean {
  return false
}

export async function fnosSdk(): Promise<never> {
  throw new Error('FNOS not available in GitQuickly')
}

export async function fnosPlatformConfig(): Promise<never> {
  throw new Error('FNOS not available in GitQuickly')
}

export async function fnosRequest(): Promise<never> {
  throw new Error('FNOS not available in GitQuickly')
}

export async function fnosFileAction(): Promise<never> {
  throw new Error('FNOS not available in GitQuickly')
}

export function parseFnosAuthCallback(): null {
  return null
}

export async function pickFnosDirectory(): Promise<null> {
  return null
}

export function hasHostFileActions(): boolean {
  return false
}

export function watchFnosPlatform(): () => void {
  return () => {}
}

export class FnosHostRequiredError extends Error {}