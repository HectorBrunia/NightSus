import { Check, Crown, Skull, WifiOff } from 'lucide-react'
import type { PlayerSummary } from '@nightsus/shared'
import { avatarSrc, spraySrc } from '../assets'
import { useActiveSprays } from '../useSprays'

interface Props {
  player: Pick<PlayerSummary, 'id' | 'name' | 'avatarId'> & Partial<Pick<PlayerSummary, 'alive' | 'connected' | 'isHost' | 'ready'>>
  size?: 'sm' | 'md' | 'lg' | 'xl'
  selected?: boolean
  /** Qué insignias mostrar. El lobby muestra "listo"; el juego, muerto y desconectado. */
  show?: { host?: boolean; ready?: boolean; status?: boolean }
  className?: string
}

/** Avatar público del jugador. Nunca depende del rol. */
export function PlayerAvatar({ player, size = 'md', selected, show = {}, className = '' }: Props) {
  const sprays = useActiveSprays()
  const spray = sprays[player.id]
  const dead = player.alive === false
  const off = player.connected === false
  const classes = ['avatar', size === 'md' ? '' : size, selected ? 'selected' : '', dead ? 'eliminated' : '', off ? 'disconnected' : '', className]
  const src = spray ? spraySrc(spray.sprayId) : null
  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <img className="face" src={avatarSrc(player.avatarId)} alt="" draggable={false} />
      {show.host && player.isHost && (
        <span className="badge host" title="Anfitrión">
          <Crown size={20} fill="currentColor" />
        </span>
      )}
      {show.ready && player.ready && !player.isHost && (
        <span className="badge ready" title="Listo">
          <Check size={14} strokeWidth={4} />
        </span>
      )}
      {show.status && dead && (
        <span className="badge dead" title="Eliminado">
          <Skull size={13} />
        </span>
      )}
      {show.status && off && !dead && (
        <span className="badge off" title="Desconectado">
          <WifiOff size={13} />
        </span>
      )}
      {src && <img key={spray!.key} className={`spray${spray!.ghost ? ' ghost' : ''}`} src={src} alt="" />}
    </div>
  )
}
