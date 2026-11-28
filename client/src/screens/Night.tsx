import { useState } from 'react'
import { ROLE_META, type PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { PlayerPicker } from '../components/PlayerPicker'
import { Progress } from '../components/Progress'
import { PhaseBanner } from '../components/ui'

export function Night({ view, game }: { view: PlayerView; game: Game }) {
  const [submitted, setSubmitted] = useState(false)
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  const role = view.me.roleId ? ROLE_META[view.me.roleId] : null
  const banner = <PhaseBanner kind="night" title="Noche" sub={`Ronda ${view.round} · actuá en secreto`} />

  if (!view.me.alive) {
    return (
      <>
        {banner}
        <div className="parchment center stack enter">
          <h2>El pueblo duerme</h2>
          <p>Fuiste eliminado: mirá en silencio, sin dar pistas.</p>
          <Progress view={view} label="Jugaron" />
        </div>
      </>
    )
  }

  const target = view.myNightTarget
  const done = submitted || target !== null
  const police = view.policeResults.find((r) => r.round === view.round)

  const hints: Record<string, string> = {}
  for (const id of view.teammates) hints[id] = 'cómplice'
  for (const [mate, t] of Object.entries(view.teammateTargets)) hints[t] = `elegido por ${nameOf(mate)}`

  return (
    <>
      {banner}
      <div className="parchment center">
        <h2>{role?.nightPrompt ?? 'Elegí a alguien'}</h2>
      </div>
      {done ? (
        <div className="parchment center stack enter">
          <h3>Tu acción fue registrada</h3>
          {target && <p>Elegiste a {nameOf(target)}.</p>}
          {police && (
            <p className={police.isLadron ? 'verdict bad' : 'verdict'}>
              {nameOf(police.targetId)} {police.isLadron ? 'es de la mafia.' : 'no es de la mafia.'}
            </p>
          )}
          <Progress view={view} label="Esperando a los demás" />
          <p className="muted">Cuando todos elijan, amanece.</p>
        </div>
      ) : (
        <PlayerPicker
          players={view.players.filter((p) => p.alive)}
          meId={view.me.id}
          disabledIds={view.blockedTargets}
          hints={hints}
          confirmVariant="night"
          onConfirm={async (targetId) => {
            const r = await game.act({ type: 'nightAction', targetId })
            if (r.ok) setSubmitted(true)
            return r.ok
          }}
        />
      )}
    </>
  )
}
