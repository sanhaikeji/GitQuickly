import { cn } from '@renderer/lib/utils'

const logoUrl = `${import.meta.env.BASE_URL}gitquickly-logo.jpg`

export function GitQuicklyLogo({ className }: { className?: string }) {
  return (
    <img
      src={logoUrl}
      alt=""
      draggable={false}
      style={{ filter: 'none' }}
      className={cn('size-7 shrink-0 rounded-md object-cover', className)}
    />
  )
}
