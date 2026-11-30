import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, QrCode, Shirt } from 'lucide-react'
import { AVATAR_IDS, AVATAR_NAMES, type PlayerView } from '@nightsus/shared'
import { avatarSrc } from '../assets'
import type { Game } from '../useGame'
import { HostPanel } from '../components/HostPanel'
import { Roster } from '../components/Roster'
import { BottomSheet, Dock, GameButton, PhaseBanner } from '../components/ui'
import { PlayerAvatar } from '../components/PlayerAvatar'

const MIN_PLAYERS = 5

function RoomCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const [qr, setQr] = useState(false)
  const link = `${location.origin}/?sala=${code}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* sin portapapeles: el código igual está a la vista */
    }
  }
  return (
    <section className="parchment stack center">
      <p style={{ fontWeight: 800 }}>Código de la sala</p>
      <div className="room-code">
        <span className="letters" aria-label={`Código ${code.split('').join(' ')}`}>
          {code}
        </span>
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <GameButton variant="secondary" small onClick={copy}>
          {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Link copiado' : 'Copiar link'}
        </GameButton>
        <GameButton variant="secondary" small onClick={() => setQr((q) => !q)} aria-expanded={qr}>
          <QrCode size={18} /> QR
        </GameButton>
      </div>
      {qr && (
        <div className="qr-box enter" style={{ alignSelf: 'center' }}>
          <QRCodeSVG value={link} size={168} bgColor="#fff8ea" fgColor="#40271e" />
        </div>
      )}
    </section>
  )
}

function AvatarPicker({ view, game, open, onClose }: { view: PlayerView; game: Game; open: boolean; onClose: () => void }) {
  const mine = view.players.find((p) => p.id === view.me.id)?.avatarId
  return (
    <BottomSheet title="Elegí tu personaje" open={open} onClose={onClose}>
      <div className="avatar-grid">
        {AVATAR_IDS.map((id) => (
          <button
            key={id}
            className="avatar-opt"
            aria-pressed={mine === id}
            onClick={() => {
              game.act({ type: 'setAvatar', avatarId: id })
              onClose()
            }}
          >
            <span className="avatar">
              <img className="face" src={avatarSrc(id)} alt="" />
            </span>
            {AVATAR_NAMES[id]}
          </button>
        ))}
      </div>
      <p className="muted center" style={{ marginTop: 12, fontSize: 14 }}>
        Tu personaje es solo tu cara en el pueblo: no tiene nada que ver con tu rol.
      </p>
    </BottomSheet>
  )
}

export function Lobby({ view, game }: { view: PlayerView; game: Game }) {
  const [picking, setPicking] = useState(false)
  const me = view.players.find((p) => p.id === view.me.id)!
  const host = view.players.find((p) => p.isHost)
  const missing = MIN_PLAYERS - view.players.length
  const notReady = view.players.filter((p) => !p.isHost && !p.ready).length

  return (
    <>
      <PhaseBanner kind="wood" title="Sala de espera" sub={`Jugadores (${view.players.length}/20)`} />
      <RoomCode code={view.code} />

      <section className="parchment stack">
        <div className="row">
          <PlayerAvatar player={me} size="lg" />
          <div className="stack" style={{ gap: 6, flex: 1 }}>
            <strong>{me.name}</strong>
            <GameButton variant="secondary" small onClick={() => setPicking(true)}>
              <Shirt size={18} /> Cambiar personaje
            </GameButton>
          </div>
        </div>
      </section>

      <section className="parchment stack">
        <h2>En la taberna</h2>
        <Roster view={view} game={game} lobby />
      </section>

      {view.me.isHost && <HostPanel view={view} game={game} />}

      <Dock>
        {view.me.isHost ? (
          <GameButton variant="success" disabled={missing > 0} onClick={() => game.act({ type: 'start' })}>
            {missing > 0
              ? `Faltan ${missing} para empezar`
              : notReady > 0
                ? `¡Comenzar! (${notReady} sin listo)`
                : '¡Comenzar partida!'}
          </GameButton>
        ) : (
          <>
            <GameButton variant={me.ready ? 'secondary' : 'success'} onClick={() => game.act({ type: 'toggleReady' })}>
              {me.ready ? 'Ya no estoy listo' : 'Estoy listo'}
            </GameButton>
            <p className="center progress">Esperando que {host?.name ?? 'el anfitrión'} empiece la partida.</p>
          </>
        )}
        {game.error && <p className="error center">{game.error}</p>}
      </Dock>
      <AvatarPicker view={view} game={game} open={picking} onClose={() => setPicking(false)} />
    </>
  )
}
