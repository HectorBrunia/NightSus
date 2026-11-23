import type { PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'

const MIN_PLAYERS = 5

export function HostPanel({ view, game }: { view: PlayerView; game: Game }) {
  const n = view.players.length
  const auto = Math.max(1, Math.floor(n / 4))
  const maxLadrones = Math.max(1, Math.ceil(n / 2) - 1)
  const missing = MIN_PLAYERS - n

  return (
    <section className="field" aria-label="Configuración de la sala">
      <h2>Configuración</h2>
      <div className="field">
        <label htmlFor="ladrones">Ladrones</label>
        <select
          id="ladrones"
          className="input"
          value={view.settings.ladrones ?? 'auto'}
          onChange={(e) =>
            game.act({
              type: 'updateSettings',
              settings: { ladrones: e.target.value === 'auto' ? null : Number(e.target.value) },
            })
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
        <span>Mostrar el rol de quien muere o es echado</span>
        <input
          type="checkbox"
          checked={view.settings.revealRoleOnDeath}
          onChange={(e) => game.act({ type: 'updateSettings', settings: { revealRoleOnDeath: e.target.checked } })}
        />
      </label>
      <div className="dock">
        <div>
          <button className="btn btn-primary" disabled={missing > 0} onClick={() => game.act({ type: 'start' })}>
            {missing > 0 ? `Faltan ${missing} para empezar` : 'Empezar partida'}
          </button>
          {game.error && <p className="error">{game.error}</p>}
        </div>
      </div>
    </section>
  )
}
