import type { PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'

/** Configuración de la sala: solo lo que el juego soporta hoy. */
export function HostPanel({ view, game }: { view: PlayerView; game: Game }) {
  const n = view.players.length
  const auto = Math.max(1, Math.floor(n / 4))
  const maxLadrones = Math.max(1, Math.ceil(n / 2) - 1)

  return (
    <section className="parchment stack" aria-label="Configuración de la sala">
      <h2>Reglas de la partida</h2>
      <div className="field">
        <label htmlFor="ladrones">Integrantes de la mafia</label>
        <select
          id="ladrones"
          className="ginput"
          value={view.settings.ladrones ?? 'auto'}
          onChange={(e) =>
            game.act({ type: 'updateSettings', settings: { ladrones: e.target.value === 'auto' ? null : Number(e.target.value) } })
          }
        >
          <option value="auto">Automático ({auto})</option>
          {Array.from({ length: maxLadrones }, (_, i) => i + 1).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>
      <label className="toggle">
        <span>Mostrar el rol de quien es eliminado</span>
        <input
          type="checkbox"
          checked={view.settings.revealRoleOnDeath}
          onChange={(e) => game.act({ type: 'updateSettings', settings: { revealRoleOnDeath: e.target.checked } })}
        />
      </label>
      <p className="muted" style={{ fontSize: 14 }}>
        Siempre hay un Detective y un Médico. El resto son Aldeanos.
      </p>
    </section>
  )
}
