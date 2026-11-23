import type { PlayerView } from '@mafioocchi/shared'

export function Progress({ view, label }: { view: PlayerView; label: string }) {
  if (!view.progress) return null
  return (
    <p className="progress" aria-live="polite">
      {label} ({view.progress.done}/{view.progress.total})
    </p>
  )
}
