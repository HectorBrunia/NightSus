import { ROLE_META, TEAM_NAMES, type RoleId } from '@nightsus/shared'
import { roleArt } from '../assets'

/** Carta de rol con giro 3D. Solo se usa con el rol propio del jugador. */
export function RoleCard({ roleId, flipped, onFlip }: { roleId: RoleId | null; flipped: boolean; onFlip?: () => void }) {
  const meta = roleId ? ROLE_META[roleId] : null
  return (
    <div
      className={`card3d${flipped ? ' flipped' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={flipped ? `Tu rol: ${meta?.name}` : 'Tocá para ver tu rol'}
      onClick={onFlip}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onFlip?.()}
    >
      <div className="inner">
        <div className="face back">
          <div className="seal" aria-hidden>
            ?
          </div>
          <span className="tap">Tocá para ver tu rol</span>
        </div>
        <div className={`face front tint-${roleId ?? 'pueblo'}`} aria-hidden={!flipped}>
          {flipped && meta && (
            <>
              <img src={roleArt(roleId)} alt="" />
              <div className="rname">{meta.name}</div>
              <span className="team">{TEAM_NAMES[meta.team] ?? meta.team}</span>
              <p className="desc">{meta.description}</p>
              <p className="goal">{meta.goal}</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
