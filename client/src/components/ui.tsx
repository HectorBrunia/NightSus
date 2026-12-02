import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { assets } from '../assets'

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'night' | 'ghost'

export function GameButton({
  variant = 'primary',
  small,
  loading,
  confirmed,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; loading?: boolean; confirmed?: boolean }) {
  const classes = ['gbtn', variant === 'primary' ? '' : variant, small ? 'small' : '', confirmed ? 'confirmed' : '', className]
  return (
    <button {...rest} className={classes.filter(Boolean).join(' ')} disabled={rest.disabled || loading} aria-busy={loading || undefined}>
      {loading && <span className="spinner" aria-hidden />}
      {children}
    </button>
  )
}

/** Botones fijos abajo, al alcance del pulgar. */
export function Dock({ children }: { children: ReactNode }) {
  return (
    <div className="dock">
      <div className="inner">{children}</div>
    </div>
  )
}

export type BannerKind = 'night' | 'day' | 'vote' | 'wood'
const BANNER_ICON: Record<BannerKind, string | null> = {
  night: assets.icons.luna,
  day: assets.icons.sol,
  vote: assets.icons.urna,
  wood: assets.icons.farol,
}

export function PhaseBanner({ kind, title, sub, icon: iconOverride }: { kind: BannerKind; title: string; sub?: string; icon?: string }) {
  const icon = iconOverride ?? BANNER_ICON[kind]
  return (
    <header className={`banner ${kind === 'night' ? '' : kind}`}>
      {icon && <img src={icon} alt="" aria-hidden />}
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
    </header>
  )
}

export function BottomSheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <section className="sheet parchment enter" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" aria-hidden />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn light" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </>
  )
}

/** Pregunta de sí o no con estética del juego (en vez del diálogo gris del navegador). */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  text: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])
  if (!open) return null
  return (
    <div className="confirm-backdrop" onClick={onCancel}>
      <div className="parchment stack center enter confirm" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="row">
          <GameButton variant="secondary" onClick={onCancel}>
            Cancelar
          </GameButton>
          <GameButton variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </GameButton>
        </div>
      </div>
    </div>
  )
}
