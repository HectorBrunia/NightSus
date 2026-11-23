import { QRCodeSVG } from 'qrcode.react'
import type { PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'
import { HostPanel } from '../components/HostPanel'
import { Roster } from '../components/Roster'

export function Lobby({ view, game }: { view: PlayerView; game: Game }) {
  const link = `${location.origin}/?sala=${view.code}`
  const host = view.players.find((p) => p.isHost)
  return (
    <>
      <section className="field">
        <p className="muted">Código de sala</p>
        <div className="code" aria-label={`Código ${view.code.split('').join(' ')}`}>
          {view.code}
        </div>
        <p className="muted">Escaneen el QR o entren con el código.</p>
      </section>
      <div className="qr">
        <QRCodeSVG value={link} size={156} bgColor="#e9ecf7" fgColor="#141b38" />
      </div>
      <section className="field">
        <h2>Jugadores ({view.players.length})</h2>
        <Roster view={view} game={game} />
      </section>
      {view.me.isHost ? (
        <HostPanel view={view} game={game} />
      ) : (
        <p className="muted">Esperando que {host?.name ?? 'el host'} empiece la partida.</p>
      )}
    </>
  )
}
