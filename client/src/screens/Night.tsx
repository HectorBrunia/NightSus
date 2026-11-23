import { useState } from 'react'
import { ROLE_META, type PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'
import { PlayerPicker } from '../components/PlayerPicker'
import { Progress } from '../components/Progress'

export function Night({ view, game }: { view: PlayerView; game: Game }) {
  const [submitted, setSubmitted] = useState(false)
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  const role = view.me.roleId ? ROLE_META[view.me.roleId] : null

  if (!view.me.alive) {
    return (
      <>
        <h1>Es de noche</h1>
        <p className="muted">Estás muerto: mirá en silencio, sin dar pistas.</p>
        <Progress view={view} label="Jugaron" />
      </>
    )
  }

  const target = view.myNightTarget
  const done = submitted || target !== null
  const police = view.policeResults.find((r) => r.round === view.round)

  const hints: Record<string, string> = {}
  for (const id of view.teammates) hints[id] = 'compañero'
  for (const [mate, t] of Object.entries(view.teammateTargets)) hints[t] = `elegido por ${nameOf(mate)}`

  return (
    <>
      <h1>Es de noche</h1>
      <h2>{role?.nightPrompt ?? 'Elegí a alguien'}</h2>
      {done ? (
        <>
          {target && <p>Elegiste a {nameOf(target)}.</p>}
          {police && (
            <p className={police.isLadron ? 'verdict bad' : 'verdict'}>
              {nameOf(police.targetId)} {police.isLadron ? 'es ladrón.' : 'no es ladrón.'}
            </p>
          )}
          <Progress view={view} label="Esperando a los demás" />
          <p className="muted">Cuando todos elijan, se hace de día.</p>
        </>
      ) : (
        <PlayerPicker
          players={view.players.filter((p) => p.alive)}
          meId={view.me.id}
          disabledIds={view.blockedTargets}
          hints={hints}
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
